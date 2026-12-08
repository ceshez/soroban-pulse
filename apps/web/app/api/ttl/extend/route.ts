import {
  buildExtendTtlTx,
  checkContractTtl,
  createPulseContext,
  InvalidContractIdError,
  RenewError,
  submitExtendTtl,
} from "@pulse/core";
import { Networks } from "@stellar/stellar-sdk";
import { createRpcForNetwork } from "../../../../src/server/rpc";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function fail(code: string, message: string, status: number) {
  return Response.json({ code, message }, { status });
}

// Prepares an unsigned ExtendFootprintTTL envelope, or submits the envelope
// the user's wallet signed. Pulse never holds keys or pays fees.
export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("invalid_request", "Send a JSON body.", 400);
  }
  const network = body.network;
  if (network !== "testnet" && network !== "mainnet")
    return fail("invalid_network", "Choose testnet or mainnet.", 400);
  try {
    const server = createRpcForNetwork(network);
    const context = {
      network,
      networkPassphrase:
        network === "testnet" ? Networks.TESTNET : Networks.PUBLIC,
      rpc: server,
    } as const;
    if (body.action === "prepare") {
      const result = await buildExtendTtlTx(context, {
        contractId: String(body.contractId ?? ""),
        sourceAccount: String(body.sourceAccount ?? ""),
        durationDays: Number(body.durationDays),
      });
      return Response.json(result, {
        headers: { "Cache-Control": "no-store" },
      });
    }
    if (body.action === "submit") {
      const submission = await submitExtendTtl(context, {
        signedXdr: String(body.signedXdr ?? ""),
        preparationHash: String(body.preparationHash ?? ""),
        sourceAccount: String(body.sourceAccount ?? ""),
      });
      let after = null;
      if (
        submission.status === "SUCCESS" &&
        typeof body.contractId === "string"
      )
        after = await checkContractTtl(
          createPulseContext(network, server),
          body.contractId,
        ).catch(() => null);
      return Response.json(
        { submission, after },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    return fail("invalid_action", "Use prepare or submit.", 400);
  } catch (error) {
    if (error instanceof InvalidContractIdError)
      return fail(error.code, error.message, 400);
    if (error instanceof RenewError)
      return fail(error.code, error.message, 422);
    if (
      error instanceof Error &&
      error.message.startsWith("RPC endpoint is not configured")
    )
      return fail(
        "rpc_not_configured",
        "RPC is not configured for this network.",
        503,
      );
    return fail(
      "rpc_unavailable",
      "The Stellar RPC is unavailable. Try again shortly.",
      502,
    );
  }
}
