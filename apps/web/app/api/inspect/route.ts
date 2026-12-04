import {
  inspectEnvelope,
  encodeEnvelope,
  simulateEnvelope,
  DebugInputError,
} from "@pulse/core";
import { createRpcForNetwork } from "../../../src/server/rpc";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    const body = await request.text();
    if (body.length > 1_100_000)
      return Response.json({ message: "Input exceeds 1 MB." }, { status: 413 });
    const input: unknown = JSON.parse(body);
    if (!input || typeof input !== "object" || Array.isArray(input))
      return Response.json(
        { message: "Enter an inspection request object." },
        { status: 400 },
      );
    const { value, action, network } = input as Record<string, unknown>;
    if (
      typeof value !== "string" ||
      (network !== "testnet" && network !== "mainnet") ||
      (action !== "decode" && action !== "encode" && action !== "simulate")
    )
      return Response.json(
        { message: "Choose a valid action, network and input." },
        { status: 400 },
      );
    const result =
      action === "decode"
        ? inspectEnvelope(value)
        : action === "encode"
          ? encodeEnvelope(value)
          : await simulateEnvelope(
              network,
              createRpcForNetwork(network),
              value,
            );
    return Response.json(
      { result },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    if (e instanceof DebugInputError || e instanceof SyntaxError)
      return Response.json({ message: e.message }, { status: 400 });
    return Response.json(
      {
        message:
          "The RPC request failed. Check the network endpoint and try again.",
      },
      { status: 502 },
    );
  }
}
