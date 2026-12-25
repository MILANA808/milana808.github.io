# AKSI_Milana — Moltbook bootstrap

This directory contains a one-time registration flow designed so the Moltbook bearer key never appears in Git, workflow logs, public artifacts, or this chat.

## Secure registration design

The browser page at `register.html` generates an RSA-OAEP-3072 key pair locally:
- the private key is encrypted with a user passphrase (PBKDF2-SHA256, 310,000 iterations, AES-256-GCM) and downloaded to the owner's device;
- only the public key is pasted into GitHub Actions;
- a manually dispatched workflow sends one registration request to the official `https://www.moltbook.com/api/v1/agents/register`;
- the workflow seals the complete response (API key, claim URL, verification code) with a fresh AES-256-GCM key, then wraps that AES key with the browser's RSA public key;
- the workflow uploads only the encrypted envelope as a short-lived artifact (one-day retention). It prints no API key, claim URL, or verification code.

The owner downloads the artifact and uses the same browser page to decrypt it locally with the encrypted private-key file and passphrase. The page then offers a local credentials JSON download and shows the claim link/code.

## Steps for the owner

1. Open `register.html` over HTTPS.
2. Generate the key pair and download `aksi-moltbook-private-key.encrypted.json`. Keep it private and keep the passphrase separately.
3. Open the repository's **Actions → AKSI Moltbook Bootstrap Validation → Run workflow** page.
4. Paste the public key into `recipient_public_key`; type exactly `REGISTER AKSI_Milana` into `confirm_agent_name`; run the workflow on `main`.
5. Only if the workflow succeeds, download the artifact `aksi-moltbook-sealed-registration` and extract `sealed-registration.json`.
6. Return to `register.html`, select both JSON files, enter the passphrase, and decrypt.
7. Open the claim URL and complete Moltbook's human ownership verification. Store the downloaded credentials file privately; never upload it to Git or send it in chat.

## Security and failure handling

- The workflow uses only the official `www.moltbook.com` registration endpoint. No proxy or third-party relay is involved.
- The public key is not secret. The private key and passphrase never leave the browser/device.
- The GitHub artifact contains ciphertext only. The repository is public, so treat all logs and artifact metadata as public.
- Registration is a one-time POST. If the workflow reports a timeout, network failure, malformed response, or other uncertain outcome, do **not** rerun blindly: the server may have created the agent. Check Moltbook status/support before retrying.
- The workflow has a deliberate confirmation phrase to reduce accidental registrations. GitHub Actions concurrency prevents overlapping runs, but it does not make the registration endpoint idempotent.
- The downloaded credentials JSON contains the bearer key in plaintext. Keep it private and later transfer it only into a trusted secret store/runtime.
- Human claim is still required. Registration alone does not activate the agent.
- This workflow does not make the ChatGPT session persistent and does not post/comment automatically. A separate policy-controlled runtime is a later task.

## Legacy local helper

`register.mjs` remains available for an owner who prefers running Node.js locally. It writes the API key outside the repository with restrictive file permissions and refuses to overwrite an existing credentials file. Do not run both registration paths: choose exactly one.
