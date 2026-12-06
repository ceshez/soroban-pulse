// G2 compatibility probe only. Reads public data and simulates; never signs or submits.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import {
  Account,
  Contract,
  Networks,
  Operation,
  SorobanDataBuilder,
  TransactionBuilder,
  rpc,
} from "@stellar/stellar-sdk";

const source = "GDUEBMWTEKPSDO4QQMEQYH47JO6N332GWVJ6FSBJLNFLKIWBVKESLQUM";
const contractId = "CDVE7W5TOD323CMWTUR6RLUHONQDTZAECUDPPM6SZ2TCFKOPPRQR5ZMZ";
const endpoint = "https://soroban-testnet.stellar.org";
const externalSponsor = process.argv.includes("--varial");
const payer = "GCEEJRQKKLIR2H6367QOA2CICMMET4VCLVI54UD2D5DB2UAX4XWLTGML";
async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
async function request(method, params = {}) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error(`RPC HTTP ${response.status}`);
  const body = await response.json();
  if (body.error) throw new Error(JSON.stringify(body.error));
  return body.result;
}
const previous = await readFile(
  new URL("../apps/web/public/g2-testnet-preparation.json", import.meta.url),
  "utf8",
)
  .then((text) => JSON.parse(text))
  .catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
if (previous?.sponsorshipBlocked && !externalSponsor)
  throw new Error(
    "G2 is blocked by Cavos sponsorship eligibility. Confirm provider support and explicitly clear the recorded block before preparing another attempt.",
  );
const account = await getJson(
  `https://horizon-testnet.stellar.org/accounts/${source}`,
);
const sponsorAccount = externalSponsor
  ? await getJson(`https://horizon-testnet.stellar.org/accounts/${payer}`)
  : null;
if (
  sponsorAccount &&
  (sponsorAccount.signers.length !== 1 ||
    sponsorAccount.signers[0].key !== payer ||
    sponsorAccount.signers[0].weight <
      Math.max(1, sponsorAccount.thresholds.low_threshold))
)
  throw new Error("Sponsor signer configuration needs review.");
const key = new Contract(contractId).getFootprint();
const before = await request("getLedgerEntries", {
  keys: [key.toXDR("base64")],
});
if (before.entries?.length !== 1)
  throw new Error("The live G2 instance is unavailable.");
// Explicit ledger distance, not a production 30/90-day quote. Extends only this fixture.
const extendTo = 518400;
if (before.entries[0].liveUntilLedgerSeq >= before.latestLedger + extendTo)
  throw new Error(
    "Fixture is already at target; choose a reviewed probe before signing.",
  );
const unsigned = new TransactionBuilder(new Account(source, account.sequence), {
  fee: "100",
  networkPassphrase: Networks.TESTNET,
  sorobanData: new SorobanDataBuilder().setReadOnly([key]).build(),
})
  .addOperation(Operation.extendFootprintTtl({ extendTo }))
  .setTimeout(1800)
  .build();
const simulation = await request("simulateTransaction", {
  transaction: unsigned.toXDR(),
});
if (simulation.error || !simulation.transactionData)
  throw new Error(simulation.error ?? "Missing simulation data");
const prepared = rpc.assembleTransaction(unsigned, simulation).build();
if (BigInt(prepared.fee) > 10000000n)
  throw new Error("Probe exceeds the 1 test XLM fee ceiling.");
const evidence = {
  ...(externalSponsor
    ? {
        paymentMode: "varial",
        feePayer: payer,
        sponsorBalance: sponsorAccount.balances.find(
          (b) => b.asset_type === "native",
        )?.balance,
      }
    : {}),
  network: "testnet",
  source,
  contractId,
  extendTo,
  observedLedger: before.latestLedger,
  liveUntilBefore: before.entries[0].liveUntilLedgerSeq,
  footprintKey: key.toXDR("base64"),
  simulationLedger: simulation.latestLedger,
  resourceFeeStroops: simulation.minResourceFee,
  feeStroops: prepared.fee,
  unsignedXdr: prepared.toXDR(),
  transactionHash: Buffer.from(prepared.hash()).toString("hex"),
  expiresAt: Number(prepared.timeBounds.maxTime),
  account: {
    balance: account.balances.find((b) => b.asset_type === "native")?.balance,
    numSponsored: account.num_sponsored,
    lastModifiedLedger: account.last_modified_ledger,
    signers: account.signers
      .filter((s) => s.type === "ed25519_public_key")
      .map((s) => ({ key: s.key, weight: s.weight })),
    threshold: account.thresholds.med_threshold,
  },
  authModeIncluded: false,
  submitted: false,
};
for (const path of externalSponsor
  ? [
      "../docs/evidence/g2-varial-preparation.json",
      "../apps/web/public/g2-varial-preparation.json",
    ]
  : [
      "../docs/evidence/g2-testnet-preparation.json",
      "../apps/web/public/g2-testnet-preparation.json",
    ]) {
  const url = new URL(path, import.meta.url);
  await mkdir(new URL(".", url), { recursive: true });
  await writeFile(url, JSON.stringify(evidence, null, 2) + "\n");
}
console.log(
  JSON.stringify({
    network: evidence.network,
    balance: evidence.account.balance,
    numSponsored: evidence.account.numSponsored,
    simulationLedger: evidence.simulationLedger,
    feeStroops: evidence.feeStroops,
    expiresAt: evidence.expiresAt,
    submitted: false,
  }),
);
