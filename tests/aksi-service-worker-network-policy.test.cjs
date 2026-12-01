"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");

function loadWorker(path){
  const source=fs.readFileSync(path,"utf8");
  const handlers={};
  let fetchCalls=0;
  const cache={
    addAll:async()=>{},
    put:async()=>{},
    match:async()=>null
  };
  const caches={
    open:async()=>cache,
    match:async()=>null,
    keys:async()=>[],
    delete:async()=>true
  };
  const self={
    location:{origin:"https://aksi.test"},
    clients:{claim:async()=>{}},
    skipWaiting:async()=>{},
    addEventListener:(name,handler)=>{handlers[name]=handler;}
  };
  const context={
    self,caches,URL,Response,Promise,
    fetch:async()=>{fetchCalls++;return new Response("network",{status:200});}
  };
  vm.runInNewContext(source,context,{filename:path});
  return {handlers,get fetchCalls(){return fetchCalls;}};
}

test("offline service worker rejects cross-origin GETs before network fetch",async()=>{
  const sw=loadWorker("offline/sw.js");
  const event={
    request:{method:"GET",url:"https://cdn.example.test/script.js"},
    respondWith(promise){this.response=promise;}
  };
  sw.handlers.fetch(event);
  const response=await event.response;
  assert.equal(response.status,403);
  assert.equal(response.statusText,"AKSI_POLICY_DENIED");
  assert.equal(sw.fetchCalls,0);
});

test("local-ai service worker rejects external hosts but leaves loopback inference to page policy",async()=>{
  const sw=loadWorker("local-ai/sw.js");
  const external={
    request:{method:"GET",url:"https://esm.run/some-module"},
    respondWith(promise){this.response=promise;}
  };
  sw.handlers.fetch(external);
  const denied=await external.response;
  assert.equal(denied.status,403);
  assert.equal(sw.fetchCalls,0);

  let intercepted=false;
  const local={
    request:{method:"GET",url:"http://127.0.0.1:8080/v1/chat/completions"},
    respondWith(){intercepted=true;}
  };
  sw.handlers.fetch(local);
  assert.equal(intercepted,false,"loopback request is left to the page-level localInference capability");
  assert.equal(sw.fetchCalls,0);
});

test("local-ai service worker continues to serve same-origin assets",async()=>{
  const sw=loadWorker("local-ai/sw.js");
  const event={
    request:{method:"GET",url:"https://aksi.test/local-ai/engine.js"},
    respondWith(promise){this.response=promise;}
  };
  sw.handlers.fetch(event);
  const response=await event.response;
  assert.equal(response.status,200);
  assert.equal(sw.fetchCalls,1);
});
