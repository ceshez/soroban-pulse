// Read-only failure catalogue: unsigned simulations only.
// No account funding, secrets, signatures or transaction submission.
// Usage: PULSE_BASE_URL=https://soroban-pulse.vercel.app node scripts/probe-debug-failures.mjs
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
// Public faucet-funded account from docs/evidence/testnet-ttl-example.json; read-only use.
const fundedTestnet =
  "GDBV24BJTJHFWR2WWGSASID3BOV5P3LD6XFZJI2HE2PN5ILGG5YCEZAF";
const missingContract =StrKey.encodeContract(new Uint8Array(32).fill(9));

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

async function simulate(network, authMode, value) {
  const response = await fetch(`${base}/api/inspect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ network, action: "simulate", authMode, value }),
    signal: AbortSignal.timeout(45000),
  });
  return { status: response.status, body: await response.json() };
}

const results = [];
for (const [network, passphrase] of [["testnet", Networks.TESTNET]]) {
  const sac = new Contract(Asset.native().contractId(passphrase));
  const cases = [
    [
      "insufficient-balance",
      "record",
      sac.call(
        "transfer",
        new Address(fundedTestnet).toScVal(),
        new Address(source).toScVal(),
        nativeToScVal(10_000_000_000_000n, { type: "i128" }),
      ),
    ],
    [
      "account-missing",
      "record",
      sac.call(
        "transfer",
        new Address(from).toScVal(),
        new Address(source).toScVal(),
        nativeToScVal(1_000_000_000_000n, { type: "i128" }),
      ),
    ],
    [
      "contract-not-found",
      "enforce",
      new Contract(missingContract).call(
        "balance",
        new Address(from).toScVal(),
      ),
    ],
    [
      "wrong-argument-type",
      "record",
      sac.call(
        "transfer",
        new Address(from).toScVal(),
        new Address(source).toScVal(),
        nativeToScVal(5, { type: "u32" }),
      ),
    ],
    ["unknown-function", "enforce", sac.call("transfr")],
  ];
  for (const [name, authMode, operation] of cases) {
    const value = envelope(passphrase, operation);
    const { status, body } = await simulate(network, authMode, value);
    const r = body.result;
    results.push({ network, name, input: { authMode, value }, status, body });
    console.log(
      JSON.stringify({
        name,
        status,
        outcome: r?.outcome,
        category: r?.diagnostic?.category,
        rawCode: r?.diagnostic?.rawCode,
        explanation: r?.diagnostic?.explanation,
        action: r?.diagnostic?.action,
        failedCalls: r?.calls?.nodes
          ?.filter((n) => n.successful === false)
          .map((n) => `${n.function}@${n.contract.slice(0, 6)}`),
        code: body.code,
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 700));
  }
}
await mkdir("docs/evidence", { recursive: true });
await writeFile(
  "docs/evidence/debug-failure-catalogue.json",
  `${JSON.stringify({ capturedAt: new Date().toISOString(), base, mode: "read-only simulations; no submissions", results }, null, 2)}\n`,
);
