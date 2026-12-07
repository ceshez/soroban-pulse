# Soroban Pulse MCP

Read-only MCP server for Soroban Pulse. It exposes `check_contract_ttl` and
`debug_soroban_xdr`, using the same core implementations and JSON results as
the web debugger. It never signs transactions, starts login flows or submits
transactions.

There are two connection modes:

- **Remote Streamable HTTP:** a client connects to `https://your-host/mcp` and
  does not download this repository.
- **Local stdio:** a private/offline client launches the built Node process.

## Run the remote endpoint

The deployed web app also serves the same tools at
`https://soroban-pulse.vercel.app/api/mcp` (health:
`https://soroban-pulse.vercel.app/api/mcp/health`). Open `/mcp` in a browser
for connection instructions. A direct browser GET to `/api/mcp` redirects there;
MCP clients should use the endpoint URL itself.

From the repository root with Node and npm installed:

```powershell
npm install
npm run build -w @pulse/core
npm run build -w @pulse/mcp-server
$env:STELLAR_TESTNET_RPC_URL = 'https://soroban-testnet.stellar.org'
$env:STELLAR_MAINNET_RPC_URL = 'https://stellar.api.onfinality.io/public'
node apps/mcp-server/dist/index.js
```

The remote server is started separately:

```powershell
node apps/mcp-server/dist/remote-index.js
```

It listens on `http://0.0.0.0:8787/mcp` by default. Configure `PORT`,
`MCP_REMOTE_HOST`, `MCP_REMOTE_PATH`, `MCP_CORS_ORIGIN` and, for a protected
deployment, `MCP_REMOTE_TOKEN`. The health endpoint is `/healthz`. When a token
is configured, clients must send `Authorization: Bearer <token>`.

Deploy this process behind HTTPS before sharing it publicly. The endpoint is
stateless and read-only; it does not retain MCP sessions or user credentials.

## Run the local stdio endpoint

```powershell
npm install
npm run build -w @pulse/core
npm run build -w @pulse/mcp-server
$env:STELLAR_TESTNET_RPC_URL = 'https://soroban-testnet.stellar.org'
$env:STELLAR_MAINNET_RPC_URL = 'https://stellar.api.onfinality.io/public'
node apps/mcp-server/dist/index.js
```

The process waits for an MCP client. Its stdout contains only JSON-RPC messages; diagnostics go to stderr. It reads the two RPC environment variables directly and does not load `.env.local`. Testnet defaults to the public Stellar RPC. Mainnet must be configured explicitly. Endpoint URLs and raw provider errors are never included in tool results or diagnostics.

## Tool contract

`check_contract_ttl` — “Check instance and WASM expiration for a Stellar contract.”

Input requires `network` (`testnet` or `mainnet`) and a valid contract StrKey in `contractId`. Extra fields, malformed IDs and checksum errors fail input validation. The listed output schema describes `ContractTtlResult`: network, ledger source, contract, observed ledger, optional cadence and the instance/WASM entries with their individual ledgers, TTL, hours/days and risk or unavailability reason. `structuredContent` is the core result without a wrapper; `content` is a short English summary.

RPC failures return `isError: true` and a JSON text content block with `code`, English `message` and `network`. Codes distinguish `rpc_not_configured` and `rpc_unavailable`; input-schema failures are reported by the MCP SDK as `Input validation error`. Errors omit `structuredContent` because SDK 1.32.2's client validates any structured content against the success schema even on error results. No absent value becomes zero or healthy.

`debug_soroban_xdr` — “Simulate a Soroban envelope or inspect a recorded transaction by hash.”

Input requires `network`, `kind` (`xdr` or `hash`) and `value`. With XDR, optional `authMode` is `enforce` (default), `record` or `record_allow_nonroot`. Recording discovers required authorization without validating signatures. Hash queries reject `authMode` and never resimulate; to simulate against current state, explicitly make another call with `kind=xdr` and the recovered envelope. The output schema covers the complete `DebugReport`, including origin/ledger/mode, diagnosis/action/evidence, recursive G/C auth and nonce evidence, observed calls and arguments, footprint bytes, resource meanings and optional restoration/history fields. Text summaries preserve mode, origin and ledger. Failed simulated or historical execution is a valid report (`outcome=failed`), separate from tool query errors.

```json
{
  "network": "testnet",
  "kind": "xdr",
  "value": "<transaction envelope XDR>",
  "authMode": "record"
}
```

```json
{
  "network": "testnet",
  "kind": "hash",
  "value": "db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe"
}
```

Core error codes remain available in JSON text content, including `invalid_xdr`, `invalid_hash`, `operation_not_supported`, `invalid_auth_mode`, `transaction_unavailable` and `rpc_unavailable`. A history miss includes the RPC's ledger coverage and an action to paste XDR. Read-only simulations do not submit transactions, fund accounts or prove a signature without the core's per-authorization evidence.

## Claude Desktop setup

After building, add the following server entry through Claude Desktop's MCP configuration. Replace the absolute path with your clone's location. This is an example for the client configuration, not an instruction to modify existing configuration automatically.

```json
{
  "mcpServers": {
    "soroban-pulse": {
      "command": "node",
      "args": [
        "C:/Users/carlo/puravida hackathon/apps/mcp-server/dist/index.js"
      ],
      "env": {
        "STELLAR_TESTNET_RPC_URL": "https://soroban-testnet.stellar.org",
        "STELLAR_MAINNET_RPC_URL": "https://stellar.api.onfinality.io/public"
      }
    }
  }
}
```

Use an absolute Node executable path if Node is not available in the client's environment. Restart or reload the MCP connection after changing its environment. List the server's tools, then request `check_contract_ttl` with an explicit network and Contract ID. Real Claude Desktop version and execution evidence remain pending under G9.

## Cursor setup

Add a stdio MCP server named `soroban-pulse` through Cursor's MCP configuration, using the same `command`, absolute `args` path and explicit `env` values shown above. Reload the connection, verify its tool list, then call `check_contract_ttl` on each network. Real Cursor version and execution evidence remain pending under G9; the official protocol-client tests below do not substitute for IDE acceptance.

## Verification

```powershell
npm test
# Only the MCP transport suite:
npm test -w @pulse/mcp-server
node scripts/probe-mcp-ttl.mjs
node scripts/probe-mcp-debug.mjs
```

The tests build core and MCP, then use the official MCP client over child-process stdio. They compare controlled RPC fixtures against the core/backend JSON, exercise validation and provider errors, and inspect raw stdout. Debugger fixtures include signed/missing/unavailable G/C auth, nested calls with complex arguments, partial failures, budget/storage diagnosis, restoration and history without automatic resimulation. Live probes start the built production entry with explicitly configured public RPC URLs and record `docs/evidence/m1-09-mcp-live.json` or `m1-10-mcp-live.json`. SDK version: `@modelcontextprotocol/sdk` 1.32.2; Stellar SDK 17.5.0. Only the official protocol client is verified here; real IDE execution is still required before G9/G3 can close.
