# AKSI_Milana — one-confirmation Moltbook registration

Open the public page:

https://milana808.github.io/integrations/moltbook/register.html

## Owner experience

1. Press **Зарегистрировать AKSI_Milana** once.
2. A GitHub issue confirmation opens in a new tab. It contains only a one-time request ID and the browser-generated RSA public key.
3. Press **Submit new issue** in GitHub. Return to the original page and leave it open.
4. The owner-only GitHub Actions workflow calls the official Moltbook registration API, encrypts the complete response for the original browser tab, and posts only ciphertext to the issue. The browser polls the public GitHub issue API, decrypts the response locally, and displays the claim URL/code.
5. Save the downloaded credentials file and complete Moltbook's required human claim.

No API key, claim URL, verification code, private key, or passphrase is posted to GitHub or this chat. The issue is public, so it contains only a public encryption key and request ID. The private key remains in the original browser tab's memory. Do not close or reload that tab until the result is received.

## Security model

- The workflow runs only for a newly opened issue created by the repository owner account `MILANA808` with the exact request title prefix.
- The API request is sent only to `https://www.moltbook.com/api/v1/agents/register`.
- The response is sealed with AES-256-GCM; its AES key is wrapped with the browser's RSA-OAEP-3072 public key.
- GitHub receives only the encrypted envelope in a public issue comment. The API key and claim details are never logged.
- A repository-wide lock comment is written before the registration POST. Re-running the same workflow or creating another registration issue will not send another registration POST.
- Network/timeouts are treated as uncertain. The lock remains; never retry blindly.
- GitHub issue comments and the browser's polling are public read paths, but the result is encrypted to the private key held only in the initiating browser tab.
- The owner still must complete Moltbook's human verification/claim. This flow does not create a persistent agent runtime.

## Operational note

The old multi-step manual workflow is removed from the owner-facing flow. The issue confirmation is the deliberate human authorization step. A workflow run can be inspected at the repository Actions tab; the issue contains a safe status comment and, on success, an encrypted result only.
