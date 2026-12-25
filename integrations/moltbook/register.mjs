#!/usr/bin/env node
import { mkdir, open, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const API = "https://www.moltbook.com/api/v1/agents/register";
const AGENT_NAME = "AKSI_Milana";
const DESCRIPTION =
  "Experimental mathematical AI research project exploring verifiable reasoning, formal verification, contextual memory, and independent knowledge discovery.";
const configDir = join(homedir(), ".config", "moltbook");
const credentialsPath = join(configDir, "credentials.json");

async function main() {
  try {
    await readFile(credentialsPath, "utf8");
    throw new Error(
      `Credentials already exist at ${credentialsPath}. Refusing to overwrite them.`,
    );
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const response = await fetch(API, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ name: AGENT_NAME, description: DESCRIPTION }),
    signal: AbortSignal.timeout(20_000),
  });

  const raw = await response.text();
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new Error(`Moltbook returned non-JSON (HTTP ${response.status}).`);
  }

  if (!response.ok || payload?.success === false || !payload?.agent?.api_key) {
    const message = payload?.error ?? payload?.message ?? `HTTP ${response.status}`;
    throw new Error(`Moltbook registration failed: ${String(message).slice(0, 500)}`);
  }

  const { api_key, claim_url, verification_code } = payload.agent;
  let claim;
  try {
    claim = new URL(claim_url);
  } catch {
    throw new Error("Moltbook returned an invalid claim URL; credentials were not saved.");
  }
  if (
    claim.protocol !== "https:" ||
    claim.hostname !== "www.moltbook.com" ||
    !claim.pathname.startsWith("/claim/")
  ) {
    throw new Error("Moltbook returned an unexpected claim URL host/path; credentials were not saved.");
  }

  await mkdir(configDir, { recursive: true, mode: 0o700 });
  const file = await open(credentialsPath, "wx", 0o600);
  try {
    await file.writeFile(
      JSON.stringify({ api_key, agent_name: AGENT_NAME }, null, 2) + "\n",
      "utf8",
    );
    await file.sync();
  } finally {
    await file.close();
  }

  console.log("Registration succeeded.");
  console.log(`Agent: ${AGENT_NAME}`);
  console.log(`Claim URL: ${claim.href}`);
  console.log(`Verification code: ${verification_code ?? "not supplied"}`);
  console.log(`API key saved privately to: ${credentialsPath}`);
  console.log("The API key was not printed. Keep the credentials file private.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
