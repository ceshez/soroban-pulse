import { createRemoteMcpHttpServer } from "./remote.js";

const port = Number.parseInt(
  process.env.PORT ?? process.env.MCP_REMOTE_PORT ?? "8787",
  10,
);
const host = process.env.MCP_REMOTE_HOST ?? "0.0.0.0";
const server = createRemoteMcpHttpServer();

server.listen(port, host, () => {
  const path = process.env.MCP_REMOTE_PATH ?? "/mcp";
  console.error(
    `[soroban-pulse] remote MCP listening on http://${host}:${port}${path}`,
  );
});
