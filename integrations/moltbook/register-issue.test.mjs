import test from "node:test";
import { resolveAgentName } from "./agent-name.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  generateKeyPairSync, publicEncrypt, privateDecrypt,
  randomBytes, createCipheriv, createDecipheriv, constants
} from "node:crypto";

test("RSA-OAEP-SHA256 and AES-256-GCM envelope round-trip", () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength:3072, publicExponent:0x10001 });
  const aesKey=randomBytes(32), iv=randomBytes(12);
  const plaintext=Buffer.from(JSON.stringify({agent_name:"AKSI_Research_2026",api_key:"test-only",claim_url:"https://www.moltbook.com/claim/test",verification_code:"test-0000",request_id:"00000000-0000-4000-8000-000000000000"}));
  const cipher=createCipheriv("aes-256-gcm",aesKey,iv);
  const ciphertext=Buffer.concat([cipher.update(plaintext),cipher.final()]);
  const wrapped=publicEncrypt({key:publicKey,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:"sha256"},aesKey);
  const unwrapped=privateDecrypt({key:privateKey,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:"sha256"},wrapped);
  const decipher=createDecipheriv("aes-256-gcm",unwrapped,iv);
  decipher.setAuthTag(cipher.getAuthTag());
  assert.equal(Buffer.concat([decipher.update(ciphertext),decipher.final()]).toString(),plaintext.toString());
});

test("one-time owner registration is locked before the Moltbook POST", async () => {
  const source=await readFile(new URL("./register-issue.mjs",import.meta.url),"utf8");
  assert.ok(source.indexOf("AKSI_MOLTBOOK_REGISTRATION_LOCK_V1")<source.indexOf("fetch(endpoint,{"));
  assert.match(source,/actor !== "MILANA808"/);
  assert.match(source,/AKSI_MOLTBOOK_RESULT_V1/);
  assert.match(source,/AKSI_MOLTBOOK_ERROR_V1/);
  assert.match(source,/priorComments\.some/);
  assert.match(source,/Agent: "\+agentName/);
  assert.doesNotMatch(source,/console\.(?:log|error)\([^\n]*(?:api_key|claim_url|verification_code)/i);
});

test("browser flow persists private key locally for resume and calls only public GitHub API", async () => {
  const html=await readFile(new URL("./register.html",import.meta.url),"utf8");
  assert.match(html,/crypto\.subtle\.generateKey/);
  assert.match(html,/privateKey=pair\.privateKey/);
  assert.match(html,/indexedDB\.open/);
  assert.match(html,/savePending\(requestId,privateKey\)/);
  assert.match(html,/loadPending/);
  assert.match(html,/закрытый ключ сохраняется локально в IndexedDB/i);
  assert.doesNotMatch(html,/закрытый ключ хранится только в памяти этой вкладки/i);
  assert.match(html,/const pending=await loadPending\(\)\.catch\(\(\)=>null\)/);
  assert.match(html,/https:\/\/api\.github\.com/);
  assert.match(html,/AKSI_MOLTBOOK_REQUEST_V1/);
  assert.doesNotMatch(html,/localStorage|sessionStorage|sendBeacon|XMLHttpRequest/);
});

test("legacy registration payloads remain AKSI_Milana while explicit AKSI payloads stay distinct", () => {
  assert.equal(resolveAgentName("<!-- AKSI_MOLTBOOK_REQUEST_V1 --><aksi-request-id>legacy</aksi-request-id><aksi-public-key>AA==</aksi-public-key>"), "AKSI_Milana");
  assert.equal(resolveAgentName("<aksi-agent-name>AKSI</aksi-agent-name>"), "AKSI");
  assert.equal(resolveAgentName("<aksi-agent-name>AKSI_Milana</aksi-agent-name>"), "AKSI_Milana");
  assert.equal(resolveAgentName("<aksi-agent-name>AKSI_Research_2026</aksi-agent-name>"), "AKSI_Research_2026");
  assert.equal(resolveAgentName("<aksi-agent-name>UNKNOWN</aksi-agent-name>"), null);
});

test("agent identity lock scan uses exact explicit name, including the unique AKSI identity", () => {\n  const legacy = resolveAgentName("legacy issue without identity tag");\n  const aksi = resolveAgentName("<aksi-agent-name>AKSI</aksi-agent-name>");\n  const unique = resolveAgentName("<aksi-agent-name>AKSI_Research_2026</aksi-agent-name>");\n  assert.equal(legacy, "AKSI_Milana");\n  assert.notEqual(aksi, unique);\n  assert.equal(unique, "AKSI_Research_2026");\n});\n