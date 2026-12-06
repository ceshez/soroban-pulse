// Read-only verification of the user-submitted Testnet diagnostic.
import { readFile, writeFile } from "node:fs/promises";
import {
  Networks,
  TransactionBuilder,
  FeeBumpTransaction,
} from "@stellar/stellar-sdk";
const preparation = JSON.parse(
  await readFile(
    new URL("../docs/evidence/g2-varial-preparation.json", import.meta.url),
    "utf8",
  ),
);
const hash = "ef9bc95327f9bb88a278807c499680784b8b0ee74d9ee97a55e8c31a08691777";
async function json(url, options) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
async function rpc(method, params) {
  const body = await json("https://soroban-testnet.stellar.org", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (body.error) throw new Error(JSON.stringify(body.error));
  return body.result;
}
const [transaction, ttl, horizon, source, sponsor] = await Promise.all([
  rpc("getTransaction", { hash }),
  rpc("getLedgerEntries", { keys: [preparation.footprintKey] }),
  json(`https://horizon-testnet.stellar.org/transactions/${hash}`),
  json(`https://horizon-testnet.stellar.org/accounts/${preparation.source}`),
  json(`https://horizon-testnet.stellar.org/accounts/${preparation.feePayer}`),
]);
const envelope = TransactionBuilder.fromXDR(
  transaction.envelopeXdr,
  Networks.TESTNET,
);
if (!(envelope instanceof FeeBumpTransaction))
  throw new Error("Expected fee bump");
const observed = {
  network: "testnet",
  checkedAt: new Date().toISOString(),
  hash,
  status: transaction.status,
  ledger: transaction.ledger,
  successful: horizon.successful,
  feeAccount: horizon.fee_account,
  feeChargedStroops: horizon.fee_charged,
  maximumFeeStroops: envelope.fee,
  innerHash: Buffer.from(envelope.innerTransaction.hash()).toString("hex"),
  innerSource: envelope.innerTransaction.source,
  operation: envelope.innerTransaction.operations[0],
  liveUntilBefore: preparation.liveUntilBefore,
  liveUntilAfter: ttl.entries?.[0]?.liveUntilLedgerSeq,
  readLedger: ttl.latestLedger,
  cavosBalanceAfter: source.balances.find((b) => b.asset_type === "native")
    ?.balance,
  sponsorBalanceAfter: sponsor.balances.find((b) => b.asset_type === "native")
    ?.balance,
};
if (
  observed.status !== "SUCCESS" ||
  !observed.successful ||
  observed.feeAccount !== preparation.feePayer ||
  observed.innerHash !== preparation.transactionHash ||
  observed.innerSource !== preparation.source ||
  observed.liveUntilAfter < observed.ledger + preparation.extendTo - 1 ||
  observed.liveUntilAfter <= observed.liveUntilBefore
)
  throw new Error(JSON.stringify(observed));
await writeFile(
  new URL("../docs/evidence/g2-varial-confirmation.json", import.meta.url),
  JSON.stringify({ observed, transaction, ttl, horizon }, null, 2) + "\n",
);
console.log(JSON.stringify(observed, null, 2));
