import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { JSONRPCMessageSchema } from "@modelcontextprotocol/sdk/types.js";
import { checkContractTtl, createPulseContext } from "@pulse/core";
import { contractTtlResultSchema } from "../dist/server.js";
import { contractId, fixtureRpc, sensitiveSentinel } from "./fixture-rpc.mjs";

const fixturePath = fileURLToPath(
  new URL("fixture-server.mjs", import.meta.url),
);
const entryPath = fileURLToPath(new URL("../dist/index.js", import.meta.url));

async function connect(
  t,
  { scenario = "disparate", real = false, env = {} } = {},
) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: real ? [entryPath] : [fixturePath, scenario],
    env,
    stderr: "pipe",
  });
  let stderr = "";
  const protocolErrors = [];
  transport.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });
  const client = new Client({ name: "pulse-acceptance", version: "0.1.0" });
  client.onerror = (error) => protocolErrors.push(error);
  t.after(async () => {
    await client.close();
    assert.deepEqual(
      protocolErrors,
      [],
      "stdio must contain only valid protocol messages",
    );
    assert.ok(!stderr.includes(sensitiveSentinel));
  });
  await client.connect(transport);
  assert.deepEqual(client.getServerVersion(), {
    name: "soroban-pulse",
    version: "0.1.0",
  });
  const { tools } = await client.listTools();
  assert.deepEqual(
    tools.map((tool) => tool.name),
    ["check_contract_ttl", "debug_soroban_xdr"],
  );
  assert.deepEqual(tools[0].inputSchema.required.sort(), [
    "contractId",
    "network",
  ]);
  assert.ok(tools[0].outputSchema.properties.entries);
  assert.equal(tools[0].annotations.readOnlyHint, true);
  return { client, stderr: () => stderr };
}

for (const network of ["testnet", "mainnet"]) {
  for (const scenario of [
    "disparate",
    "at_risk",
    "missing",
    "sac",
    "no_cadence",
  ]) {
    test(`${network}/${scenario}: negotiated stdio TTL equals core and backend JSON`, async (t) => {
      const { client } = await connect(t, { scenario });
      const result = await client.callTool({
        name: "check_contract_ttl",
        arguments: { network, contractId },
      });
      assert.ok(!result.isError);
      const core = await checkContractTtl(
        createPulseContext(network, fixtureRpc(scenario)),
        contractId,
      );
      // The HTTP adapter returns Response.json(core); verify the same wire representation.
      const backendJson = await Response.json(core).json();
      assert.deepEqual(result.structuredContent, backendJson);
      assert.deepEqual(JSON.parse(result.content[1].text), backendJson);
      contractTtlResultSchema.parse(result.structuredContent);
      assert.match(
        result.content[0].text,
        /Contract TTL on (testnet|mainnet), source ledger/,
      );
      assert.match(result.content[0].text, /Instance: .*WASM:/);
      if (scenario === "disparate") {
        assert.equal(result.structuredContent.entries[0].risk, "Healthy");
        assert.equal(result.structuredContent.entries[1].risk, "Critical");
        assert.equal(result.structuredContent.entries[1].observedLedger, 1003);
      }
      if (scenario === "at_risk")
        assert.equal(result.structuredContent.entries[0].risk, "At risk");
      if (
        scenario === "missing" ||
        scenario === "sac" ||
        scenario === "no_cadence"
      ) {
        assert.match(result.content[0].text, /unavailable/i);
      }
    });
  }
}

test("input validation rejects bad network, StrKey, checksum and extra fields", async (t) => {
  const { client } = await connect(t);
  for (const args of [
    { network: "localnet", contractId },
    { network: "testnet", contractId: "bad" },
    {
      network: "testnet",
      contractId: `${contractId.slice(0, -1)}${contractId.endsWith("A") ? "B" : "A"}`,
    },
    { network: "testnet", contractId, extra: true },
    { contractId },
  ]) {
    const result = await client.callTool({
      name: "check_contract_ttl",
      arguments: args,
    });
    assert.equal(result.isError, true);
    assert.match(result.content[0].text, /Input validation error/);
    assert.equal(result.structuredContent, undefined);
  }
});

test("RPC error retains stable code with outputSchema and hides provider credentials", async (t) => {
  const { client, stderr } = await connect(t, { scenario: "rpc_error" });
  const result = await client.callTool({
    name: "check_contract_ttl",
    arguments: { network: "mainnet", contractId },
  });
  assert.equal(result.isError, true);
  assert.equal(result.structuredContent, undefined);
  const error = JSON.parse(result.content[0].text);
  assert.equal(error.code, "rpc_unavailable");
  assert.equal(error.network, "mainnet");
  assert.match(result.content[0].text, /Try again shortly/);
  assert.ok(!JSON.stringify(result).includes(sensitiveSentinel));
  assert.match(stderr(), /rpc_unavailable \(mainnet\)/);
});

test("production entry distinguishes missing RPC configuration from unavailable RPC", async (t) => {
  const { client } = await connect(t, {
    real: true,
    env: {
      STELLAR_MAINNET_RPC_URL: "",
      STELLAR_TESTNET_RPC_URL: "https://127.0.0.1:1",
    },
  });
  const missing = await client.callTool({
    name: "check_contract_ttl",
    arguments: { network: "mainnet", contractId },
  });
  assert.equal(missing.isError, true);
  assert.equal(JSON.parse(missing.content[0].text).code, "rpc_not_configured");
  const down = await client.callTool({
    name: "check_contract_ttl",
    arguments: { network: "testnet", contractId },
  });
  assert.equal(down.isError, true);
  assert.equal(JSON.parse(down.content[0].text).code, "rpc_unavailable");
});

test(
  "raw stdout contains JSON-RPC only; error diagnostics go to stderr",
  { timeout: 10000 },
  async (t) => {
    const child = spawn(process.execPath, [entryPath], {
      env: { ...process.env, STELLAR_MAINNET_RPC_URL: "" },
      stdio: "pipe",
    });
    t.after(() => child.kill());
    let stdout = "",
      stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    const send = (message) => child.stdin.write(`${JSON.stringify(message)}\n`);
    send({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "stdout-probe", version: "0.1.0" },
      },
    });
    while (!stdout.includes('"id":1')) await once(child.stdout, "data");
    send({ jsonrpc: "2.0", method: "notifications/initialized" });
    send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    send({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "check_contract_ttl",
        arguments: { network: "mainnet", contractId },
      },
    });
    while (!stdout.includes('"id":3')) await once(child.stdout, "data");
    const messages = stdout
      .trim()
      .split("\n")
      .map((line) => JSONRPCMessageSchema.parse(JSON.parse(line)));
    assert.deepEqual(messages.map((message) => message.id).sort(), [1, 2, 3]);
    assert.match(stderr, /rpc_not_configured \(mainnet\)/);
  },
);
