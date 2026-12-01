(function(){
  'use strict';
  const VERSION='1.0';
  const defaults={network:false,filesystem:false,tools:false,memory:true,remoteInference:false,quantum:true};
  const policies=new Map();
  const audit=[];
  let activePolicy='sovereign';
  const nativeFetch=typeof window.fetch==='function'?window.fetch.bind(window):null;
  const NativeWebSocket=window.WebSocket;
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
  function networkAllowed(url,capability){
    if(isSameOrigin(url)) return true;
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