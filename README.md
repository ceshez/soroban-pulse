# Soroban Pulse

Developer tools for inspecting Stellar/Soroban contract TTL and transactions. The project is at the beginning of M1; see [state.md](state.md) for verified progress and dependencies.

## Local setup

Requires Node.js 20.9+ and npm. On Windows, if `npm` resolves to a broken user shim, call `C:\Program Files\nodejs\npm.cmd` explicitly.

```powershell
cd 'C:\Users\carlo\puravida hackathon'
& 'C:\Program Files\nodejs\npm.cmd' install
& 'C:\Program Files\nodejs\npm.cmd' run dev
```

Open <http://localhost:3000>. TTL Guard reads live Testnet contracts. To enable Mainnet locally, create `apps/web/.env.local` with `STELLAR_MAINNET_RPC_URL` set to a Mainnet RPC endpoint; [.env.example](.env.example) shows one public provider. Mainnet is read-only.

For the standalone design preview, with no package installation:

```powershell
cd 'C:\Users\carlo\puravida hackathon'
py -m http.server 8000 -d preview
```

Open <http://localhost:8000> for TTL Guard and <http://localhost:8000/debugger.html> for Debugger. Preview values are illustrative and no transaction can be signed there.

## Checks

```powershell
& 'C:\Program Files\nodejs\npm.cmd' run typecheck
& 'C:\Program Files\nodejs\npm.cmd' run lint
& 'C:\Program Files\nodejs\npm.cmd' run build
& 'C:\Program Files\nodejs\npm.cmd' test
```

The core accepts an injected Stellar RPC client. `apps/web` configures server-side RPC endpoints with the variables in [.env.example](.env.example). Run `node scripts/probe-ttl.mjs` after building to repeat the live Testnet and Mainnet SAC checks.
