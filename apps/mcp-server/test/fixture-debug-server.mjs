import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createPulseMcpServer } from "../dist/server.js";
import { fixtureRpc } from "./fixture-rpc.mjs";
import { fixtureDebugRpc } from "./fixture-debug.mjs";

const server = createPulseMcpServer({
  rpcForNetwork: (network) => ({
    ...fixtureRpc(),
    ...fixtureDebugRpc(process.argv[2], network),
  }),
});
await server.connect(new StdioServerTransport());
