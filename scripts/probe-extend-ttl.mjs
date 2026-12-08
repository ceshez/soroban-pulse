// Prepares (never signs or submits) a Testnet TTL extension to check the core path.
import { Networks, rpc, TransactionBuilder } from "@stellar/stellar-sdk";
import { buildExtendTtlTx } from "../packages/core/dist/index.js";

const [contractId, sourceAccount, days = "30", network = "testnet"] =
  process.argv.slice(2);
const server = new rpc.Server(
  network === "testnet"
    ? "https://soroban-testnet.stellar.org"
    : process.env.STELLAR_MAINNET_RPC_URL,
);
const passphrase = network === "testnet" ? Networks.TESTNET : Networks.PUBLIC;
const result = await buildExtendTtlTx(
  { network, networkPassphrase: passphrase, rpc: server },
  { contractId, sourceAccount, durationDays: Number(days) },
);
const { unsignedXdr, ...summary } = result;
console.log(JSON.stringify(summary, null, 2));
if (unsignedXdr) {
  const tx = TransactionBuilder.fromXDR(unsignedXdr, passphrase);
  console.log(
    "operation:",
    tx.operations[0].type,
    "extendTo:",
    tx.operations[0].extendTo,
  );
}
