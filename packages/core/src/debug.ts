import { Networks, TransactionBuilder, rpc, xdr } from "@stellar/stellar-sdk";
import type { PulseNetwork } from "./network.js";
export type DebugOrigin = "simulation" | "history";
export class DebugInputError extends Error {
  readonly code = "invalid_xdr";
}
export function inspectEnvelope(value: string) {
  try {
    if (value.length > 1_000_000) throw new Error();
    return xdr.TransactionEnvelope.fromXdr(value.trim(), "base64").toJson();
  } catch {
    throw new DebugInputError(
      "Enter a valid transaction envelope XDR (up to 1 MB).",
    );
  }
}
export function encodeEnvelope(value: string) {
  try {
    if (value.length > 1_000_000) throw new Error();
    return xdr.TransactionEnvelope.fromJson(JSON.parse(value)).toXdr("base64");
  } catch {
    throw new DebugInputError(
      "Enter valid transaction envelope JSON using the Stellar XDR schema.",
    );
  }
}
export function explainSimulationError(error: string) {
  if (/auth|signature/i.test(error))
    return "Authorization failed. Check the required address, function arguments, signature expiration and network before signing again.";
  if (/budget|limit|resource/i.test(error))
    return "A resource limit was reached. Inspect the execution path and reduce work or adjust the transaction budget before retrying.";
  return "The host could not complete this invocation. Inspect the original error and diagnostic events for the failing contract or argument.";
}
export async function simulateEnvelope(
  network: PulseNetwork,
  server: Pick<rpc.Server, "simulateTransaction">,
  value: string,
) {
  const envelope = inspectEnvelope(value);
  const tx = TransactionBuilder.fromXDR(
    value.trim(),
    network === "testnet" ? Networks.TESTNET : Networks.PUBLIC,
  );
  if (
    !("operations" in tx) ||
    tx.operations.length !== 1 ||
    tx.operations[0]?.type !== "invokeHostFunction"
  )
    throw new DebugInputError(
      "Simulation supports one InvokeHostFunction operation.",
    );
  const result = await server.simulateTransaction(tx, undefined, "enforce");
  const failed = rpc.Api.isSimulationError(result);
  return {
    network,
    origin: "simulation" as const,
    observedLedger: result.latestLedger,
    outcome: failed ? "failed" : "success",
    error: failed ? result.error : null,
    explanation: failed
      ? explainSimulationError(result.error)
      : "The invocation simulated successfully against the current ledger. This does not submit a transaction.",
    authMode: "enforce",
    authorization: failed
      ? []
      : (result.result?.auth.map((a) => a.toJson()) ?? []),
    diagnosticEvents: result.events.map((e) => e.toJson()),
    transactionData: failed ? null : result.transactionData.build().toJson(),
    minResourceFee: failed ? null : result.minResourceFee,
    envelope,
  };
}
