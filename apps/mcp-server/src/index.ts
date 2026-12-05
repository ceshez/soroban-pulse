import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createPulseMcpServer } from "./server.js";

const server = createPulseMcpServer();
try {
  await server.connect(new StdioServerTransport());
} catch {
  console.error("[soroban-pulse] Failed to start the MCP stdio transport.");
  process.exitCode = 1;
}
