import {
  createPulseContext,
  checkContractTtl,
  InvalidContractIdError,
} from "@pulse/core";
import { createRpcForNetwork } from "../../../src/server/rpc";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const network = searchParams.get("network");
  const contractId = searchParams.get("contractId") ?? "";
  if (network !== "testnet" && network !== "mainnet") {
    return Response.json(
      { code: "invalid_network", message: "Choose testnet or mainnet." },
      { status: 400 },
    );
  }
  try {
    const context = createPulseContext(network, createRpcForNetwork(network));
    const result = await checkContractTtl(context, contractId);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InvalidContractIdError) {
      return Response.json(
        { code: error.code, message: error.message },
        { status: 400 },
      );
    }
    if (
      error instanceof Error &&
      error.message.startsWith("RPC endpoint is not configured")
    ) {
      return Response.json(
        {
          code: "rpc_not_configured",
          message: "RPC is not configured for this network.",
        },
        { status: 503 },
      );
    }
    return Response.json(
      {
        code: "rpc_unavailable",
        message: "The Stellar RPC is unavailable. Try again shortly.",
      },
      { status: 502 },
    );
  }
}
