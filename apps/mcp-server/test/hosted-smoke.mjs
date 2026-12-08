import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = process.argv[2];
if (!endpoint) {
  console.error(
    "Usage: node apps/mcp-server/test/hosted-smoke.mjs <https://host/api/mcp>",
  );
  process.exit(2);
}

const health = await fetch(
  new URL("health", endpoint.endsWith("/") ? endpoint : `${endpoint}/`),
);
assert.equal(health.status, 200);
assert.equal((await health.json()).status, "ok");

const client = new Client({ name: "pulse-hosted-smoke", version: "0.1.0" });
try {
  await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)));
  const { tools } = await client.listTools();
  assert.deepEqual(
    tools.map((tool) => tool.name),
    ["check_contract_ttl", "debug_soroban_xdr"],
  );
  const ttl = await client.callTool({
    name: "check_contract_ttl",
    arguments: {
      network: "testnet",
      contractId: "CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA",
    },
  });
  assert.equal(ttl.isError, undefined);
  assert.equal(ttl.structuredContent.network, "testnet");
  assert.equal(ttl.structuredContent.entries.length, 2);
  const mainnet = await client.callTool({
    name: "check_contract_ttl",
    arguments: {
      network: "mainnet",
      contractId: "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA",
    },
  });
  assert.equal(mainnet.isError, undefined);
  assert.equal(mainnet.structuredContent.network, "mainnet");
  const debug = await client.callTool({
    name: "debug_soroban_xdr",
    arguments: {
      network: "testnet",
      kind: "hash",
      value: "db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe",
    },
  });
  assert.equal(debug.isError, undefined);
  for (const result of [ttl, mainnet, debug]) {
    assert.deepEqual(
      JSON.parse(result.content[1].text),
      result.structuredContent,
      "Text-only clients must receive the complete structured report",
    );
  }
  console.log(
    `MCP OK: ${endpoint}; tools: ${tools.map((tool) => tool.name).join(", ")}`,
  );
  console.log(`TTL OK: testnet ledger ${ttl.structuredContent.observedLedger}`);
  console.log(
    `TTL OK: mainnet ledger ${mainnet.structuredContent.observedLedger}`,
  );
  console.log("Debugger OK: recorded Testnet hash");
} finally {
  await client.close();
}
