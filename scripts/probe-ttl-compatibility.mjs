// Read-only G2 probe. No keypair, signing, account funding or submission.
// TTL simulation: https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction
import { readFile, mkdir, writeFile } from "node:fs/promises";
import {
  Account,
  Asset,
  Contract,
  Networks,
  Operation,
  SorobanDataBuilder,
  StrKey,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";

const source = StrKey.encodeEd25519PublicKey(new Uint8Array(32).fill(1));
const configurations = [
  [
    "testnet",
    Networks.TESTNET,
    process.env.STELLAR_TESTNET_RPC_URL ??
      "https://soroban-testnet.stellar.org",
  ],
  [
    "mainnet",
    Networks.PUBLIC,
    process.env.STELLAR_MAINNET_RPC_URL ??
      "https://stellar.api.onfinality.io/public",
  ],
];

async function request(endpoint, method, params = {}) {
  // Public providers can rate-limit parallel development probes.
  await new Promise((resolve) => setTimeout(resolve, 600));
  return requestAttempt(endpoint, method, params, 0);
}

async function requestAttempt(endpoint, method, params, attempt) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(25_000),
  });
  if (response.status === 429 && attempt < 3) {
    await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    return requestAttempt(endpoint, method, params, attempt + 1);
  }
  if (!response.ok) throw new Error(`RPC HTTP ${response.status}`);
  return response.json();
}

async function readEntries(endpoint, keys) {
  const response = await request(endpoint, "getLedgerEntries", {
    keys: keys.map((key) => key.toXDR("base64")),
  });
  if (response.error) throw new Error(JSON.stringify(response.error));
  return response.result;
}

async function footprint(endpoint, contractId) {
  const instanceKey = new Contract(contractId).getFootprint();
  const result = await readEntries(endpoint, [instanceKey]);
  if (!result.entries.length) return null;
  const instance = result.entries[0];
  const data = xdr.LedgerEntryData.fromXDR(instance.xdr, "base64");
  const executable = data.value.val.value.executable;
  const keys = [instanceKey];
  if (executable.type === "contractExecutableWasm") {
    keys.push(
      xdr.LedgerKey.contractCode(
        new xdr.LedgerKeyContractCode({ hash: executable.wasmHash }),
      ),
    );
  }
  const entries = await readEntries(endpoint, keys);
  return {
    contractId,
    keys,
    observedLedger: entries.latestLedger,
    entries: entries.entries,
  };
}

async function probe(network, passphrase, endpoint) {
  const health = await request(endpoint, "getHealth");
  if (health.error) throw new Error(JSON.stringify(health.error));
  const latest = health.result.latestLedger;
  const events = await request(endpoint, "getEvents", {
    startLedger: Math.max(health.result.oldestLedger, latest - 100),
    filters: [{ type: "contract" }],
    pagination: { limit: 100 },
  });
  const candidates = [
    ...new Set(
      (events.result?.events ?? [])
        .map((event) => event.contractId)
        .filter(Boolean),
    ),
  ];
  let selected;
  for (const contractId of candidates.slice(0, 12)) {
    const candidate = await footprint(endpoint, contractId);
    if (candidate?.keys.length === 2 && candidate.entries.length === 2) {
      selected = candidate;
      break;
    }
  }
  selected ??= await footprint(endpoint, Asset.native().contractId(passphrase));
  if (!selected) throw new Error("No live contract fixture was returned.");
  const configKey = xdr.LedgerKey.configSetting(
    new xdr.LedgerKeyConfigSetting({
      configSettingId: xdr.ConfigSettingId.configSettingStateArchival,
    }),
  );
  const config = await readEntries(endpoint, [configKey]);
  const maxEntryTtl = xdr.LedgerEntryData.fromXDR(
    config.entries[0].xdr,
    "base64",
  ).value.value.maxEntryTtl;
  const extendTo = maxEntryTtl - 1;
  const tx = new TransactionBuilder(new Account(source, "0"), {
    fee: "100",
    networkPassphrase: passphrase,
    sorobanData: new SorobanDataBuilder().setReadOnly(selected.keys).build(),
  })
    .addOperation(Operation.extendFootprintTtl({ extendTo }))
    .setTimeout(180)
    .build();
  const params = { transaction: tx.toXDR() };
  const response = await request(endpoint, "simulateTransaction", params);
  const result = response.result;
  return {
    network,
    contractId: selected.contractId,
    ledger: selected.observedLedger,
    entries: selected.entries.map((entry) => ({
      key: entry.key,
      liveUntilLedgerSeq: entry.liveUntilLedgerSeq,
    })),
    maxEntryTtl,
    extendTo,
    unsigned: tx.signatures.length === 0,
    operation: tx.operations[0].type,
    authModeIncluded: false,
    request: { method: "simulateTransaction", params },
    response,
    simulationSucceeded:
      !response.error && !result?.error && !!result?.transactionData,
    submitted: false,
  };
}

const packageInfo = JSON.parse(
  await readFile(
    new URL(
      "../apps/web/node_modules/@cavos/kit/package.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const evidence = {
  checkedAt: new Date().toISOString(),
  stellarSdk: JSON.parse(
    await readFile(
      new URL(
        "../node_modules/@stellar/stellar-sdk/package.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ).version,
  cavosKit: packageInfo.version,
  cavosAppIdInProcess: Boolean(process.env.NEXT_PUBLIC_CAVOS_APP_ID),
  scope:
    "Unsigned simulation only; no login, signing, sponsorship or submission.",
  networks: [],
};
for (const [network, passphrase, endpoint] of configurations) {
  try {
    const result = await probe(network, passphrase, endpoint);
    evidence.networks.push(result);
    console.log(
      JSON.stringify({
        network,
        ledger: result.response.result?.latestLedger,
        simulationSucceeded: result.simulationSucceeded,
        minResourceFee: result.response.result?.minResourceFee,
        contractId: result.contractId,
        keyCount: result.entries.length,
        submitted: false,
      }),
    );
  } catch (error) {
    evidence.networks.push({
      network,
      error: error instanceof Error ? error.message : String(error),
      submitted: false,
    });
    console.log(
      JSON.stringify({ network, probeFailed: true, submitted: false }),
    );
  }
}
const output = new URL(
  "../docs/evidence/g2-ttl-simulation.json",
  import.meta.url,
);
await mkdir(new URL("../docs/evidence/", import.meta.url), { recursive: true });
await writeFile(output, JSON.stringify(evidence, null, 2) + "\n");
if (!evidence.networks.every((item) => item.simulationSucceeded))
  process.exitCode = 1;
