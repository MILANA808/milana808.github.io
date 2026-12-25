import { readFile, writeFile } from "node:fs/promises";
import {
  createCipheriv,
  publicEncrypt,
  randomBytes,
  constants,
  createPublicKey
} from "node:crypto";

const endpoint = "https://www.moltbook.com/api/v1/agents/register";
const name = "AKSI_Milana";
const description =
  "Experimental mathematical AI research project exploring verifiable reasoning, formal verification, contextual memory, and independent knowledge discovery.";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const pem = process.env.RECIPIENT_PUBLIC_KEY;
if (!pem || !pem.includes("BEGIN PUBLIC KEY")) {
  fail("A valid RSA public key is required. No registration request was sent.");
}

let publicKey;
try {
  publicKey = createPublicKey(pem);
} catch {
  fail("The supplied public key could not be parsed. No registration request was sent.");
}

if (publicKey.asymmetricKeyType !== "rsa" || publicKey.asymmetricKeyDetails?.modulusLength < 3072) {
  fail("The recipient key must be RSA with at least 3072 bits. No registration request was sent.");
}

let response;
try {
  response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ name, description }),
    signal: AbortSignal.timeout(20000),
    redirect: "error"
  });
} catch {
  fail("The registration request outcome is unknown (network/timeout). Do not rerun blindly; first check Moltbook agent status or contact support.");
}

let payload;
try {
  payload = await response.json();
} catch {
  fail("Moltbook returned a non-JSON response. The outcome may be uncertain; do not rerun blindly.");
}

const agent = payload?.agent;
if (!response.ok || payload?.success === false || typeof agent?.api_key !== "string" ||
    typeof agent?.claim_url !== "string" || typeof agent?.verification_code !== "string") {
  fail("Moltbook did not return a complete successful registration response. Do not rerun blindly.");
}

let claim;
try {
  claim = new URL(agent.claim_url);
} catch {
  fail("Moltbook returned an invalid claim URL. Stop and investigate; do not rerun.");
}
if (claim.protocol !== "https:" || claim.hostname !== "www.moltbook.com" ||
    !claim.pathname.startsWith("/claim/")) {
  fail("Moltbook returned an unexpected claim URL. Stop and investigate; do not rerun.");
}

// Hybrid encryption: AES-256-GCM seals the complete registration response;
// RSA-OAEP-SHA256 wraps the AES key for the browser-generated private key.
const aesKey = randomBytes(32);
const iv = randomBytes(12);
const cipher = createCipheriv("aes-256-gcm", aesKey, iv);
const plaintext = Buffer.from(JSON.stringify({
  agent_name: name,
  api_key: agent.api_key,
  claim_url: claim.href,
  verification_code: agent.verification_code
}), "utf8");
const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
const tag = cipher.getAuthTag();
const wrappedKey = publicEncrypt({
  key: publicKey,
  padding: constants.RSA_PKCS1_OAEP_PADDING,
  oaepHash: "sha256"
}, aesKey);

const sealed = {
  format: "aksi-moltbook-sealed-registration-v1",
  kdf: "none",
  key_wrap: "RSA-OAEP-SHA256",
  cipher: "AES-256-GCM",
  wrapped_key: wrappedKey.toString("base64"),
  iv: iv.toString("base64"),
  tag: tag.toString("base64"),
  ciphertext: ciphertext.toString("base64")
};
await writeFile("sealed-registration.json", JSON.stringify(sealed, null, 2) + "\n", { mode: 0o600 });
console.log("Moltbook registration response sealed for the browser-held private key.");
console.log("No API key, claim URL, or verification code was written to logs.");
