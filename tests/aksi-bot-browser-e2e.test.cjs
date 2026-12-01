"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

(async()=>{
  const browser=await chromium.launch({headless:true});
  const context=await browser.newContext();
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>{
    const url=route.request().url();
    if(url.startsWith("http://127.0.0.1:4173/")) return route.continue();
    return route.abort();
  });
  try {
    await page.goto("http://127.0.0.1:4173/bot.html",{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.AKSI_BOT&&window.AKSI_MATH_INTELLIGENCE&&window.AKSI_POLYNOMIAL_PROOF);
    await page.waitForFunction(()=>document.querySelector("#st")?.textContent.includes("poly=true"));
    await page.locator("#q").fill("Сколько будет одна треть плюс одна шестая?");
    await page.locator("#go").click();
    await page.locator(".msg.bot").filter({hasText:"Точный результат: 1/2"}).waitFor();
    await page.locator(".msg.bot .badge").filter({hasText:"math-core"}).waitFor();

    await page.locator("button[data-q='Докажи, что (x+y)^2 равно x^2 + 2*x*y + y^2']").click();
    await page.locator(".msg.bot").filter({hasText:"ALGEBRAIC_IDENTITY_PROVED"}).waitFor();
    await page.locator(".msg.bot .badge").filter({hasText:"polynomial-proof"}).waitFor();

    await page.locator("button[data-action='diagnostics']").click();
    await page.locator(".msg.bot").filter({hasText:"ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ"}).waitFor();
    await page.locator(".msg.bot .badge").filter({hasText:"11/11 checks"}).waitFor();

    await page.reload({waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.AKSI_BOT&&window.AKSI_POLYNOMIAL_PROOF);
    assert.deepEqual(errors,[]);

    const home=await context.newPage();
    const homeErrors=[];
    home.on("pageerror",e=>homeErrors.push(e.message));
    await home.route("**/*",route=>{
      const url=route.request().url();
      if(url.startsWith("http://127.0.0.1:4173/")) return route.continue();
      return route.abort();
    });
    await home.goto("http://127.0.0.1:4173/",{waitUntil:"domcontentloaded"});
    await home.waitForFunction(()=>window.AKSIPolicyFirewall&&window.AKSIKernel&&window.AKSIAgent&&typeof window.AKSIAgent.status==="function",{timeout:20000});
    const runtime=await home.evaluate(()=>{
      const agent=window.AKSIAgent.status();
      const memoryAction=agent.registered_actions.find(action=>action.id==="knowledge.read");
      return {
        kernelState:window.AKSIKernel.status().kernel.state,
        firewall:typeof window.AKSIPolicyFirewall.decide==="function",
        memoryCapability:memoryAction&&memoryAction.capability,
        policyName:"sovereign"
      };
    });
    assert.equal(runtime.kernelState,"ready","main homepage kernel must boot successfully");
    assert.equal(runtime.firewall,true,"main homepage must load the policy firewall");
    assert.equal(runtime.memoryCapability,"memory","knowledge actions must declare the memory capability");
    const deniedNetwork=await home.evaluate(async()=>{
      let calls=0;
      window.AKSIAgent.registerAction("e2e.network",{capability:"network",run:async()=>{calls+=1;return {ok:true};}});
      const result=await window.AKSIAgent.execute([{action:"e2e.network"}]);
      return {status:result.status,reason:result.results[0].reason,calls};
    });
    assert.equal(deniedNetwork.status,"blocked","sovereign policy must deny network capability by default");
    assert.equal(deniedNetwork.reason,"policy_denied");
    assert.equal(deniedNetwork.calls,0,"denied network action must not run");
    assert.deepEqual(homeErrors,[]);
    console.log("AKSI browser E2E: bot math/proofs + main homepage boot + firewall denial — passed");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
