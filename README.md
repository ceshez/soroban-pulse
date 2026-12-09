# Soroban Pulse

> [!IMPORTANT]
> **📄 Statement of Work (v2) — Instawards:** read the [SOW online](docs/sow/README.md) or download the [original Word file](docs/sow/Soroban_Pulse_SOW_v2.docx). It covers the 30-day plan: Mainnet TTL renewal with Stellar Wallets Kit, Event Explorer + MCP event tool, and watchlist alerts with a Pro plan beta ($4,800 USD).

Developer tools for inspecting Stellar/Soroban contract TTL and transactions. The project is in M1; see [state.md](state.md) for verified progress and dependencies.

## Public preview

The current preview is at [soroban-pulse.vercel.app](https://soroban-pulse.vercel.app). It offers anonymous TTL checks on Testnet and Mainnet, XDR tools, a transaction debugger, and two read-only MCP tools over [Streamable HTTP](https://soroban-pulse.vercel.app/api/mcp). The MCP endpoint is configured at `/mcp` in the web UI; a local `stdio` option remains available.

TTL extension from the dashboard is out of scope for this PoC. Cavos rejected sponsorship for `ExtendFootprintTTL`, so the Cavos login is disabled in the public build (set `NEXT_PUBLIC_ENABLE_CAVOS=true` to show it locally). A paid Testnet extension was confirmed separately as a core diagnostic and is not gasless. See [state.md](state.md#puertas-previas-y-de-hito) and the [remote MCP evidence](docs/evidence/m1-18-mcp-remote.md).

## Local setup

Requires Node.js 20.9+ and npm. On Windows, if `npm` resolves to a broken user shim, call `C:\Program Files\nodejs\npm.cmd` explicitly.

```powershell
cd 'C:\Users\carlo\puravida hackathon'
& 'C:\Program Files\nodejs\npm.cmd' install
& 'C:\Program Files\nodejs\npm.cmd' run dev
```

Open <http://localhost:3000> for Overview. The shared dashboard provides TTL Guard at `/ttl`, RPC simulation at `/debugger`, XDR conversion/diff at `/xdr`, and IDE setup at `/mcp`.

Copy `.env.example` to `apps/web/.env.local` before starting to configure Mainnet RPC. Testnet reads work without credentials. The optional Cavos login (behind `NEXT_PUBLIC_ENABLE_CAVOS=true`) requires your app ID and the exact OAuth callback URLs registered in Cavos; Stellar Wallets Kit supports the configured wallet providers without an API key. Mainnet reads and simulations are available; renewal is not part of this PoC.

TTL transaction preparation/submission and wallet acceptance are tracked in `state.md`. Debugger reports are available; some signed, budget and storage scenarios use controlled RPC fixtures and are labeled as such in the evidence. Future watchlist and events are explicitly marked Soon. The standalone `preview/` folder is historical; use the Next.js app for the current UI.

## Checks

```powershell
& 'C:\Program Files\nodejs\npm.cmd' run typecheck
& 'C:\Program Files\nodejs\npm.cmd' run lint
& 'C:\Program Files\nodejs\npm.cmd' run build
& 'C:\Program Files\nodejs\npm.cmd' test
```

The core accepts an injected Stellar RPC client. `apps/web` configures server-side RPC endpoints with the variables in [.env.example](.env.example). Run `node scripts/probe-ttl.mjs` after building to repeat the live Testnet and Mainnet SAC checks. `node scripts/probe-debugger.mjs` repeats the unsigned authorization-failure simulation on Testnet; it submits no transaction.
