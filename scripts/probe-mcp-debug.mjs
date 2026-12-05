import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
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

const endpoints = {
  STELLAR_TESTNET_RPC_URL: "https://soroban-testnet.stellar.org",
  STELLAR_MAINNET_RPC_URL: "https://stellar.api.onfinality.io/public",
};
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [
    fileURLToPath(new URL("../apps/mcp-server/dist/index.js", import.meta.url)),
  ],
  env: endpoints,
  stderr: "pipe",
});
let stderr = "";
transport.stderr.on("data", (chunk) => {
  stderr += chunk.toString();
});
const client = new Client({
  name: "pulse-live-debug-acceptance",
  version: "0.1.0",
});
const protocolErrors = [];
client.onerror = (error) => protocolErrors.push(error.message);
const evidence = {
  timestamp: new Date().toISOString(),
  endpoints,
  results: [],
};
const source = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 1));
const from = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 2));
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
async function call(input, attempt = 0) {
  const result = await client.callTool(
    { name: "debug_soroban_xdr", arguments: input },
    undefined,
    { timeout: 45000 },
  );
  const error = result.isError ? JSON.parse(result.content[0].text) : null;
  if (error?.code === "rpc_unavailable" && attempt < 2) {
    await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)));
    return call(input, attempt + 1);
  }
  return result;
}
try {
  await client.connect(transport);
  evidence.server = client.getServerVersion();
  evidence.tools = (await client.listTools()).tools;
  assert.deepEqual(
    evidence.tools.map((tool) => tool.name),
    ["check_contract_ttl", "debug_soroban_xdr"],
  );
  for (const [network, passphrase] of [
    ["testnet", Networks.TESTNET],
    ["mainnet", Networks.PUBLIC],
  ]) {
    const contract = new Contract(Asset.native().contractId(passphrase));
    let ledger;
    for (const scenario of [
      "success",
      "auth",
      "record",
      "record_allow_nonroot",
    ]) {
      const operation =
        scenario === "success"
          ? contract.call("name")
          : scenario === "auth"
            ? contract.call(
                "transfer",
                new Address(from).toScVal(),
                new Address(source).toScVal(),
                nativeToScVal(1n, { type: "i128" }),
              )
            : contract.call(
                "approve",
                new Address(from).toScVal(),
                new Address(source).toScVal(),
                nativeToScVal(1n, { type: "i128" }),
                nativeToScVal(ledger + 1000, { type: "u32" }),
              );
      const input = {
        network,
        kind: "xdr",
        value: envelope(passphrase, operation),
        ...(scenario.startsWith("record") ? { authMode: scenario } : {}),
      };
      const result = await call(input);
      assert.ok(!result.isError, JSON.stringify(result.content));
      const report = result.structuredContent;
      assert.equal(report.network, network);
      assert.equal(report.origin, "simulation");
      assert.equal(report.authMode, input.authMode ?? "enforce");
      if (scenario === "success") assert.equal(report.outcome, "success");
      if (scenario === "auth") {
        assert.equal(report.outcome, "failed");
        assert.equal(report.diagnostic.category, "auth");
      }
      if (scenario.startsWith("record")) {
        assert.equal(report.outcome, "success");
        assert.ok(report.authorizations.entries.length);
        assert.ok(
          report.authorizations.entries.every(
            (entry) => entry.status !== "signed",
          ),
        );
      }
      evidence.results.push({ scenario, input, result });
      ledger = report.observedLedger;
      console.log(
        `${network}/${scenario}: ${report.origin} ${report.authMode}, ledger ${ledger}, ${report.outcome}/${report.diagnostic.category}`,
      );
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    const input = { network, kind: "hash", value: "0".repeat(64) };
    const result = await call(input);
    assert.equal(result.isError, true);
    assert.equal(
      JSON.parse(result.content[0].text).code,
      "transaction_unavailable",
    );
    evidence.results.push({ scenario: "history-not-found", input, result });
    console.log(`${network}/history-not-found: transaction_unavailable`);
  }
  const input = {
    network: "testnet",
    kind: "hash",
    value: "db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe",
  };
  const result = await call(input);
  assert.ok(!result.isError, JSON.stringify(result.content));
  assert.equal(result.structuredContent.origin, "history");
  assert.equal(result.structuredContent.authMode, null);
  evidence.results.push({ scenario: "retained-history", input, result });
  console.log(
    `testnet/retained-history: history, ledger ${result.structuredContent.observedLedger}`,
  );
} finally {
  await client.close();
}
assert.deepEqual(protocolErrors, []);
evidence.stderr = stderr;
evidence.protocolErrors = protocolErrors;
await writeFile(
  new URL("../docs/evidence/m1-10-mcp-live.json", import.meta.url),
  `${JSON.stringify(evidence, null, 2)}\n`,
);
console.log("Recorded docs/evidence/m1-10-mcp-live.json");
