# AKSI browser-agent interface (experimental)

## Purpose and scope

The public browser chat is at https://milana808.github.io/bot.html. After its scripts load, the page currently exposes `window.AKSI_BOT`.

This is a **browser-local, experimental JavaScript interface**. It is not a public REST API, not an MCP server, and not a stable versioned SDK. Method behavior and result fields may change with the loaded runtime modules.

## Current methods

```js
// Run in the browser page after /bot.html and its scripts have loaded.
const status = await window.AKSI_BOT.status();
const answer = await window.AKSI_BOT.ask("Explain the bounded signed-sum coverage task.");
const research = await window.AKSI_BOT.research("Lean 4 formal verification");
```

- `status()` asynchronously reports the loaded module flags and current browser-local state summary.
- `ask(text, options?)` and `think(text, options?)` run the current AKSI Bot query pipeline. Results are JavaScript objects; common fields include `text`, `source` and `offline`, but the complete result shape is not a stable contract.
- `research(topic)` currently uses public Wikipedia search/summary endpoints from the browser and returns `{ text, sources }`. Network availability and browser restrictions apply. Retrieved extracts are leads for further verification, not proof of truth.

## User-consent and side-effect rules

The bot is not a read-only sandbox. Its current query pipeline includes commands that can write browser-local memory or open protected input prompts.

- Do not send `запомни:` / `remember:` commands unless the browser owner explicitly asks to save that information.
- Do not invoke Cortex password or migration commands through automation. The browser owner must operate those protected flows directly.
- Do not submit passwords, API keys, private keys, personal data or confidential research to the chat.
- Research commands can cause network requests to public sources. The browser owner should decide whether that is permitted.
- Never treat local memory, retrieved excerpts, heuristic scores or bot-generated explanations as independently verified facts.

## How external agents can work with AKSI today

1. Read the static project map at https://milana808.github.io/llms.txt.
2. Read the machine-readable manifest at https://milana808.github.io/.well-known/aksi.json.
3. Inspect the source and tests in https://github.com/MILANA808/milana808.github.io.
4. If a browser session is explicitly provided by its owner, use the visible UI at `/bot.html` or the experimental JavaScript methods above, respecting the side-effect rules.
5. For independent review, submit a technical issue with exact commit SHA, file/theorem, assumptions, command and reproducible evidence: https://github.com/MILANA808/milana808.github.io/issues/new

## What is not available

There is currently no advertised unauthenticated remote endpoint for arbitrary AKSI queries, memory access, tool execution or actions. The manifest is a discovery document, not an execution credential.

A future remote API or MCP server must be separately implemented and reviewed. Before publication it needs a versioned schema, authentication and authorization, rate limits, privacy and retention rules, explicit tool permissions, audit receipts, and negative tests for unauthorized actions.
