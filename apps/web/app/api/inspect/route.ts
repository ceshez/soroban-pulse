import {
  inspectEnvelope,
  encodeEnvelope,
  simulateEnvelope,
  getTransactionByHash,
  DebugInputError,
  DebugQueryError,
  type DebugAuthMode,
} from "@pulse/core";
import { createRpcForNetwork } from "../../../src/server/rpc";
export const dynamic = "force-dynamic";

function failure(error: unknown): Response {
  if (error instanceof DebugInputError)
    return Response.json(
      { code: error.code, message: error.message },
      { status: 400 },
    );
  if (error instanceof SyntaxError)
    return Response.json(
      {
        code: "invalid_request",
        message: "Enter a valid JSON inspection request.",
      },
      { status: 400 },
    );
  if (error instanceof DebugQueryError)
    return Response.json(
      {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
      { status: error.code === "transaction_unavailable" ? 404 : 502 },
    );
  if (
    error instanceof Error &&
    error.message.startsWith("RPC endpoint is not configured")
  )
    return Response.json(
      {
        code: "rpc_not_configured",
        message: "RPC is not configured for this network.",
      },
      { status: 503 },
    );
  return Response.json(
    {
      code: "rpc_unavailable",
      message:
        "The RPC request failed. Check the network endpoint and try again.",
    },
    { status: 502 },
  );
}
function respond(result: unknown): Response {
  return Response.json(
    { result },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.text();
    if (body.length > 1_100_000)
      return Response.json(
        { code: "input_too_large", message: "Input exceeds 1 MB." },
        { status: 413 },
      );
    const input: unknown = JSON.parse(body);
    if (!input || typeof input !== "object" || Array.isArray(input))
      return Response.json(
        {
          code: "invalid_request",
          message: "Enter an inspection request object.",
        },
        { status: 400 },
      );
    const { value, action, network, authMode } = input as Record<
      string,
      unknown
    >;
    if (
      typeof value !== "string" ||
      (network !== "testnet" && network !== "mainnet") ||
      (action !== "decode" &&
        action !== "encode" &&
        action !== "simulate" &&
        action !== "history") ||
      (authMode !== undefined &&
        authMode !== "enforce" &&
        authMode !== "record" &&
        authMode !== "record_allow_nonroot")
    )
      return Response.json(
        {
          code: "invalid_request",
          message:
            "Choose a valid action, network, authorization mode and input.",
        },
        { status: 400 },
      );
    if (action === "decode") return respond(inspectEnvelope(value));
    if (action === "encode") return respond(encodeEnvelope(value));
    const server = createRpcForNetwork(network);
    if (action === "history")
      return respond(await getTransactionByHash(network, server, value));
    return respond(
      await simulateEnvelope(
        network,
        server,
        value,
        authMode === undefined ? {} : { authMode: authMode as DebugAuthMode },
      ),
    );
  } catch (error) {
    return failure(error);
  }
}
export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const network = query.get("network");
  if (network !== "testnet" && network !== "mainnet")
    return Response.json(
      { code: "invalid_network", message: "Choose testnet or mainnet." },
      { status: 400 },
    );
  try {
    return respond(
      await getTransactionByHash(
        network,
        createRpcForNetwork(network),
        query.get("hash") ?? "",
      ),
    );
  } catch (error) {
    return failure(error);
  }
}
