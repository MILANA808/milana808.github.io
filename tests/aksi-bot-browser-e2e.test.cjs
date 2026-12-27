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

    await page.goto("http://127.0.0.1:4173/math-ai.html",{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.AKSIAnswerRouter&&window.AKSI_MATH_INTELLIGENCE&&window.AKSI_POLYNOMIAL_PROOF);
    await page.locator("#expr").fill("1/3+1/6");
    await page.locator("#calculate").click();
    await page.locator("#calcresult").filter({hasText:"= 1/2"}).waitFor();
    await page.locator("#mathproof").waitFor({state:"visible"});
    assert.match(await page.locator("#mathproof").textContent(),/AKSI-EXACT-RATIONAL\/1/);
    assert.match(await page.locator("#mathproof").textContent(),/ПРОЙДЕНА/);

    await page.locator("#question").fill("Сколько будет одна треть плюс одна шестая?");
    await page.locator("#send").click();
    await page.locator(".bubble.ai").filter({hasText:"1/2"}).waitFor();
    assert.match(await page.locator("#mathproof").textContent(),/AKSI-EXACT-RATIONAL\/1/);

    await page.locator("#question").fill("Докажи, что (x+y)^2 равно x^2 + 2*x*y + y^2");
    await page.locator("#send").click();
    await page.waitForFunction(()=>document.querySelector("#mathproof")?.textContent.includes("AKSI-POLY-ID/0.1"));
    assert.match(await page.locator("#mathproof").textContent(),/ПРОЙДЕНА/);

    await page.locator("#question").fill("x^2+1=(x+1)*(x-1)");
    await page.locator("#send").click();
    await page.waitForFunction(()=>document.querySelector("#mathproof")?.textContent.includes("РАВЕНСТВО НЕ ЯВЛЯЕТСЯ ТОЖДЕСТВОМ"));

    await page.locator("#question").fill("x/y=y");
    await page.locator("#send").click();
    await page.waitForFunction(()=>document.querySelector("#mathproof")?.textContent.includes("ФОРМУЛА НЕ ДОКАЗАНА"));

    await page.locator("#expr").fill("sqrt(81)");
    await page.locator("#calculate").click();
    await page.locator("#calcresult").filter({hasText:"9"}).waitFor();
    assert.equal(await page.locator("#mathproof").isVisible(),false);

    assert.deepEqual(errors,[]);
    console.log("AKSI browser E2E: bot + dedicated Math AI exact arithmetic, polynomial proof, non-identity, unsupported formula and floating-point fallback — passed");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
