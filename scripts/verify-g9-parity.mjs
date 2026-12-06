// Run: node scripts/verify-g9-parity.mjs
// Calls actual web route handlers, core, and built MCP via stdio against
// identical SDK-level RPC fixtures. Does not contact a live RPC or any IDE.
import assert from "node:assert/strict";
import { writeFile, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { rpc } from "@stellar/stellar-sdk";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import {
  checkContractTtl,
  createPulseContext,
  simulateEnvelope,
  getTransactionByHash,
} from "@pulse/core";
import {
  fixtureRpc,
  contractId,
  sensitiveSentinel,
} from "../apps/mcp-server/test/fixture-rpc.mjs";
import {
  fixtureDebugRpc,
  debugEnvelope,
  hash,
} from "../apps/mcp-server/test/fixture-debug.mjs";

const methods = [
  "getLedgerEntries",
  "getLedgers",
  "simulateTransaction",
  "getTransaction",
];
// Compile the unchanged real route sources to ESM so SDK XDR objects share
// one class identity. Next normally bundles these sources itself.
const handlerPath = new URL(
  `./.g9-handlers-${process.pid}.mjs`,
  import.meta.url,
);
const built = await build({
  stdin: {
    contents:
      'export { GET as ttlGET } from "../apps/web/app/api/ttl/route.ts"; export { POST as inspectPOST } from "../apps/web/app/api/inspect/route.ts";',
    resolveDir: fileURLToPath(new URL(".", import.meta.url)),
  },
  bundle: true,
  packages: "external",
  platform: "node",
  format: "esm",
  write: false,
});
await writeFile(handlerPath, built.outputFiles[0].text);
const { ttlGET, inspectPOST } = await import(handlerPath.href);
const prototypes = [rpc.Server.prototype];
const originals = prototypes.map((prototype) =>
  Object.fromEntries(methods.map((name) => [name, prototype[name]])),
);
const originalMainnet = process.env.STELLAR_MAINNET_RPC_URL;
const originalTestnet = process.env.STELLAR_TESTNET_RPC_URL;
// Valid HTTPS URLs satisfy construction; all called RPC methods are replaced below.
process.env.STELLAR_MAINNET_RPC_URL = "https://g9-fixture.invalid/mainnet";
process.env.STELLAR_TESTNET_RPC_URL = "https://g9-fixture.invalid/testnet";
const evidence = {
  fixtureOnly: true,
  actualIdeExecuted: false,
  checkedAt: new Date().toISOString(),
  cases: [],
};
const wire = (value) => JSON.parse(JSON.stringify(value));
const digest = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
try {
  for (const network of ["testnet", "mainnet"]) {
    for (const [kind, scenario] of [
      ...["disparate", "sac", "missing", "no_cadence"].map((s) => ["ttl", s]),
      ...["full", "auth", "history_success", "history_failed"].map((s) => [
        "debug",
        s,
      ]),
    ]) {
      const provider = {
        ...fixtureRpc(kind === "ttl" ? scenario : "disparate"),
        ...fixtureDebugRpc(kind === "debug" ? scenario : "full", network),
      };
      for (const prototype of prototypes)
        for (const method of methods) prototype[method] = provider[method];
      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [
          fileURLToPath(new URL("./g9-fixture-server.mjs", import.meta.url)),
          kind === "ttl" ? scenario : "disparate",
          kind === "debug" ? scenario : "full",
        ],
        stderr: "pipe",
      });
      let stderr = "";
      transport.stderr.on("data", (chunk) => {
        stderr += chunk;
      });
      const client = new Client({ name: "g9-parity", version: "1.0.0" });
      const protocolErrors = [];
      client.onerror = (error) => protocolErrors.push(error.message);
      try {
        await client.connect(transport);
        assert.deepEqual(
          (await client.listTools()).tools.map((t) => t.name).sort(),
          ["check_contract_ttl", "debug_soroban_xdr"],
        );
        const history = scenario.startsWith("history");
        const value = history ? hash : debugEnvelope(network, scenario);
        const input =
          kind === "ttl"
            ? { network, contractId }
            : { network, kind: history ? "hash" : "xdr", value };
        const core = wire(
          kind === "ttl"
            ? await checkContractTtl(
                createPulseContext(network, provider),
                contractId,
              )
            : history
              ? await getTransactionByHash(network, provider, value)
              : await simulateEnvelope(network, provider, value),
        );
        const response =
          kind === "ttl"
            ? await ttlGET(
                new Request(
                  `https://pulse.invalid/api/ttl?network=${network}&contractId=${contractId}`,
                ),
              )
            : await inspectPOST(
                new Request("https://pulse.invalid/api/inspect", {
                  method: "POST",
                  body: JSON.stringify({
                    network,
                    action: history ? "history" : "simulate",
                    value,
                  }),
                }),
              );
        assert.equal(response.status, 200);
        const body = await response.json();
        const web = kind === "ttl" ? body : body.result;
        const mcp = await client.callTool({
          name: kind === "ttl" ? "check_contract_ttl" : "debug_soroban_xdr",
          arguments: input,
        });
        assert.ok(!mcp.isError);
        assert.deepEqual(
          web,
          core,
          `${network}/${kind}/${scenario}: web differs`,
        );
        assert.deepEqual(
          mcp.structuredContent,
          core,
          `${network}/${kind}/${scenario}: MCP differs`,
        );
        evidence.cases.push({
          network,
          kind,
          scenario,
          input,
          equal: true,
          sha256: digest(core),
          expected: core,
        });
        console.log(
          `PASS ${network}/${kind}/${scenario}: core = web handler = MCP stdio`,
        );
      } finally {
        await client.close();
        assert.deepEqual(protocolErrors, []);
        assert.ok(!stderr.includes(sensitiveSentinel));
      }
    }
  }
  await writeFile(
    new URL("../docs/evidence/g9-parity.json", import.meta.url),
    JSON.stringify(evidence, null, 2) + "\n",
  );
} finally {
  await unlink(handlerPath);
  for (const [index, prototype] of prototypes.entries())
    for (const method of methods) prototype[method] = originals[index][method];
  for (const [key, value] of [
    ["STELLAR_MAINNET_RPC_URL", originalMainnet],
    ["STELLAR_TESTNET_RPC_URL", originalTestnet],
  ]) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}
