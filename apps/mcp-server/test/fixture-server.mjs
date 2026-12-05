import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createPulseMcpServer } from "../dist/server.js";
import { fixtureRpc } from "./fixture-rpc.mjs";

const server = createPulseMcpServer({
  rpcForNetwork: () => fixtureRpc(process.argv[2]),
});
await server.connect(new StdioServerTransport());
