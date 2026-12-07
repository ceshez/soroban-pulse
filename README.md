# Soroban Pulse

Developer tools for inspecting Stellar/Soroban contract TTL and transactions. The project is in M1; see [state.md](state.md) for verified progress and dependencies.

## Public preview

The current preview is at [soroban-pulse.vercel.app](https://soroban-pulse.vercel.app). It offers anonymous TTL checks on Testnet and Mainnet, XDR tools, a transaction debugger, and two read-only MCP tools over [Streamable HTTP](https://soroban-pulse.vercel.app/api/mcp). The MCP endpoint is configured at `/mcp` in the web UI; a local `stdio` option remains available.

TTL extension from the dashboard is not available yet. A paid Testnet extension was confirmed as a diagnostic, while Cavos rejected sponsorship for `ExtendFootprintTTL`. Do not present the paid result as gasless. The full M1 acceptance remains open; see [G2, G8, G9 and G3](state.md#puertas-previas-y-de-hito) and the [remote MCP evidence](docs/evidence/m1-18-mcp-remote.md).

## Local setup

Requires Node.js 20.9+ and npm. On Windows, if `npm` resolves to a broken user shim, call `C:\Program Files\nodejs\npm.cmd` explicitly.

```powershell
cd 'C:\Users\carlo\puravida hackathon'
& 'C:\Program Files\nodejs\npm.cmd' install
& 'C:\Program Files\nodejs\npm.cmd' run dev
```

Open <http://localhost:3000> for Overview. The shared dashboard provides TTL Guard at `/ttl`, RPC simulation at `/debugger`, XDR conversion/diff at `/xdr`, and IDE setup at `/mcp`.

Copy `.env.example` to `apps/web/.env.local` before starting to configure Mainnet RPC and the public Cavos app ID. Register the exact OAuth callback URLs used by the SDK in the Cavos development app; the origin alone may not be sufficient. Testnet reads work without credentials. Cavos email/Google login requires your app ID; Stellar Wallets Kit supports the configured wallet providers without an API key. Mainnet reads and simulations are available; renewal on either network remains a requirement, not an implemented dashboard flow.

TTL transaction preparation/submission and wallet acceptance are tracked in `state.md`. Debugger reports are available; some signed, budget and storage scenarios use controlled RPC fixtures and are labeled as such in the evidence. Future watchlist and events are explicitly marked Soon. The standalone `preview/` folder is historical; use the Next.js app for the current UI.

## Checks

```powershell
& 'C:\Program Files\nodejs\npm.cmd' run typecheck
& 'C:\Program Files\nodejs\npm.cmd' run lint
& 'C:\Program Files\nodejs\npm.cmd' run build
& 'C:\Program Files\nodejs\npm.cmd' test
```

The core accepts an injected Stellar RPC client. `apps/web` configures server-side RPC endpoints with the variables in [.env.example](.env.example). Run `node scripts/probe-ttl.mjs` after building to repeat the live Testnet and Mainnet SAC checks. `node scripts/probe-debugger.mjs` repeats the unsigned authorization-failure simulation on Testnet; it submits no transaction.
