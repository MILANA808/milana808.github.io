"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../aksi-policy-firewall.js"),"utf8");
let nativeFetchCalls=0, socketCalls=0;
class FakeWebSocket { constructor(url){this.url=url;socketCalls++;} }
const events=[];
const window={
  location:{href:"https://aksi.test/index.html",origin:"https://aksi.test"},
  fetch:async url=>{nativeFetchCalls++;return {ok:true,url:String(url)};},
  WebSocket:FakeWebSocket,
  dispatchEvent:event=>{events.push(event);return true;}
};
class CustomEvent { constructor(type,init){this.type=type;this.detail=init&&init.detail;} }
const context={window,URL,CustomEvent,Map,Promise,Error,Reflect};
vm.runInNewContext(code,context,{filename:"aksi-policy-firewall.js"});
(async()=>{
  await window.fetch("/same-origin");
  assert.equal(nativeFetchCalls,1,"same-origin calls remain available");
  await assert.rejects(()=>window.fetch("https://api.example.test/data"),e=>e.name==="NotAllowedError"&&e.code==="AKSI_POLICY_DENIED");
  assert.equal(nativeFetchCalls,1,"denied cross-origin fetch never reaches native fetch");
  assert.throws(()=>new window.WebSocket("wss://relay.example.test/ws"),e=>e.name==="NotAllowedError");
  assert.equal(socketCalls,0,"denied WebSocket never reaches native constructor");
  window.AKSIPolicyFirewall.setActivePolicy("hybrid");
  await window.fetch("https://api.example.test/data");
  assert.equal(nativeFetchCalls,2,"hybrid policy explicitly permits cross-origin fetch");
  new window.WebSocket("wss://relay.example.test/ws");
  assert.equal(socketCalls,1,"hybrid policy explicitly permits WebSocket");
  window.AKSIPolicyFirewall.setActivePolicy("sovereign");
  assert.equal(window.AKSIPolicyFirewall.getActivePolicy(),"sovereign");
  assert.ok(events.some(e=>e.type==="aksi:policy-decision"&&e.detail.capability==="network"));
  console.log("AKSI browser network firewall tests: OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
