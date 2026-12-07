import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createPulseMcpServer } from "../../../../mcp-server/dist/server.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request): Promise<Response> {
  const token = process.env.MCP_REMOTE_TOKEN;
  if (token && request.headers.get("authorization") !== `Bearer ${token}`) {
    return Response.json(
      { error: "Unauthorized" },
      {
        status: 401,
        headers: { "WWW-Authenticate": "Bearer" },
      },
    );
  }

  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
  });
  const server = createPulseMcpServer();
  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } catch {
    return Response.json({ error: "MCP request failed" }, { status: 500 });
  } finally {
    await server.close();
  }
}

export const POST = handle;
export const DELETE = handle;

export function GET(request: Request): Promise<Response> | Response {
  if (!request.headers.get("accept")?.includes("text/event-stream")) {
    return Response.redirect(new URL("/mcp", request.url));
  }
  return handle(request);
}

export function OPTIONS(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers":
        "Authorization, Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id",
    },
  });
}
