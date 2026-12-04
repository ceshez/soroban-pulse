# Soroban Pulse

Developer tools for inspecting Stellar/Soroban contract TTL and transactions. The project is in M1; see [state.md](state.md) for verified progress and dependencies.

## Local setup

Requires Node.js 20.9+ and npm. On Windows, if `npm` resolves to a broken user shim, call `C:\Program Files\nodejs\npm.cmd` explicitly.

```powershell
cd 'C:\Users\carlo\puravida hackathon'
& 'C:\Program Files\nodejs\npm.cmd' install
& 'C:\Program Files\nodejs\npm.cmd' run dev
```

Open <http://localhost:3000> for Overview. The shared dashboard provides TTL Guard at `/ttl`, RPC simulation at `/debugger`, XDR conversion/diff at `/xdr`, and IDE setup at `/mcp`.

Copy `.env.example` to `apps/web/.env.local` before starting to configure Mainnet RPC and the public Cavos app ID. Register your localhost origin in the Cavos dashboard. Testnet reads work without credentials. Cavos email/Google login requires your app ID; Stellar Wallets Kit supports the configured wallet providers without an API key. Mainnet remains read-only.

TTL transaction preparation/submission and the full diagnostic presentation are still tracked in `state.md`. Future watchlist, events and relayer routes are explicitly marked Soon. The standalone `preview/` folder is historical; use the Next.js app for the current UI.

## Checks

```powershell
& 'C:\Program Files\nodejs\npm.cmd' run typecheck
& 'C:\Program Files\nodejs\npm.cmd' run lint
& 'C:\Program Files\nodejs\npm.cmd' run build
& 'C:\Program Files\nodejs\npm.cmd' test
```

The core accepts an injected Stellar RPC client. `apps/web` configures server-side RPC endpoints with the variables in [.env.example](.env.example). Run `node scripts/probe-ttl.mjs` after building to repeat the live Testnet and Mainnet SAC checks. `node scripts/probe-debugger.mjs` repeats the unsigned authorization-failure simulation on Testnet; it submits no transaction.
