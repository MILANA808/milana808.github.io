"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../aksi-policy-firewall.js"),"utf8");
let nativeFetchCalls=0, socketCalls=0, xhrOpenCalls=0, eventSourceCalls=0, beaconCalls=0, rtcCalls=0;
class FakeWebSocket { constructor(url){this.url=url;socketCalls++;} }
class FakeXHR { open(method,url){xhrOpenCalls++;this.url=url;} }
class FakeEventSource { constructor(url){this.url=url;eventSourceCalls++;} }
class FakeRTCPeerConnection { constructor(config){this.config=config;rtcCalls++;} }
const events=[];
const window={
  location:{href:"https://aksi.test/index.html",origin:"https://aksi.test"},
  fetch:async url=>{nativeFetchCalls++;return {ok:true,url:String(url)};},
  WebSocket:FakeWebSocket,
  XMLHttpRequest:FakeXHR,
  EventSource:FakeEventSource,
  RTCPeerConnection:FakeRTCPeerConnection,
  navigator:{sendBeacon:(url)=>{beaconCalls++;return true;}},
  dispatchEvent:event=>{events.push(event);return true;}
};
class CustomEvent { constructor(type,init){this.type=type;this.detail=init&&init.detail;} }
const context={window,URL,CustomEvent,Map,Promise,Error,Reflect,Array};
vm.runInNewContext(code,context,{filename:"aksi-policy-firewall.js"});
(async()=>{
  await window.fetch("/same-origin");
  assert.equal(nativeFetchCalls,1,"same-origin calls remain available");
  await assert.rejects(()=>window.fetch("https://api.example.test/data"),e=>e.name==="NotAllowedError"&&e.code==="AKSI_POLICY_DENIED");
  assert.equal(nativeFetchCalls,1,"denied cross-origin fetch never reaches native fetch");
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
  window.AKSIPolicyFirewall.setActivePolicy("hybrid");
  await window.fetch("https://api.example.test/data");
  assert.equal(nativeFetchCalls,2,"hybrid policy explicitly permits cross-origin fetch");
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
  console.log("AKSI browser network firewall tests: OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
