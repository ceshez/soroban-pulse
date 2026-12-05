// M1-07 read-only acceptance: simulations and history lookups only.
// No account funding, secrets, signatures or transaction submission.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import {
  Account,
  Address,
  Asset,
  Contract,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
} from "@stellar/stellar-sdk";

const base = process.env.PULSE_BASE_URL ?? "http://localhost:3000";
const source = StrKey.encodeEd25519PublicKey(new Uint8Array(32).fill(1));
const from = StrKey.encodeEd25519PublicKey(new Uint8Array(32).fill(2));
const results = [];
async function request(input, attempt = 0) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  const response = await fetch(`${base}/api/inspect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(45000),
  });
  const body = await response.json();
  if ((response.status === 502 || response.status === 429) && attempt < 3) {
    await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)));
    return request(input, attempt + 1);
  }
  return { status: response.status, body };
}
function envelope(passphrase, operation) {
  return new TransactionBuilder(new Account(source, "0"), {
    fee: "100",
    networkPassphrase: passphrase,
  })
    .addOperation(operation)
    .setTimeout(0)
    .build()
    .toXDR();
}
for (const [network, passphrase] of [
  ["testnet", Networks.TESTNET],
  ["mainnet", Networks.PUBLIC],
]) {
  const contract = new Contract(Asset.native().contractId(passphrase));
  let ledger = 0;
  for (const [name, authMode, operation] of [
    ["read-only-success", "enforce", () => contract.call("name")],
    [
      "missing-auth",
      "enforce",
      () =>
        contract.call(
          "transfer",
          new Address(from).toScVal(),
          new Address(source).toScVal(),
          nativeToScVal(1n, { type: "i128" }),
        ),
    ],
    [
      "record-auth",
      "record",
      () =>
        contract.call(
          "approve",
          new Address(from).toScVal(),
          new Address(source).toScVal(),
          nativeToScVal(1n, { type: "i128" }),
          nativeToScVal(ledger + 1000, { type: "u32" }),
        ),
    ],
  ]) {
    const value = envelope(passphrase, operation());
    const response = await request({
      network,
      action: "simulate",
      authMode,
      value,
    });
    results.push({
      network,
      name,
      input: { action: "simulate", authMode, value },
      ...response,
    });
    console.log(
      JSON.stringify({
        network,
        name,
        status: response.status,
        outcome: response.body.result?.outcome,
        ledger: response.body.result?.observedLedger,
        category: response.body.result?.diagnostic.category,
        code: response.body.code,
      }),
    );
    assert.equal(response.status, 200);
    assert.equal(response.body.result.network, network);
    ledger = response.body.result.observedLedger;
    if (name === "read-only-success")
      assert.equal(response.body.result.outcome, "success");
    if (name === "missing-auth")
      assert.equal(response.body.result.diagnostic.category, "auth");
    if (name === "record-auth") {
      assert.equal(response.body.result.outcome, "success");
      assert.ok(response.body.result.authorizations.entries.length);
      assert.ok(
        response.body.result.authorizations.entries.every(
          (entry) => entry.status !== "signed",
        ),
      );
    }
    assert.equal(response.body.result.origin, "simulation");
  }
  const history = await request({
    network,
    action: "history",
    value: "0".repeat(64),
  });
  assert.equal(history.status, 404);
  assert.equal(history.body.code, "transaction_unavailable");
  results.push({ network, name: "history-not-found", ...history });
}
const historyHash =
  "db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe";
const history = await request({
  network: "testnet",
  action: "history",
  value: historyHash,
});
assert.equal(history.status, 200);
assert.equal(history.body.result.origin, "history");
assert.equal(history.body.result.hash, historyHash);
results.push({ network: "testnet", name: "retained-history", ...history });
for (const [name, requestBody, code] of [
  [
    "invalid-xdr",
    { network: "testnet", action: "simulate", value: "broken" },
    "invalid_xdr",
  ],
  [
    "invalid-hash",
    { network: "mainnet", action: "history", value: "broken" },
    "invalid_hash",
  ],
  [
    "invalid-mode",
    {
      network: "testnet",
      action: "simulate",
      value: "broken",
      authMode: "invalid",
    },
    "invalid_request",
  ],
]) {
  const response = await request(requestBody);
  assert.equal(response.status, 400);
  assert.equal(response.body.code, code);
  results.push({ name, ...response });
}
await mkdir("docs/evidence", { recursive: true });
await writeFile(
  "docs/evidence/m1-07-debug-live.json",
  `${JSON.stringify({ capturedAt: new Date().toISOString(), sdk: "17.5.0", mode: "read-only; no submissions", results }, null, 2)}\n`,
);
console.log(
  JSON.stringify({
    evidence: "docs/evidence/m1-07-debug-live.json",
    checks: results.length,
    passed: true,
  }),
);
