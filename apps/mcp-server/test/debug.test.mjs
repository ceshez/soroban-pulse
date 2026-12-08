import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { simulateEnvelope, getTransactionByHash } from "@pulse/core";
import { debugReportSchema } from "../dist/debug-schema.js";
import { debugEnvelope, fixtureDebugRpc, hash } from "./fixture-debug.mjs";
import { sensitiveSentinel } from "./fixture-rpc.mjs";

const fixturePath = fileURLToPath(
  new URL("fixture-debug-server.mjs", import.meta.url),
);
async function connect(t, scenario = "full") {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fixturePath, scenario],
    stderr: "pipe",
  });
  let stderr = "";
  transport.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });
  const client = new Client({
    name: "pulse-debug-acceptance",
    version: "0.1.0",
  });
  const errors = [];
  client.onerror = (error) => errors.push(error.message);
  t.after(async () => {
    await client.close();
    assert.deepEqual(errors, []);
    assert.ok(!stderr.includes(sensitiveSentinel));
  });
  await client.connect(transport);
  assert.equal(client.getServerVersion().name, "soroban-pulse");
  const { tools } = await client.listTools();
  assert.deepEqual(
    tools.map((tool) => tool.name),
    ["check_contract_ttl", "debug_soroban_xdr"],
  );
  const tool = tools.find((tool) => tool.name === "debug_soroban_xdr");
  assert.deepEqual(tool.inputSchema.required.sort(), [
    "kind",
    "network",
    "value",
  ]);
  assert.ok(
    tool.inputSchema.properties.authMode.description.includes(
      "without validating",
    ),
  );
  assert.ok(tool.outputSchema.properties.restoration);
  assert.equal(tool.annotations.readOnlyHint, true);
  return client;
}

for (const network of ["testnet", "mainnet"]) {
  for (const scenario of [
    "full",
    "signed",
    "auth",
    "budget",
    "storage",
    "partial",
    "restore",
    "history_success",
    "history_failed",
  ]) {
    test(`${network}/${scenario}: debugger stdio preserves complete core report`, async (t) => {
      const client = await connect(t, scenario);
      const history = scenario.startsWith("history");
      const value = history ? hash : debugEnvelope(network, scenario);
      const result = await client.callTool({
        name: "debug_soroban_xdr",
        arguments: { network, kind: history ? "hash" : "xdr", value },
      });
      assert.ok(!result.isError, JSON.stringify(result.content));
      const provider = fixtureDebugRpc(scenario, network);
      const core = history
        ? await getTransactionByHash(network, provider, value)
        : await simulateEnvelope(network, provider, value);
      assert.deepEqual(
        result.structuredContent,
        await Response.json(core).json(),
      );
      debugReportSchema.parse(result.structuredContent);
      assert.deepEqual(
        JSON.parse(result.content[1].text),
        result.structuredContent,
      );
      const report = result.structuredContent;
      assert.equal(report.network, network);
      assert.match(
        result.content[0].text,
        new RegExp(`${network}, ledger ${report.observedLedger}`),
      );
      assert.ok(result.content[0].text.includes(report.diagnostic.action));
      if (scenario === "full") {
        assert.equal(report.calls.mode, "tree");
        assert.equal(report.calls.nodes[1].parentId, report.calls.nodes[0].id);
        assert.deepEqual(report.calls.nodes[1].arguments, [
          {
            entries: [
              [{ encoding: "base64", value: "AQI=" }, "9007199254740993"],
            ],
          },
        ]);
        assert.equal(report.resources.fees.total.value, "9007199254740993100");
        assert.equal(report.resources.cpu.meaning, "budget");
        assert.equal(report.resources.cpuConsumed.value, null);
        assert.equal(report.footprint.count, 2);
      }
      if (scenario === "signed") {
        assert.deepEqual(
          report.authorizations.entries.map((entry) => entry.status),
          ["signed", "signed"],
        );
        assert.ok(
          report.authorizations.entries.every(
            (entry) => entry.validationEvidence.nonceEntryXdr,
          ),
        );
        assert.equal(
          report.authorizations.entries[0].invocation.children[0].function,
          "nested",
        );
      }
      if (["auth", "budget", "storage"].includes(scenario)) {
        assert.equal(report.outcome, "failed");
        assert.equal(report.diagnostic.category, scenario);
        assert.ok(report.diagnostic.rawCode);
      }
      if (scenario === "auth")
        assert.equal(
          report.authorizations.entries[0].status,
          "missing_signature",
        );
      if (scenario === "partial") {
        assert.equal(report.calls.mode, "sequence");
        assert.equal(report.calls.nodes[0].parentId, null);
        assert.equal(report.footprint.count, null);
      }
      if (scenario === "restore") {
        assert.equal(report.outcome, "success");
        assert.equal(report.error, null);
        assert.equal(report.restoration.required, true);
        assert.equal(report.diagnostic.storageCause, "archived");
      }
      if (history) {
        assert.equal(report.origin, "history");
        assert.equal(report.authMode, null);
        assert.equal(report.hash, hash);
        assert.ok(report.resultXdr);
        assert.ok(report.envelopeXdr);
        assert.match(result.content[0].text, /no resimulation/);
      } else {
        assert.equal(report.origin, "simulation");
        assert.equal(report.authMode, "enforce");
      }
    });
  }

  test(`${network}: record modes discover G/C requirements without validating signatures`, async (t) => {
    const client = await connect(t);
    for (const authMode of ["record", "record_allow_nonroot"]) {
      const value = debugEnvelope(network);
      const result = await client.callTool({
        name: "debug_soroban_xdr",
        arguments: { network, kind: "xdr", value, authMode },
      });
      assert.ok(!result.isError, JSON.stringify(result.content));
      const core = await simulateEnvelope(
        network,
        fixtureDebugRpc("full", network),
        value,
        { authMode },
      );
      assert.deepEqual(
        result.structuredContent,
        await Response.json(core).json(),
      );
      assert.equal(result.structuredContent.authMode, authMode);
      assert.deepEqual(
        result.structuredContent.authorizations.entries.map(
          (entry) => entry.status,
        ),
        ["missing_signature", "unavailable"],
      );
      assert.match(
        result.content[0].text,
        /recorded authorization does not validate signatures/,
      );
    }
  });
}

test("debug schema validation rejects unknown kind/network/mode and authMode on history", async (t) => {
  const client = await connect(t);
  for (const args of [
    { network: "testnet", kind: "decode", value: "bad" },
    { network: "localnet", kind: "xdr", value: "bad" },
    { network: "testnet", kind: "xdr", value: "bad", authMode: "other" },
    { network: "testnet", kind: "hash", value: hash, authMode: "enforce" },
    { network: "testnet", kind: "hash", value: hash, authMode: "record" },
    { network: "testnet", kind: "xdr", value: "bad", extra: true },
    { network: "testnet", kind: "xdr", value: "a".repeat(1_000_001) },
  ]) {
    const result = await client.callTool({
      name: "debug_soroban_xdr",
      arguments: args,
    });
    assert.equal(result.isError, true);
    assert.match(result.content[0].text, /Input validation error/);
    assert.equal(result.structuredContent, undefined);
  }
});

test("malformed XDR/hash, unsupported operation and incompatible record mode retain core input codes", async (t) => {
  const client = await connect(t);
  for (const [kind, value, authMode, code] of [
    ["xdr", "broken", undefined, "invalid_xdr"],
    ["hash", "broken", undefined, "invalid_hash"],
    [
      "xdr",
      debugEnvelope("testnet", "unsupported"),
      undefined,
      "operation_not_supported",
    ],
    ["xdr", debugEnvelope("testnet", "signed"), "record", "invalid_auth_mode"],
  ]) {
    const result = await client.callTool({
      name: "debug_soroban_xdr",
      arguments: {
        network: "testnet",
        kind,
        value,
        ...(authMode ? { authMode } : {}),
      },
    });
    assert.equal(result.isError, true);
    assert.equal(JSON.parse(result.content[0].text).code, code);
    assert.equal(result.structuredContent, undefined);
  }
});

test("history miss preserves ledger coverage; RPC errors remain distinct and sanitized", async (t) => {
  const missing = await connect(t, "history_missing");
  const result = await missing.callTool({
    name: "debug_soroban_xdr",
    arguments: { network: "mainnet", kind: "hash", value: hash },
  });
  assert.equal(result.isError, true);
  const error = JSON.parse(result.content[0].text);
  assert.equal(error.code, "transaction_unavailable");
  assert.deepEqual(error.details, {
    network: "mainnet",
    hash,
    latestLedger: 200,
    oldestLedger: 50,
  });
  const failed = await connect(t, "rpc_error");
  for (const kind of ["hash", "xdr"]) {
    const response = await failed.callTool({
      name: "debug_soroban_xdr",
      arguments: {
        network: "testnet",
        kind,
        value: kind === "hash" ? hash : debugEnvelope("testnet"),
      },
    });
    assert.equal(response.isError, true);
    assert.equal(JSON.parse(response.content[0].text).code, "rpc_unavailable");
    assert.ok(!JSON.stringify(response).includes(sensitiveSentinel));
  }
});
