// Explicitly creates one disposable Testnet-only example with faucet XLM.
// Never loads or persists a secret key; never accepts a network/RPC override.
import { mkdir, writeFile } from "node:fs/promises";
import {
  Asset,
  Contract,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  rpc,
  xdr,
} from "@stellar/stellar-sdk";
import {
  checkContractTtl,
  createPulseContext,
} from "../packages/core/dist/index.js";

if (!process.argv.includes("--create")) {
  throw new Error(
    "Pass --create to fund a disposable Testnet account and create an example.",
  );
}
const server = new rpc.Server("https://soroban-testnet.stellar.org");
const info = await server.getNetwork();
if (info.passphrase !== Networks.TESTNET)
  throw new Error("Expected Stellar Testnet.");
const configKey = xdr.LedgerKey.configSetting(
  new xdr.LedgerKeyConfigSetting({
    configSettingId: xdr.ConfigSettingId.configSettingStateArchival,
  }),
);
const config = await server.getLedgerEntries(configKey);
const settings = config.entries[0].val.value.value;
console.log(
  JSON.stringify({
    network: "testnet",
    minPersistentTtl: settings.minPersistentTtl,
    maxEntryTtl: settings.maxEntryTtl,
  }),
);
const account = Keypair.random();
const funded = await fetch(
  "https://friendbot.stellar.org?addr=" + account.publicKey(),
  { signal: AbortSignal.timeout(30_000) },
);
if (!funded.ok) throw new Error(`Testnet faucet failed: HTTP ${funded.status}`);
const asset = new Asset("PULSEDEMO", account.publicKey());
const contractId = asset.contractId(Networks.TESTNET);
const tx = new TransactionBuilder(
  await server.getAccount(account.publicKey()),
  {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  },
)
  .addOperation(Operation.createStellarAssetContract({ asset }))
  .setTimeout(180)
  .build();
const simulation = await server.simulateTransaction(tx);
if (!rpc.Api.isSimulationSuccess(simulation))
  throw new Error("Example creation did not simulate successfully.");
const prepared = rpc.assembleTransaction(tx, simulation).build();
prepared.sign(account);
const sent = await server.sendTransaction(prepared);
if (sent.status === "ERROR") throw new Error("Example creation was rejected.");
let receipt;
for (let attempt = 0; attempt < 20; attempt++) {
  const result = await server.getTransaction(sent.hash);
  if (result.status !== "NOT_FOUND") {
    receipt = result;
    break;
  }
  await new Promise((resolve) => setTimeout(resolve, 2000));
}
if (receipt?.status !== "SUCCESS")
  throw new Error(`Example transaction not confirmed: ${sent.hash}`);
const ttl = await checkContractTtl(
  createPulseContext("testnet", server),
  contractId,
);
const evidence = {
  checkedAt: new Date().toISOString(),
  network: "testnet",
  purpose:
    "Disposable live TTL example; faucet-funded account, no user assets or keys.",
  sourceAccount: account.publicKey(),
  assetCode: asset.getCode(),
  contractId,
  transactionHash: sent.hash,
  confirmedLedger: receipt.ledger,
  minPersistentTtl: settings.minPersistentTtl,
  ttl,
};
await mkdir(new URL("../docs/evidence/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../docs/evidence/testnet-ttl-example.json", import.meta.url),
  JSON.stringify(evidence, null, 2) + "\n",
);
console.log(JSON.stringify(evidence));
