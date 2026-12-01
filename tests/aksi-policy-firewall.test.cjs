"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../aksi-policy-firewall.js"),"utf8");
let nativeFetchCalls=0,socketCalls=0,xhrOpenCalls=0,eventSourceCalls=0,beaconCalls=0,rtcCalls=0,workerCalls=0,swCalls=0,formCalls=0;
class FakeNode {
  appendChild(node){this.lastChild=node;return node;}
  insertBefore(node){this.lastChild=node;return node;}
  replaceChild(node){this.lastChild=node;return node;}
}
class FakeElement extends FakeNode {
  constructor(tag){super();this.tagName=tag;this.attributes={};}
  setAttribute(name,value){this.attributes[String(name).toLowerCase()]=String(value);}
  getAttribute(name){return this.attributes[String(name).toLowerCase()]??null;}
}
class FakeForm extends FakeElement {
  constructor(){super("FORM");}
  submit(){formCalls++;return true;}
  requestSubmit(){formCalls++;return true;}
}
class FakeWebSocket {constructor(url){this.url=url;socketCalls++;}}
class FakeXHR {open(method,url){xhrOpenCalls++;this.url=url;}}
class FakeEventSource {constructor(url){this.url=url;eventSourceCalls++;}}
class FakeRTCPeerConnection {constructor(config){this.config=config;rtcCalls++;}}
class FakeWorker {constructor(url){this.url=url;workerCalls++;}}
const events=[];
const window={
  location:{href:"https://aksi.test/index.html",origin:"https://aksi.test"},
  fetch:async url=>{nativeFetchCalls++;return {ok:true,url:String(url)};},
  WebSocket:FakeWebSocket,
  XMLHttpRequest:FakeXHR,
  EventSource:FakeEventSource,
  RTCPeerConnection:FakeRTCPeerConnection,
  Worker:FakeWorker,
  SharedWorker:FakeWorker,
  Element:FakeElement,
  Node:FakeNode,
  HTMLFormElement:FakeForm,
  navigator:{
    sendBeacon:(url)=>{beaconCalls++;return true;},
    serviceWorker:{register:(url)=>{swCalls++;return Promise.resolve({url});}}
  },
  dispatchEvent:event=>{events.push(event);return true;}
};
class CustomEvent {constructor(type,init){this.type=type;this.detail=init&&init.detail;}}
const context={window,URL,CustomEvent,Map,Promise,Error,Reflect,Array};
vm.runInNewContext(code,context,{filename:"aksi-policy-firewall.js"});
(async()=>{
  await window.fetch("/same-origin");
  assert.equal(nativeFetchCalls,1,"same-origin calls remain available");
  await window.fetch("http://127.0.0.1:8080/v1/chat/completions");
  assert.equal(nativeFetchCalls,2,"local inference endpoint is available under the localInference capability");
  await assert.rejects(()=>window.fetch("https://api.example.test/data"),e=>e.name==="NotAllowedError"&&e.code==="AKSI_POLICY_DENIED");
  assert.equal(nativeFetchCalls,2,"denied cross-origin fetch never reaches native fetch");
  assert.throws(()=>new window.WebSocket("wss://relay.example.test/ws"),e=>e.name==="NotAllowedError");
  assert.equal(socketCalls,0,"denied WebSocket never reaches native constructor");
  const xhr=new window.XMLHttpRequest();
  assert.throws(()=>xhr.open("GET","https://api.example.test/xhr"),e=>e.name==="NotAllowedError");
  assert.equal(xhrOpenCalls,0,"denied XHR never reaches native open");
  assert.throws(()=>new window.EventSource("https://api.example.test/events"),e=>e.name==="NotAllowedError");
  assert.equal(eventSourceCalls,0,"denied EventSource never reaches native constructor");
  assert.throws(()=>window.navigator.sendBeacon("https://api.example.test/beacon","x"),e=>e.name==="NotAllowedError");
  assert.equal(beaconCalls,0,"denied beacon never reaches native sendBeacon");
  assert.throws(()=>new window.RTCPeerConnection({iceServers:[{urls:"stun:stun.example.test:3478"}]}),e=>e.name==="NotAllowedError");
  assert.equal(rtcCalls,0,"denied WebRTC ICE configuration never reaches native constructor");
  assert.throws(()=>new window.Worker("https://cdn.example.test/worker.js"),e=>e.name==="NotAllowedError");
  assert.equal(workerCalls,0,"external workers are denied");
  new window.Worker("/worker.js");
  assert.equal(workerCalls,1,"same-origin workers remain available");
  const script=new FakeElement("SCRIPT");
  assert.throws(()=>script.setAttribute("src","https://cdn.example.test/app.js"),e=>e.name==="NotAllowedError");
  const parent=new FakeNode(),externalFrame=new FakeElement("IFRAME");
  externalFrame.attributes.src="https://frame.example.test/";
  assert.throws(()=>parent.appendChild(externalFrame),e=>e.name==="NotAllowedError");
  const localScript=new FakeElement("SCRIPT");
  localScript.setAttribute("src","/app.js");
  parent.appendChild(localScript);
  assert.equal(parent.lastChild,localScript,"same-origin dynamic scripts remain available");
  const form=new FakeForm();
  form.setAttribute("action","https://forms.example.test/submit");
  assert.throws(()=>form.submit(),e=>e.name==="NotAllowedError");
  assert.equal(formCalls,0,"external form submissions are denied");
  await assert.rejects(()=>window.navigator.serviceWorker.register("https://cdn.example.test/sw.js"),e=>e.name==="NotAllowedError");
  assert.equal(swCalls,0,"external service worker scripts are denied");
  await window.navigator.serviceWorker.register("/sw.js");
  assert.equal(swCalls,1,"same-origin service workers remain available");
  window.AKSIPolicyFirewall.define("local-disabled",{localInference:false});
  window.AKSIPolicyFirewall.setActivePolicy("local-disabled");
  await assert.rejects(()=>window.fetch("http://127.0.0.1:8080/v1/chat/completions"),e=>e.name==="NotAllowedError");
  window.AKSIPolicyFirewall.setActivePolicy("hybrid");
  await window.fetch("https://api.example.test/data");
  assert.equal(nativeFetchCalls,3,"hybrid policy explicitly permits cross-origin fetch");
  new window.WebSocket("wss://relay.example.test/ws");
  assert.equal(socketCalls,1,"hybrid policy explicitly permits WebSocket");
  new window.XMLHttpRequest().open("GET","https://api.example.test/xhr");
  assert.equal(xhrOpenCalls,1,"hybrid policy permits XHR");
  new window.EventSource("https://api.example.test/events");
  assert.equal(eventSourceCalls,1,"hybrid policy permits EventSource");
  assert.equal(window.navigator.sendBeacon("https://api.example.test/beacon","x"),true);
  assert.equal(beaconCalls,1,"hybrid policy permits sendBeacon");
  new window.RTCPeerConnection({iceServers:[{urls:"stun:stun.example.test:3478"}]});
  assert.equal(rtcCalls,1,"hybrid policy permits configured WebRTC ICE");
  window.AKSIPolicyFirewall.setActivePolicy("sovereign");
  assert.equal(window.AKSIPolicyFirewall.getActivePolicy(),"sovereign");
  assert.ok(events.some(e=>e.type==="aksi:policy-decision"&&e.detail.capability==="network"));
  assert.ok(events.some(e=>e.type==="aksi:policy-decision"&&e.detail.capability==="localInference"));
  console.log("AKSI browser network firewall tests: OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
