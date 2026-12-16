"use strict";

const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const ORIGIN = "http://127.0.0.1:4173";
const TASK_ID = "task-two-party-e2e";
const APPROVAL_ID = "approval-two-party-e2e";
const SESSION_ID = "session-two-party-e2e";
const APPROVAL_TOKEN = "AKSI-TEST-ONE-TIME-TOKEN";

async function json(route, status, body) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function main() {
  let approval = null;
  let approvalRequest = null;
  let grantCount = 0;
  let executionCount = 0;
  let consumed = false;
  const apiRequests = [];

  async function mockApi(route) {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    const authorization = request.headers().authorization || "";
    apiRequests.push({ origin: url.origin, authorization });
    let body = {};
    if (request.postData()) {
      try { body = request.postDataJSON(); } catch { body = {}; }
    }

    if (path === "/api/login" && method === "POST") {
      const users = {
        "owner-test": { token: "owner-session-token", id: "owner-1" },
        "reviewer-test": { token: "reviewer-session-token", id: "reviewer-1" },
        "attacker-test": { token: "attacker-session-token", id: "attacker-9" },
      };
      const selected = users[body.username];
      if (!selected || body.password !== "test-password") {
        return json(route, 401, { detail: "Invalid credentials" });
      }
      return json(route, 200, {
        token: selected.token,
        user: { id: selected.id, username: body.username },
      });
    }

    if (path === "/api/logout" && method === "GET") {
      return json(route, 200, { ok: true });
    }

    if (path === "/api/agent/browser/sessions" && method === "POST") {
      if (authorization !== "Bearer owner-session-token" || body.task_id !== TASK_ID) {
        return json(route, 403, { detail: "Owner session required" });
      }
      return json(route, 200, { session_id: SESSION_ID });
    }

    const approvalCreatePath = `/api/agent/browser/sessions/${SESSION_ID}/approval`;
    if (path === approvalCreatePath && method === "POST") {
      if (authorization !== "Bearer owner-session-token") {
        return json(route, 403, { detail: "Owner session required" });
      }
      approvalRequest = body;
      approval = {
        id: APPROVAL_ID,
        task_id: TASK_ID,
        assigned_approver_id: body.approver_id,
        status: "PENDING",
        binding_hash: "sha256:test-binding-hash",
        binding: {
          action: body.action,
          selector: body.selector,
          text: body.text || null,
          url: "https://example.test/article",
        },
      };
      return json(route, 200, { approval: { ...approval, binding: undefined }, binding: approval.binding });
    }

    const approvalPath = `/api/core/tasks/${TASK_ID}/approval/${APPROVAL_ID}`;
    if (path === approvalPath && method === "GET") {
      if (authorization !== "Bearer reviewer-session-token" || !approval) {
        return json(route, 404, { detail: "Not found" });
      }
      return json(route, 200, { approval: { ...approval } });
    }

    if (path === `${approvalPath}/grant` && method === "POST") {
      if (authorization !== "Bearer reviewer-session-token" || !approval) {
        return json(route, 404, { detail: "Not found" });
      }
      if (approval.assigned_approver_id !== "reviewer-1" || approval.status !== "PENDING") {
        return json(route, 409, { detail: "Approval is not grantable" });
      }
      grantCount += 1;
      approval.status = "GRANTED";
      return json(route, 200, { token: APPROVAL_TOKEN });
    }

    const executePath = `/api/agent/browser/sessions/${SESSION_ID}/click`;
    if (path === executePath && method === "POST") {
      if (authorization !== "Bearer owner-session-token") {
        return json(route, 403, { detail: "Owner session required" });
      }
      if (!approval || approval.status !== "GRANTED" || consumed ||
          body.approval_token !== APPROVAL_TOKEN ||
          body.selector !== approvalRequest.selector) {
        return json(route, 409, { detail: "Approval token or action binding rejected" });
      }
      consumed = true;
      executionCount += 1;
      approval.status = "CONSUMED";
      return json(route, 200, { ok: true, executed: "browser.click", selector: body.selector });
    }

    return json(route, 404, { detail: `Unhandled test API route: ${method} ${path}` });
  }

  const browser = await chromium.launch({ headless: true });
  const ownerContext = await browser.newContext();
  const reviewerContext = await browser.newContext();
  const attackerContext = await browser.newContext();

  try {
    await ownerContext.addInitScript(({ taskId }) => {
      window.AKSI_TASK_ID = taskId;
    }, { taskId: TASK_ID });

    for (const context of [ownerContext, reviewerContext, attackerContext]) {
      await context.route("**/api/**", mockApi);
    }

    const owner = await ownerContext.newPage();
    await owner.goto(`${ORIGIN}/world/`);
    await owner.locator("#backend").fill(ORIGIN);
    await owner.locator("#ownerUsername").fill("owner-test");
    await owner.locator("#ownerPassword").fill("test-password");
    await owner.locator("#ownerLogin").click();
    await owner.waitForFunction(() => window.AKSI_AUTH?.owner?.user?.id === "owner-1");
    // Changing the editable field after login must not redirect bearer-token requests.
    await owner.locator("#backend").fill("https://attacker.example");
    assert.deepEqual(await owner.evaluate(() => Object.keys(window.AKSI_AUTH)), ["owner"]);

    await owner.locator("#browserActions").check();
    await owner.locator("#browserStart").click();
    await owner.waitForFunction(() => document.querySelector("#browserStatus").textContent.includes("READY"));

    await owner.locator("#assignedApproverId").fill("reviewer-1");
    await owner.locator("#browserSelector").fill("#publish");
    await owner.locator("#browserClick").click();
    await owner.waitForFunction(() => document.querySelector("#browserOut").textContent.includes("PENDING"));
    assert.equal(await owner.locator("#approvalTokenInput").inputValue(), "");
    assert.equal(await owner.locator("#executeApprovedAction").isDisabled(), true);
    assert.equal(await owner.evaluate(() => window.AKSI_AUTH.approver), undefined);
    assert.equal(approvalRequest.action, "browser.click");
    assert.equal(approvalRequest.selector, "#publish");

    const attacker = await attackerContext.newPage();
    await attacker.goto(`${ORIGIN}/world/approver.html`);
    await attacker.locator("#backend").fill(ORIGIN);
    await attacker.locator("#username").fill("attacker-test");
    await attacker.locator("#password").fill("test-password");
    await attacker.locator("#login").click();
    await attacker.waitForFunction(() => document.querySelector("#authStatus").textContent.includes("attacker-9"));
    await attacker.locator("#backend").fill("https://attacker.example");
    await attacker.locator("#taskId").fill(TASK_ID);
    await attacker.locator("#approvalId").fill(APPROVAL_ID);
    const deniedLoad = attacker.waitForResponse((response) =>
      response.url().includes(`/api/core/tasks/${TASK_ID}/approval/${APPROVAL_ID}`) &&
      response.request().method() === "GET"
    );
    await attacker.locator("#load").click();
    const deniedResponse = await deniedLoad;
    assert.equal(deniedResponse.status(), 404, "non-assigned user must receive 404");
    await attacker.waitForFunction(() => document.querySelector("#details").textContent.includes("Ошибка загрузки"));
    assert.equal(await attacker.locator("#grant").isDisabled(), true);

    const reviewer = await reviewerContext.newPage();
    await reviewer.goto(`${ORIGIN}/world/approver.html`);
    assert.equal(await reviewer.evaluate(() => typeof window.AKSI_AUTH), "undefined");
    await reviewer.locator("#backend").fill(ORIGIN);
    await reviewer.locator("#username").fill("reviewer-test");
    await reviewer.locator("#password").fill("test-password");
    await reviewer.locator("#login").click();
    await reviewer.waitForFunction(() => document.querySelector("#authStatus").textContent.includes("reviewer-1"));
    // The reviewer session must remain bound to its login origin as well.
    await reviewer.locator("#backend").fill("https://attacker.example");
    await reviewer.locator("#taskId").fill(TASK_ID);
    await reviewer.locator("#approvalId").fill(APPROVAL_ID);
    await reviewer.locator("#load").click();
    await reviewer.waitForFunction(() => document.querySelector("#details").textContent.includes("sha256:test-binding-hash"));
    assert.equal(await reviewer.locator("#grant").isDisabled(), false);
    assert.match(await reviewer.locator("#details").textContent(), /#publish/);
    assert.equal(grantCount, 0);

    await reviewer.locator("#grant").click();
    await reviewer.waitForFunction(() => document.querySelector("#token").textContent.includes("AKSI-TEST-ONE-TIME-TOKEN"));
    assert.equal(grantCount, 1);
    assert.equal(await owner.locator("#approvalTokenInput").inputValue(), "");

    await owner.locator("#approvalTokenInput").fill(APPROVAL_TOKEN);
    await owner.locator("#executeApprovedAction").click();
    await owner.waitForFunction(() => document.querySelector("#browserOut").textContent.includes("GRANTED_AND_CONSUMED"));
    assert.equal(executionCount, 1);
    assert.equal(consumed, true);
    assert.equal(approval.status, "CONSUMED");

    assert.equal(
      await owner.locator("#executeApprovedAction").isDisabled(),
      true,
      "the owner UI must disable execution after consuming the approval"
    );
    assert.equal(executionCount, 1, "the owner UI must not replay a consumed approval");

    const replayStatus = await owner.evaluate(async ({ sessionToken, token, selector, sessionId }) => {
      const response = await fetch(`/api/agent/browser/sessions/${sessionId}/click`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + sessionToken,
        },
        body: JSON.stringify({ selector, approval_token: token }),
      });
      return response.status;
    }, {
      sessionToken: "owner-session-token",
      token: APPROVAL_TOKEN,
      selector: "#publish",
      sessionId: SESSION_ID,
    });
    assert.equal(replayStatus, 409, "a consumed one-time approval must be rejected on replay");
    assert.equal(executionCount, 1);
    assert.equal(apiRequests.some((entry) => entry.origin === "https://attacker.example"), false,
      "editing the backend field after login must not send requests or bearer tokens to another origin");
    assert.equal(apiRequests.filter((entry) => entry.authorization.startsWith("Bearer ")).every((entry) => entry.origin === ORIGIN), true,
      "all authenticated API requests must remain pinned to the login origin");
    console.log("PASS: isolated owner/reviewer/attacker contexts; assignment check; persisted binding review; explicit grant; one-time execution, replay rejection, and token-origin pinning.");
  } finally {
    // Close contexts serially before closing the browser. Closing the browser
    // concurrently disposes its contexts and can race Target.disposeBrowserContext.
    for (const context of [ownerContext, reviewerContext, attackerContext]) {
      try {
        await context.close();
      } catch {
        // Browser shutdown may already have disposed a context after a prior failure.
      }
    }
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
