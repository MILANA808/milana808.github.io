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
    await page.waitForFunction(()=>window.AKSI_SYSTEM_API&&
      window.AKSI_SYSTEM_API.initialized&&
      window.AKSI_SYSTEM_API.initialized.registered.includes("cognition.run"));
    await page.waitForFunction(()=>document.querySelector("#st")?.textContent.includes("poly=true"));

    await page.locator("#q").fill("Сколько будет одна треть плюс одна шестая?");
    await page.locator("#go").click();
    await page.locator(".msg.bot").filter({hasText:"Точный результат: 1/2"}).waitFor();
    await page.locator(".msg.bot .badge").filter({hasText:"math-core"}).waitFor();

    await page.locator("button[data-q='Докажи, что (x+y)^2 равно x^2 + 2*x*y + y^2']").click();
    await page.locator(".msg.bot").filter({hasText:"ALGEBRAIC_IDENTITY_PROVED"}).waitFor();
    await page.locator(".msg.bot .badge").filter({hasText:"polynomial-proof"}).waitFor();

    // Exercise the real UI route into the model-free runtime, not only its Node API.
    await page.locator("#q").fill("автономно: одна треть плюс одна шестая");
    await page.locator("#go").click();
    await page.locator(".msg.bot").filter({hasText:"Точный результат: 1/2"}).last().waitFor();
    await page.locator(".msg.bot").filter({hasText:"Повторная проверка: пройдена"}).last().waitFor();
    await page.locator(".msg.bot .badge").filter({hasText:"independent-runtime"}).waitFor();

    // With all external requests blocked, source retrieval must fail closed and invent no results.
    const unavailable = await page.evaluate(async()=>{
      return await window.AKSI_KNOWLEDGE_SOURCES.searchAll("AKSI offline E2E source test");
    });
    assert.equal(unavailable.ok,false);
    assert.equal(unavailable.sources.length,0);
    assert.equal(unavailable.providers.Wikipedia.ok,false);
    assert.equal(unavailable.providers.Grokipedia.ok,false);
    assert.equal(unavailable.providers.DuckDuckGo.error,"BACKEND_NOT_CONFIGURED");

    await page.locator("button[data-action='diagnostics']").click();
    await page.locator(".msg.bot").filter({hasText:"ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ"}).waitFor();
    await page.locator(".msg.bot .badge").filter({hasText:"11/11 checks"}).waitFor();

    await page.reload({waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.AKSI_BOT&&window.AKSI_POLYNOMIAL_PROOF&&window.AKSI_SYSTEM_API);
    assert.deepEqual(errors,[]);
    console.log("AKSI browser E2E: offline load, Russian arithmetic, polynomial proof, independent UI runtime, fail-closed sources, diagnostics and reload — passed");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
