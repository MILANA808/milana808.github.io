(function(){
  'use strict';
  const VERSION='1.2';
  const defaults={network:false,localInference:true,filesystem:false,tools:false,memory:true,remoteInference:false,quantum:true};
  const policies=new Map();
  const audit=[];
  let activePolicy='sovereign';
  const nativeFetch=typeof window.fetch==='function'?window.fetch.bind(window):null;
  const NativeWebSocket=window.WebSocket;
  const NativeXHR=window.XMLHttpRequest;
  const NativeEventSource=window.EventSource;
  const nativeSendBeacon=window.navigator&&typeof window.navigator.sendBeacon==='function'?window.navigator.sendBeacon.bind(window.navigator):null;
  const NativeRTCPeerConnection=window.RTCPeerConnection;
  const clone=o=>JSON.parse(JSON.stringify(o));
  function setActivePolicy(name){
    if(!policies.has(name)) throw new Error('unknown_policy');
    activePolicy=name;
    return activePolicy;
  }
  function getActivePolicy(){return activePolicy}
  function blockedError(capability,url){
    const error=new Error('AKSI policy blocked '+capability+' request: '+url);
    error.name='NotAllowedError';
    error.code='AKSI_POLICY_DENIED';
    return error;
  }
  function isSameOrigin(url){
    try{return new URL(url,window.location.href).origin===window.location.origin}
    catch(_){return false}
  }
  function isLocalInferenceEndpoint(url){
    try{
      const u=new URL(url,window.location.href);
      return u.protocol==='http:' &&
        (u.hostname==='127.0.0.1'||u.hostname==='localhost'||u.hostname==='[::1]') &&
        u.port==='8080' && u.pathname.indexOf('/v1/')===0;
    }catch(_){return false}
  }
  function networkAllowed(url,capability){
    if(isSameOrigin(url)) return true;
    if(isLocalInferenceEndpoint(url)){
      return decide(activePolicy,'localInference',{source:'browser-local-inference',url:String(url)}).allowed===true;
    }
    const decision=decide(activePolicy,capability||'network',{source:'browser-network-guard',url:String(url)});
    return decision.allowed===true;
  }
  if(nativeFetch){
    window.fetch=function(input,init){
      const url=typeof input==='string'||input instanceof URL?String(input):input&&input.url;
      if(!networkAllowed(url||'', 'network')) return Promise.reject(blockedError('network',url||'unknown'));
      return nativeFetch(input,init);
    };
  }
  if(typeof NativeWebSocket==='function'){
    window.WebSocket=new Proxy(NativeWebSocket,{
      construct(target,args){
        const url=args[0];
        if(!networkAllowed(url,'network')) throw blockedError('network',url);
        return Reflect.construct(target,args,target);
      }
    });
  }
  if(typeof NativeXHR==='function'&&NativeXHR.prototype){
    const nativeOpen=NativeXHR.prototype.open;
    NativeXHR.prototype.open=function(method,url){
      if(!networkAllowed(url,'network')) throw blockedError('network',url);
      return nativeOpen.apply(this,arguments);
    };
  }
  if(typeof NativeEventSource==='function'){
    window.EventSource=new Proxy(NativeEventSource,{
      construct(target,args){
        if(!networkAllowed(args[0],'network')) throw blockedError('network',args[0]);
        return Reflect.construct(target,args,target);
      }
    });
  }
  if(nativeSendBeacon){
    const guardedSendBeacon=function(url,data){
      if(!networkAllowed(url,'network')) throw blockedError('network',url);
      return nativeSendBeacon(url,data);
    };
    try{Object.defineProperty(window.navigator,'sendBeacon',{configurable:true,writable:true,value:guardedSendBeacon});}
    catch(_){try{window.navigator.sendBeacon=guardedSendBeacon;}catch(__){}}
  }
  function resourceAttribute(tag,attr){
    return (attr==='src'&&['SCRIPT','IFRAME','IMG','AUDIO','VIDEO','SOURCE','TRACK','EMBED'].includes(tag)) ||
      (attr==='href'&&tag==='LINK') || (attr==='action'&&tag==='FORM') ||
      (attr==='formaction'&&['BUTTON','INPUT'].includes(tag)) ||
      (attr==='poster'&&tag==='VIDEO') || (attr==='data'&&tag==='OBJECT') ||
      (attr==='srcset'&&['IMG','SOURCE'].includes(tag));
  }
  function guardResourceValue(element,name,value){
    const tag=String(element&&element.tagName||'').toUpperCase();
    const attr=String(name||'').toLowerCase();
    if(!value||!resourceAttribute(tag,attr)) return;
    const urls=attr==='srcset'?String(value).split(',').map(part=>part.trim().split(/\\s+/)[0]).filter(Boolean):[String(value)];
    urls.forEach(url=>{if(!networkAllowed(url,'network')) throw blockedError('network',url);});
  }
  function guardResourceElement(element){
    const tag=String(element&&element.tagName||'').toUpperCase();
    const attr=tag==='LINK'?'href':tag==='FORM'?'action':'src';
    if(!resourceAttribute(tag,attr)) return;
    let value='';
    try{value=element.getAttribute?element.getAttribute(attr):'';}catch(_){}
    if(!value) try{value=element[attr]||'';}catch(_){}
    guardResourceValue(element,attr,value);
  }
  if(window.Element&&window.Element.prototype&&typeof window.Element.prototype.setAttribute==='function'){
    const nativeSetAttribute=window.Element.prototype.setAttribute;
    window.Element.prototype.setAttribute=function(name,value){
      guardResourceValue(this,name,value);
      return nativeSetAttribute.apply(this,arguments);
    };
  }
  if(window.Node&&window.Node.prototype){
    ['appendChild','insertBefore','replaceChild'].forEach(function(method){
      const nativeMethod=window.Node.prototype[method];
      if(typeof nativeMethod!=='function') return;
      window.Node.prototype[method]=function(node){
        guardResourceElement(node);
        return nativeMethod.apply(this,arguments);
      };
    });
  }
  if(window.HTMLFormElement&&window.HTMLFormElement.prototype){
    ['submit','requestSubmit'].forEach(function(method){
      const nativeMethod=window.HTMLFormElement.prototype[method];
      if(typeof nativeMethod!=='function') return;
      window.HTMLFormElement.prototype[method]=function(){
        const action=this.getAttribute('action')||window.location.href;
        if(!networkAllowed(action,'network')) throw blockedError('network',action);
        return nativeMethod.apply(this,arguments);
      };
    });
  }
  ['Worker','SharedWorker','WebTransport'].forEach(function(name){
    const Native=window[name];
    if(typeof Native!=='function') return;
    window[name]=new Proxy(Native,{
      construct(target,args){
        const url=args[0];
        if(!networkAllowed(url,'network')) throw blockedError('network',url);
        return Reflect.construct(target,args,target);
      }
    });
  });
  const swContainer=window.navigator&&window.navigator.serviceWorker;
  if(swContainer&&typeof swContainer.register==='function'){
    const nativeRegister=swContainer.register.bind(swContainer);
    const guardedRegister=function(scriptURL,options){
      if(!networkAllowed(scriptURL,'network')) return Promise.reject(blockedError('network',scriptURL));
      if(options&&options.scope&&!networkAllowed(options.scope,'network')) return Promise.reject(blockedError('network',options.scope));
      return nativeRegister(scriptURL,options);
    };
    try{Object.defineProperty(swContainer,'register',{configurable:true,writable:true,value:guardedRegister});}
    catch(_){try{swContainer.register=guardedRegister;}catch(__){}}
  }
  if(typeof NativeRTCPeerConnection==='function'){
    window.RTCPeerConnection=new Proxy(NativeRTCPeerConnection,{
      construct(target,args){
        const config=args[0]||{};
        const urls=[];
        (config.iceServers||[]).forEach(server=>(Array.isArray(server.urls)?server.urls:[server.urls]).forEach(url=>{if(url)urls.push(url)}));
        const denied=urls.find(url=>!networkAllowed(url,'network'));
        if(denied) throw blockedError('network',denied);
        return Reflect.construct(target,args,target);
      }
    });
  }
  function define(name,rules){policies.set(name,Object.assign({},defaults,rules||{}));return clone(policies.get(name))}
  function get(name){return clone(policies.get(name)||defaults)}
  function decide(name,capability,context){
    const p=get(name), allowed=p[capability]===true;
    const event={ts:new Date().toISOString(),policy:name,capability,allowed,reason:allowed?'explicitly_allowed':'denied_by_default',context:context||{}};
    audit.push(event);window.dispatchEvent(new CustomEvent('aksi:policy-decision',{detail:event}));return event;
  }
  function exportAudit(){return clone(audit)}
  define('sovereign',{network:false,filesystem:false,tools:false,memory:true,remoteInference:false,quantum:true});
  define('hybrid',{network:true,filesystem:false,tools:true,memory:true,remoteInference:true,quantum:true});
  define('enterprise',{network:true,filesystem:false,tools:true,memory:true,remoteInference:true,quantum:true});
  window.AKSIPolicyFirewall={version:VERSION,define,get,decide,exportAudit,setActivePolicy,getActivePolicy};
  window.dispatchEvent(new CustomEvent('aksi:policy-firewall-ready',{detail:{version:VERSION}}));
})();