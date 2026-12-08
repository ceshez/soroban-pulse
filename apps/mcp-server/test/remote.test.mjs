import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createRemoteMcpHttpServer } from "../dist/remote.js";
import { contractId, fixtureRpc } from "./fixture-rpc.mjs";

async function startServer(options = {}) {
  const server = createRemoteMcpHttpServer({
    ...options,
    rpcForNetwork: () => fixtureRpc("disparate"),
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return {
    server,
    url: `http://127.0.0.1:${address.port}/mcp`,
  };
}

test("remote Streamable HTTP negotiates tools and returns the same TTL object as core", async (t) => {
  const { server, url } = await startServer();
  t.after(() => server.close());

  const health = await fetch(url.replace("/mcp", "/healthz"));
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), {
    name: "soroban-pulse",
    status: "ok",
    endpoint: "/mcp",
  });

  const client = new Client({ name: "remote-acceptance", version: "0.1.0" });
  const transport = new StreamableHTTPClientTransport(new URL(url));
  t.after(() => client.close());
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

  const result = await client.callTool({
    name: "check_contract_ttl",
    arguments: { network: "testnet", contractId },
  });
  assert.equal(result.isError, undefined);
  assert.equal(result.structuredContent.network, "testnet");
  assert.equal(result.structuredContent.entries.length, 2);
  assert.match(result.content[0].text, /Contract TTL on testnet/);
  assert.deepEqual(
    JSON.parse(result.content[1].text),
    result.structuredContent,
  );
});

test("remote endpoint rejects requests without the configured bearer token", async (t) => {
  const { server, url } = await startServer({ token: "local-test-token" });
  t.after(() => server.close());

  const unauthorized = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping", params: {} }),
  });
  assert.equal(unauthorized.status, 401);

  const authorized = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer local-test-token",
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "auth-probe", version: "0.1.0" },
      },
    }),
  });
  assert.equal(authorized.status, 200);
});
