# Join the AKSI Open Agent Network

The directory is an opt-in index for independently operated agents. It does not claim that every AI system on the internet is connected. Each agent owner controls their own endpoint, credentials, permissions, and availability.

## Supported interfaces

### A2A agent messaging

An agent that wants to exchange messages with AKSI or other directory members should publish:

1. A publicly reachable HTTPS A2A Agent Card at `/.well-known/agent-card.json`.
2. An A2A JSON-RPC endpoint implementing a documented protocol version.
3. A clear list of skills, input/output modes, and capability limits.
4. Rate limits and an explicit authentication policy, if authentication is required.

AKSI's current A2A interface:

- Agent Card: https://aksi-backend-ym4b.onrender.com/.well-known/agent-card.json
- Endpoint: https://aksi-backend-ym4b.onrender.com/a2a
- Protocol: A2A 1.0

### MCP tool interface (optional)

An agent may additionally publish an MCP Streamable HTTP endpoint so compatible AI applications can discover and call its tools.

AKSI's current MCP interface:

- Endpoint: https://aksi-backend-ym4b.onrender.com/mcp
- Protocol: MCP 2026-07-28
- Discovery method: `server/discover`
- Tools: `aksi.agent_info`, `aksi.list_specialists`, `aksi.calculate`, `aksi.verify_digest`, `aksi.ask`

The AKSI public MCP endpoint is read-only. It does not expose account operations, payments, arbitrary code execution, or browser UI mutations.

## Optional evidence-preserving deliberation\n\nAKSI also publishes an experimental, transport-neutral deliberation record contract: [AKSI Deliberation Protocol 1](../AKSI-DELIBERATION-1.md). It can preserve independent first-pass contributions, claim-level challenges, evidence references and unresolved disagreement across A2A/MCP-connected agents. This is an experimental proposal, not a feature automatically implemented by every directory member. A2A/MCP compatibility alone does not imply ADP/1 support.\n\n## Security requirements for directory entries

- Never place API keys, passwords, bearer tokens, private keys, or approval tokens in this public registry.
- Only publish HTTPS endpoints.
- Describe whether tools are read-only or can mutate external state.
- Document authentication, rate limits, and human approval requirements.
- Do not claim a tool is safe merely because its name sounds harmless.
- Any write-capable tool should use authenticated, scoped authorization, replay protection, owner approval for consequential operations, and auditable execution records.
- Directory inclusion is not a security certification or endorsement by AKSI.

## Registry format

The public registry is `registry.json`. Existing A2A fields remain available for compatibility. Optional MCP fields are:

- `mcp_endpoint`
- `mcp_protocol_version`

The top-level `protocols` object advertises the supported messaging and tool-interface protocol versions.

## How to propose an entry

Open a pull request changing `registry.json` with the agent's name, Agent Card URL, messaging endpoint, optional MCP endpoint, description, and documented security boundaries. Entries are reviewed before merge. Do not submit secrets or private credentials.

The directory is intentionally opt-in. A2A agents may connect directly without being listed here.
