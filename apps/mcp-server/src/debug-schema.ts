import type { DebugInvocation } from "@pulse/core";
import { z } from "zod";

const json = z.json();
const ledger = z.number().int().nonnegative();
const invocation: z.ZodType<DebugInvocation> = z.lazy(() =>
  z.object({
    contract: z.string().nullable(),
    function: z.string(),
    arguments: z.array(json),
    xdr: z.string(),
    children: z.array(invocation),
  }),
);
const metric = z.object({
  value: z.union([z.number(), z.string(), z.null()]),
  unit: z.enum(["instructions", "bytes", "stroops"]),
  meaning: z.enum(["budget", "estimate", "consumed"]),
  source: z.string(),
  unavailableReason: z.string().nullable(),
});
const footprintKey = z.object({
  xdr: z.string(),
  decoded: json,
  serializedBytes: ledger,
});

export const debugReportSchema = z.object({
  network: z.enum(["testnet", "mainnet"]),
  origin: z.enum(["simulation", "history"]),
  observedLedger: ledger,
  outcome: z.enum(["success", "failed"]),
  error: z.string().nullable(),
  explanation: z.string(),
  diagnostic: z.object({
    category: z.enum([
      "success",
      "auth",
      "budget",
      "storage",
      "host",
      "unknown",
    ]),
    rawCode: z.string().nullable(),
    explanation: z.string(),
    action: z.string(),
    evidence: z.array(z.string()),
    storageCause: z
      .enum(["outside_footprint", "missing_entry", "archived", "unknown"])
      .optional(),
  }),
  authMode: z.enum(["enforce", "record", "record_allow_nonroot"]).nullable(),
  authorizations: z.object({
    entries: z.array(
      z.object({
        address: z.string().nullable(),
        credential: z.string(),
        status: z.enum(["signed", "missing_signature", "unavailable"]),
        validationScope: z.enum(["simulation", "history", "unverified"]),
        evidence: z.string(),
        signatureExpirationLedger: ledger.nullable(),
        validationEvidence: z
          .object({ source: z.string(), nonceEntryXdr: z.string() })
          .nullable(),
        invocation,
        xdr: z.string(),
      }),
    ),
    unavailableReason: z.string().nullable(),
  }),
  envelopeSignatures: z.object({
    count: ledger,
    validation: z.enum(["network_accepted", "unavailable"]),
    evidence: z.string(),
  }),
  calls: z.object({
    mode: z.enum(["tree", "sequence", "unavailable"]),
    nodes: z.array(
      z.object({
        id: z.string(),
        order: ledger,
        contract: z.string(),
        function: z.string(),
        parentId: z.string().nullable(),
        children: z.array(z.string()),
        arguments: json,
        argumentsNote: z.string(),
        xdr: z.string(),
        successful: z.boolean(),
        returned: z.boolean(),
      }),
    ),
    unavailableReason: z.string().nullable(),
  }),
  footprint: z.object({
    readOnly: z.array(footprintKey),
    readWrite: z.array(footprintKey),
    count: ledger.nullable(),
    serializedBytes: ledger.nullable(),
    measurement: z.string(),
    source: z.string(),
    unavailableReason: z.string().nullable(),
  }),
  resources: z.object({
    cpu: metric,
    cpuConsumed: metric,
    ram: metric,
    diskRead: metric,
    write: metric,
    fees: z.object({ inclusion: metric, resource: metric, total: metric }),
  }),
  authorization: z.array(json),
  diagnosticEvents: z.array(json),
  transactionData: json.nullable(),
  minResourceFee: z.string().nullable(),
  envelope: json,
  envelopeXdr: z.string(),
  hash: z.string().optional(),
  recordedStatus: z.enum(["SUCCESS", "FAILED"]).optional(),
  latestLedger: ledger.optional(),
  resultXdr: z.string().optional(),
  result: json.optional(),
  restoration: z
    .object({
      required: z.boolean(),
      evidence: z.string(),
      preamble: json.nullable(),
    })
    .optional(),
});
