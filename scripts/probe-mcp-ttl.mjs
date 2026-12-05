import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Asset, Networks } from "@stellar/stellar-sdk";

// Use explicit public endpoints; do not load any .env or inherit private RPC URLs.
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
const client = new Client({ name: "pulse-live-acceptance", version: "0.1.0" });
const protocolErrors = [];
client.onerror = (error) => protocolErrors.push(error.message);
const evidence = {
  timestamp: new Date().toISOString(),
  endpoints,
  results: [],
};
try {
  await client.connect(transport);
  evidence.server = client.getServerVersion();
  const listing = await client.listTools();
  evidence.tools = listing.tools;
  assert.deepEqual(
    listing.tools.map((tool) => tool.name),
    ["check_contract_ttl", "debug_soroban_xdr"],
  );
  for (const [network, contractId] of [
    ["testnet", "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"],
    ["testnet", "CDVE7W5TOD323CMWTUR6RLUHONQDTZAECUDPPM6SZ2TCFKOPPRQR5ZMZ"],
    ["mainnet", Asset.native().contractId(Networks.PUBLIC)],
  ]) {
    const input = { network, contractId };
    const result = await client.callTool(
      { name: "check_contract_ttl", arguments: input },
      undefined,
      { timeout: 45000 },
    );
    assert.ok(!result.isError, JSON.stringify(result.content));
    assert.equal(result.structuredContent.network, network);
    assert.equal(result.structuredContent.source, "ledger");
    assert.equal(result.structuredContent.entries.length, 2);
    evidence.results.push({ input, result });
    console.log(
      `${network}: observed ledger ${result.structuredContent.observedLedger}; ${result.structuredContent.entries.map((entry) => `${entry.kind}=${entry.status}`).join(", ")}`,
    );
  }
} finally {
  await client.close();
}
assert.deepEqual(protocolErrors, []);
evidence.stderr = stderr;
evidence.protocolErrors = protocolErrors;
await writeFile(
  new URL("../docs/evidence/m1-09-mcp-live.json", import.meta.url),
  `${JSON.stringify(evidence, null, 2)}\n`,
);
console.log("Recorded docs/evidence/m1-09-mcp-live.json");
