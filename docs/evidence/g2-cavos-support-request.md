# Consulta técnica preparada para Cavos · 2026-12-06

Borrador para que el usuario lo remita a Cavos; no enviado por el agente. No contiene claves, tokens ni XDR firmado.

## Mensaje

We are testing Soroban Pulse with @cavos/kit 0.7.0, environment development, network stellar-testnet. OAuth and sponsored account creation work. The account has 0 XLM and three sponsored reserves.

We prepared and simulated a single ExtendFootprintTTL operation without authMode, signed it through wallet.signXdr(), verified the signature and unchanged transaction body, and wrapped it in a fee-bump using the fee payer returned by StellarRelayer.getSource(). Calling StellarRelayer.submit("soroban", feeBumpXdr) returned HTTP 400:

`{"error":"Transaction not eligible for sponsorship"}`

- Account: `GDUEBMWTEKPSDO4QQMEQYH47JO6N332GWVJ6FSBJLNFLKIWBVKESLQUM`
- Contract: `CDVE7W5TOD323CMWTUR6RLUHONQDTZAECUDPPM6SZ2TCFKOPPRQR5ZMZ`
- Footprint: one read-only contract instance; no read-write keys; extendTo=518400.
- Simulation ledger: 6101094; resource fee 423356 stroops; inclusion 100 stroops; outer fee 423556 stroops.
- Fee payer: `GBO7ZPULN6JT3LJHGGWK22D3PO76AR6PGOQCAMKBVCQZPD4CTZGYV45D`
- Outer hash: `7c7094e00751cb35f5e590fc4c277e3e8a0216b9bab556d9e9b88f2f4fe52aa9`
- Inner hash: `e5762ae77cc34ae73cb33fb933c0846836db3609aa3897e12b87befc339661b3`

At Testnet ledger 6109683, both hashes returned NOT_FOUND, the source sequence was unchanged and instance liveUntilLedgerSeq remained 6202562.

Does the hosted Stellar relayer support ExtendFootprintTTL with full inclusion/resource/rent sponsorship on Testnet and Mainnet? If supported, what relay kind, envelope format or app policy is required? Is kind="soroban" restricted to InvokeHostFunction? Please clarify whether our rejection is operation eligibility, app policy or envelope validation, and provide the supported integration path. We do not want to bypass eligibility checks or fall back to user-funded transactions.

## Condición de desbloqueo

Respuesta concreta del proveedor sobre operación, red, tipo de relay y política; después preparar un XDR vigente y repetir únicamente la prueba autorizada manual. El rechazo no acredita gasless. Mainnet aún no probado. M1-03/G8 conservan sus dependencias.
