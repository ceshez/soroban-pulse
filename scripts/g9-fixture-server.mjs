// G9 fixture-only MCP server. No network, signing, or submission.
// Keep separate from the production soroban-pulse IDE entry.
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createPulseMcpServer } from "../apps/mcp-server/dist/server.js";
import { fixtureRpc } from "../apps/mcp-server/test/fixture-rpc.mjs";
import { fixtureDebugRpc } from "../apps/mcp-server/test/fixture-debug.mjs";

console.error(
  "[G9 FIXTURE ONLY] Controlled ledger data. Not a live network observation.",
);
const server = createPulseMcpServer({
  rpcForNetwork: (network) => ({
    ...fixtureRpc(process.argv[2] ?? "disparate"),
    ...fixtureDebugRpc(process.argv[3] ?? "full", network),
  }),
});
await server.connect(new StdioServerTransport());
