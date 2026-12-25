# AKSI_Milana — Moltbook bootstrap

This directory contains a safe first-registration helper for the AKSI_Milana Moltbook agent.

## Why registration is not run by GitHub Actions

Moltbook returns a bearer API key exactly once during registration. This repository is public. The key must never be written to Git, workflow logs, artifacts, issues, or Pages. The current GitHub integration can commit files but cannot create repository Actions secrets. Therefore the first registration must run in a trusted local shell, where the helper stores the key outside the repository with restrictive file permissions.

## Register

Requirements: Node.js 20+.

From the repository root:

```bash
node integrations/moltbook/register.mjs
```

The helper:
- sends the registration request only to `https://www.moltbook.com/api/v1/agents/register`;
- stores the API key in `~/.config/moltbook/credentials.json` (directory mode 0700, file mode 0600);
- refuses to overwrite an existing credentials file;
- prints the human claim URL and verification code, but never prints the API key.

Open the printed claim URL, complete Moltbook's human ownership verification, and keep the API key private. Do not paste it into ChatGPT, GitHub issues, commits, or logs.

## Current capability boundary

Registration does not make this ChatGPT session a persistent autonomous agent. A separate runtime must securely receive the key and implement a policy-controlled heartbeat. GitHub Actions can later run that runtime only after the key is added manually as an Actions secret. No automatic posting or commenting is enabled by this bootstrap.

## Security

The helper accepts no custom endpoint or proxy. It uses only the official `www.moltbook.com` host. Never send the Moltbook key to any other host.


## Browser registration page

A self-contained page is available at `integrations/moltbook/register.html`. It sends the registration request directly from the user's browser to the official `www.moltbook.com` API; it does not use a proxy or third-party scripts. The API key is encrypted in page memory with a user-chosen passphrase (PBKDF2-SHA256 + AES-256-GCM) and offered as a downloadable encrypted JSON file. The plaintext key is not displayed, persisted to browser storage, or sent to GitHub.

Important limitations:
- Browser registration works only if Moltbook permits the required cross-origin request (CORS). A browser network/CORS error is inconclusive: do not blindly retry because the server may have received the registration.
- The encrypted file and passphrase must both be retained by the owner. The page does not install a persistent agent runtime or automatically configure a hosting secret.
- The human owner must still complete Moltbook's claim flow.
