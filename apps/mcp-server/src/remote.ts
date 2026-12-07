import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { PulseNetwork } from "@pulse/core";
import { createPulseMcpServer, type McpRpc } from "./server.js";

export const DEFAULT_MCP_PATH = "/mcp";

type RemoteOptions = {
  path?: string;
  token?: string;
  corsOrigin?: string;
  rpcForNetwork?: (network: PulseNetwork) => McpRpc;
};

function normalizePath(path: string): string {
  const value = path.trim();
  if (!value) return DEFAULT_MCP_PATH;
  return value.startsWith("/") ? value.replace(/\/$/, "") || "/" : `/${value}`;
}

function allowedOrigin(request: IncomingMessage, configured: string): string {
  if (configured === "*") return "*";
  const origin = request.headers.origin;
  const allowed = configured
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return origin && allowed.includes(origin) ? origin : (allowed[0] ?? "*");
}

function setCors(
  request: IncomingMessage,
  response: ServerResponse,
  configured: string,
) {
  response.setHeader(
    "Access-Control-Allow-Origin",
    allowedOrigin(request, configured),
  );
  response.setHeader("Vary", "Origin");
  response.setHeader(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  );
  response.setHeader(
    "Access-Control-Expose-Headers",
    "Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID, WWW-Authenticate",
  );
  response.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, DELETE, OPTIONS",
  );
}

function unauthorized(response: ServerResponse) {
  response.writeHead(401, {
    "Content-Type": "application/json; charset=utf-8",
    "WWW-Authenticate": "Bearer",
  });
  response.end(JSON.stringify({ error: "Unauthorized" }));
}

function notFound(response: ServerResponse) {
  response.writeHead(404, {
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify({ error: "MCP endpoint not found" }));
}

/**
 * Creates a stateless Streamable HTTP MCP server.
 *
 * Stateless mode is intentional for the public read-only tools: every request
 * carries its own MCP message and no user/session state is retained in memory.
 */
export function createRemoteMcpHttpServer({
  path = process.env.MCP_REMOTE_PATH ?? DEFAULT_MCP_PATH,
  token = process.env.MCP_REMOTE_TOKEN,
  corsOrigin = process.env.MCP_CORS_ORIGIN ?? "*",
  rpcForNetwork,
}: RemoteOptions = {}) {
  const endpoint = normalizePath(path);
  const handler = async (
    request: IncomingMessage,
    response: ServerResponse,
  ) => {
    setCors(request, response, corsOrigin);

    if (request.method === "OPTIONS") {
      response.writeHead(204);
      response.end();
      return;
    }

    if (
      request.url?.split("?", 1)[0] === "/healthz" &&
      request.method === "GET"
    ) {
      response.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
      });
      response.end(
        JSON.stringify({ name: "soroban-pulse", status: "ok", endpoint }),
      );
      return;
    }

    if (request.url?.split("?", 1)[0] !== endpoint) {
      notFound(response);
      return;
    }

    if (token && request.headers.authorization !== `Bearer ${token}`) {
      unauthorized(response);
      return;
    }

    if (!["GET", "POST", "DELETE"].includes(request.method ?? "")) {
      response.writeHead(405, { Allow: "GET, POST, DELETE, OPTIONS" });
      response.end();
      return;
    }

    const transport = new StreamableHTTPServerTransport({
      // The SDK type omits explicit undefined under exactOptionalPropertyTypes,
      // but undefined is the documented switch for stateless mode.
      sessionIdGenerator: undefined,
    } as unknown as ConstructorParameters<
      typeof StreamableHTTPServerTransport
    >[0]);
    const server = createPulseMcpServer({
      ...(rpcForNetwork ? { rpcForNetwork } : {}),
    });
    transport.onclose = () => {
      void server.close();
    };

    try {
      await server.connect(transport);
      await transport.handleRequest(request, response);
    } catch {
      if (!response.headersSent) {
        response.writeHead(500, {
          "Content-Type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify({ error: "MCP request failed" }));
      } else {
        response.destroy();
      }
    }
  };

  return createServer((request, response) => {
    void handler(request, response);
  });
}
