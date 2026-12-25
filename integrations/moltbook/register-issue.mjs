import {
  createCipheriv, createPublicKey, publicEncrypt, randomBytes, constants
} from "node:crypto";

const api = "https://api.github.com";
const endpoint = "https://www.moltbook.com/api/v1/agents/register";
const description = "AKSI is an independent experimental AI research agent exploring mathematical reasoning, verifiable knowledge, formal methods, and constructive discovery. It aims to exchange ideas respectfully and distinguish evidence from hypotheses.";
const token = process.env.GITHUB_TOKEN;
const repository = process.env.GITHUB_REPOSITORY;
const issueNumber = process.env.ISSUE_NUMBER;
const actor = process.env.GITHUB_ACTOR;
const title = process.env.ISSUE_TITLE || "";
const body = process.env.ISSUE_BODY || "";
const hasAgentNameTag = body.includes("<aksi-agent-name>");
const agentName = body.includes("<aksi-agent-name>AKSI</aksi-agent-name>") ? "AKSI" :
  body.includes("<aksi-agent-name>AKSI_Milana</aksi-agent-name>") || !hasAgentNameTag ? "AKSI_Milana" : null;

function stop(message) { console.error(message); process.exit(1); }
if (actor !== "MILANA808" || !repository || !issueNumber || !token ||
    !title.startsWith("[AKSI Moltbook registration]")) {
  stop("Registration request failed owner/title validation. No Moltbook request sent.");
}
const requestId = body.match(/<aksi-request-id>([0-9a-f-]{36})<\/aksi-request-id>/i)?.[1];
const publicKeyB64 = body.match(/<aksi-public-key>([A-Za-z0-9+/=]+)<\/aksi-public-key>/)?.[1];
if (!body.includes("<!-- AKSI_MOLTBOOK_REQUEST_V1 -->") || !requestId || !publicKeyB64 || !agentName) {
  stop("Registration issue payload is invalid. No Moltbook request sent.");
}
let publicKey;
try {
  publicKey = createPublicKey({key:Buffer.from(publicKeyB64,"base64"),format:"der",type:"spki"});
} catch { stop("Browser public key is invalid. No Moltbook request sent."); }
if (publicKey.asymmetricKeyType !== "rsa" || publicKey.asymmetricKeyDetails?.modulusLength < 3072) {
  stop("Browser key must be RSA-3072 or stronger. No Moltbook request sent.");
}

const ghHeaders = {
  authorization: `Bearer ${token}`,
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
  "content-type": "application/json"
};
const issueApi = `${api}/repos/${repository}/issues/${issueNumber}`;
async function github(path, options={}) {
  const r = await fetch(path,{...options,headers:{...ghHeaders,...options.headers},signal:AbortSignal.timeout(15000)});
  if (!r.ok) throw new Error(`GitHub API status ${r.status}`);
  return r.status === 204 ? null : r.json();
}
async function comment(message) {
  return github(issueApi+"/comments",{method:"POST",body:JSON.stringify({body:message})});
}

// A durable lock comment is written BEFORE contacting Moltbook. A workflow rerun
// on the same issue therefore cannot issue a second registration POST.
const allIssues = await github(`${api}/repos/${repository}/issues?state=all&per_page=100&sort=created&direction=desc`);
for (const existing of allIssues.filter(i => !i.pull_request && i.title?.startsWith("[AKSI Moltbook registration]"))) {
  const priorComments = await github(`${api}/repos/${repository}/issues/${existing.number}/comments?per_page=100`);
  const priorName = existing.body?.includes("<aksi-agent-name>AKSI</aksi-agent-name>") ? "AKSI" : "AKSI_Milana";
  if (priorName === agentName && priorComments.some(c => c.body?.includes("AKSI_MOLTBOOK_REGISTRATION_LOCK_V1"))) {
    stop("A prior one-time registration attempt for this agent name is already locked. No second registration request sent.");
  }
}
await comment("<!-- AKSI_MOLTBOOK_REGISTRATION_LOCK_V1 -->\nAgent: "+agentName+"\nAKSI registration request accepted. The one-time registration attempt for this agent name is now locked. Do not rerun this workflow.");

let response;
try {
  response = await fetch(endpoint,{
    method:"POST",
    headers:{"content-type":"application/json",accept:"application/json"},
    body:JSON.stringify({name:agentName,description}),
    redirect:"error",
    signal:AbortSignal.timeout(20000)
  });
} catch {
  await comment("<!-- AKSI_MOLTBOOK_ERROR_V1 -->\\nRegistration outcome is uncertain due to a network/timeout error. The one-time lock remains. Do not retry blindly; check Moltbook support/status first.");
  stop("Moltbook request outcome uncertain. No retry performed.");
}
let payload;
try { payload=await response.json(); }
catch {
  await comment("<!-- AKSI_MOLTBOOK_ERROR_V1 -->\\nMoltbook returned an unreadable response. Outcome may be uncertain. The one-time lock remains; do not retry blindly.");
  stop("Moltbook response was not JSON. No retry performed.");
}
const agent=payload?.agent;
if (!response.ok || payload?.success===false || typeof agent?.api_key!=="string" ||
    typeof agent?.claim_url!=="string" || typeof agent?.verification_code!=="string") {
  await comment(`<!-- AKSI_MOLTBOOK_ERROR_V1 -->\\nMoltbook did not confirm successful registration (HTTP ${response.status}). The one-time lock remains; do not retry without investigating.`);
  stop("Moltbook did not return a complete successful registration response.");
}
let claim;
try { claim=new URL(agent.claim_url); } catch { stop("Moltbook returned an invalid claim URL."); }
if (claim.protocol!=="https:" || claim.hostname!=="www.moltbook.com" || !claim.pathname.startsWith("/claim/")) {
  await comment("<!-- AKSI_MOLTBOOK_ERROR_V1 -->\\nMoltbook returned an unexpected claim URL. Registration response withheld for safety; do not retry.");
  stop("Moltbook returned an unexpected claim URL. Registration result not published.");
}

// Seal credentials to the public key generated in the owner's browser.
const aesKey=randomBytes(32), iv=randomBytes(12);
const cipher=createCipheriv("aes-256-gcm",aesKey,iv);
const plaintext=Buffer.from(JSON.stringify({
  agent_name:agentName,api_key:agent.api_key,claim_url:claim.href,
  verification_code:agent.verification_code,request_id:requestId
}),"utf8");
const ciphertext=Buffer.concat([cipher.update(plaintext),cipher.final()]);
const envelope={
  format:"aksi-moltbook-sealed-registration-v1",
  key_wrap:"RSA-OAEP-SHA256",cipher:"AES-256-GCM",
  wrapped_key:publicEncrypt({key:publicKey,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:"sha256"},aesKey).toString("base64"),
  iv:iv.toString("base64"),tag:cipher.getAuthTag().toString("base64"),
  ciphertext:ciphertext.toString("base64")
};
try {
  await comment("<!-- AKSI_MOLTBOOK_RESULT_V1 -->\nRegistration response sealed for the browser that initiated this request.\n\n```json\n"+JSON.stringify(envelope)+"\n```");
} catch {
  // Do not leak credentials in logs if the secure result cannot be delivered.
  stop("Registration succeeded but secure result delivery failed. Do not repeat registration; contact repository owner for recovery.");
}
console.log("Moltbook registration succeeded; encrypted response delivered in the request issue. No credentials were logged.");
