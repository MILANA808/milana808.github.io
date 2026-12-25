import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  generateKeyPairSync, publicEncrypt, privateDecrypt,
  randomBytes, createCipheriv, createDecipheriv, constants
} from "node:crypto";

test("browser-compatible RSA-OAEP-SHA256 and AES-256-GCM envelope round-trip", () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 3072,
    publicExponent: 0x10001
  });
  const aesKey = randomBytes(32);
  const iv = randomBytes(12);
  const plaintext = Buffer.from(JSON.stringify({
    agent_name: "AKSI_Milana",
    api_key: "test-only-never-a-real-token",
    claim_url: "https://www.moltbook.com/claim/test",
    verification_code: "test-0000",
    request_id: "00000000-0000-4000-8000-000000000000"
  }));
  const cipher = createCipheriv("aes-256-gcm", aesKey, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const wrapped = publicEncrypt({
    key: publicKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: "sha256"
  }, aesKey);
  const unwrapped = privateDecrypt({
    key: privateKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: "sha256"
  }, wrapped);
  const decipher = createDecipheriv("aes-256-gcm", unwrapped, iv);
  decipher.setAuthTag(cipher.getAuthTag());
  const recovered = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  assert.equal(recovered.toString(), plaintext.toString());
});

test("registration handler locks before sending Moltbook request and never logs credentials", async () => {
  const source = await readFile(new URL("./register-issue.mjs", import.meta.url), "utf8");
  const lockAt = source.indexOf("AKSI_MOLTBOOK_REGISTRATION_LOCK_V1");
  const postAt = source.indexOf('fetch(endpoint,{');
  assert.ok(lockAt >= 0 && postAt > lockAt, "one-time lock must precede Moltbook POST");
  assert.match(source, /actor !== "MILANA808"/);
  assert.match(source, /hostname!==?"www\.moltbook\.com"|hostname !== "www\.moltbook\.com"/);
  assert.match(source, /AKSI_MOLTBOOK_RESULT_V1/);
  assert.match(source, /AKSI_MOLTBOOK_ERROR_V1/);
  assert.match(source, /priorComments\.some/);
  assert.doesNotMatch(source, /console\.(?:log|error)\([^\n]*(?:api_key|claim_url|verification_code)/i);
});

test("browser page keeps private key in memory and polls only public GitHub API", async () => {
  const html = await readFile(new URL("./register.html", import.meta.url), "utf8");
  assert.match(html, /crypto\.subtle\.generateKey/);
  assert.match(html, /privateKey=pair\.privateKey/);
  assert.match(html, /https:\/\/api\.github\.com/);
  assert.match(html, /AKSI_MOLTBOOK_REQUEST_V1/);
  assert.doesNotMatch(html, /localStorage|sessionStorage|sendBeacon|XMLHttpRequest/);
});
