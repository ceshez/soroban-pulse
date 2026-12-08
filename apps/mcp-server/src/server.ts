import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { rpc, StrKey } from "@stellar/stellar-sdk";
import {
  checkContractTtl,
  createPulseContext,
  InvalidContractIdError,
  DebugInputError,
  DebugQueryError,
  simulateEnvelope,
  getTransactionByHash,
  type ContractTtlResult,
  type PulseNetwork,
  type PulseRpc,
} from "@pulse/core";
import { z } from "zod";
import { debugReportSchema } from "./debug-schema.js";

const networkSchema = z.enum(["testnet", "mainnet"]);
const contractIdSchema = z
  .string()
  .regex(
    /^C[A-Z2-7]{55}$/,
    "Enter a valid Stellar contract ID beginning with C.",
  )
  .refine(StrKey.isValidContract, "The contract ID checksum is invalid.");
const ledgerSchema = z.number().int().nonnegative();
const entrySchema = z.object({
  kind: z.enum(["instance", "wasm"]),
  status: z.enum(["active", "expired", "missing", "not_applicable", "unknown"]),
  source: z.literal("ledger"),
  observedLedger: ledgerSchema,
  liveUntilLedgerSeq: ledgerSchema.optional(),
  remainingLedgers: ledgerSchema.optional(),
  estimatedDays: z.number().nonnegative().optional(),
  estimatedHours: z.number().nonnegative().optional(),
  risk: z.enum(["Critical", "At risk", "Healthy"]).optional(),
  unavailableReason: z.string().optional(),
});

export const contractTtlResultSchema = z.object({
  network: networkSchema,
  source: z.literal("ledger"),
  contractId: contractIdSchema,
  observedLedger: ledgerSchema,
  cadenceSeconds: z.number().positive().optional(),
  cadenceSource: z.literal("two_recent_ledgers").optional(),
  entries: z.tuple([
    entrySchema.extend({ kind: z.literal("instance") }),
    entrySchema.extend({ kind: z.literal("wasm") }),
  ]),
});

class RpcConfigurationError extends Error {}

type McpRpc = PulseRpc &
  Pick<rpc.Server, "simulateTransaction" | "getTransaction">;

export type { McpRpc };

export function createRpcForNetwork(network: PulseNetwork): rpc.Server {
  const endpoint =
    network === "testnet"
      ? (process.env.STELLAR_TESTNET_RPC_URL ??
        "https://soroban-testnet.stellar.org")
      : process.env.STELLAR_MAINNET_RPC_URL;
  if (!endpoint) throw new RpcConfigurationError();
  try {
    return new rpc.Server(endpoint);
  } catch {
    throw new RpcConfigurationError();
  }
}

function toolFailure(error: unknown, network: PulseNetwork) {
  const code =
    error instanceof InvalidContractIdError
      ? "invalid_contract_id"
      : error instanceof DebugInputError || error instanceof DebugQueryError
        ? error.code
        : error instanceof RpcConfigurationError
          ? "rpc_not_configured"
          : "rpc_unavailable";
  const message =
    error instanceof InvalidContractIdError ||
    error instanceof DebugInputError ||
    error instanceof DebugQueryError
      ? error.message
      : code === "rpc_not_configured"
        ? "RPC is not configured for this network. Configure its STELLAR RPC URL and restart the server."
        : "The Stellar RPC is unavailable. Try again shortly or check the configured endpoint.";
  // Never log provider URLs, headers or raw exception messages.
  console.error(`[soroban-pulse] ${code} (${network})`);
  return {
    isError: true,
    // SDK 1.32 validates structuredContent against the success schema even on errors.
    content: [
      {
        type: "text" as const,
        text: JSON.stringify({
          code,
          message,
          network,
          ...(error instanceof DebugQueryError && error.details
            ? { details: error.details }
            : {}),
        }),
      },
    ],
  };
}

function summarize(result: ContractTtlResult): string {
  const rows = result.entries.map((entry) => {
    const label = entry.kind === "instance" ? "Instance" : "WASM";
    const liveUntil =
      entry.liveUntilLedgerSeq === undefined
        ? ""
        : `, live through ledger ${entry.liveUntilLedgerSeq}`;
    const estimate =
      entry.estimatedHours === undefined
        ? `; time estimate unavailable${entry.unavailableReason ? `: ${entry.unavailableReason}` : "."}`
        : `; approximately ${entry.estimatedDays!.toFixed(2)} days (${entry.estimatedHours.toFixed(2)} hours), ${entry.risk}.`;
    return `${label}: ${entry.status}${liveUntil}, observed at ledger ${entry.observedLedger}${estimate}`;
  });
  return `Contract TTL on ${result.network}, source ledger, observed at ledger ${result.observedLedger}. ${rows.join(" ")}`;
}

export function createPulseMcpServer({
  rpcForNetwork = createRpcForNetwork,
}: {
  rpcForNetwork?: (network: PulseNetwork) => McpRpc;
} = {}): McpServer {
  const server = new McpServer({ name: "soroban-pulse", version: "0.1.0" });
  server.registerTool(
    "check_contract_ttl",
    {
      description: "Check instance and WASM expiration for a Stellar contract.",
      inputSchema: z.strictObject({
        network: networkSchema.describe("Stellar network to read."),
        contractId: contractIdSchema.describe("Stellar contract StrKey (C…)."),
      }),
      outputSchema: contractTtlResultSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ network, contractId }) => {
      try {
        const result = await checkContractTtl(
          createPulseContext(network, rpcForNetwork(network)),
          contractId,
        );
        return {
          structuredContent: { ...result },
          content: [
            { type: "text", text: summarize(result) },
            // Some clients expose only content to the model. Preserve the full report.
            { type: "text", text: JSON.stringify(result) },
          ],
        };
      } catch (error) {
        return toolFailure(error, network);
      }
    },
  );
  server.registerTool(
    "debug_soroban_xdr",
    {
      description:
        "Simulate a Soroban envelope or inspect a recorded transaction by hash.",
      inputSchema: z
        .strictObject({
          network: networkSchema,
          kind: z
            .enum(["xdr", "hash"])
            .describe(
              "xdr simulates current state; hash reads recorded history without resimulation.",
            ),
          value: z
            .string()
            .min(1)
            .max(1_000_000)
            .describe(
              "Transaction envelope XDR or 64-character hexadecimal transaction hash.",
            ),
          authMode: z
            .enum(["enforce", "record", "record_allow_nonroot"])
            .optional()
            .describe(
              "Only for kind=xdr; defaults to enforce. Recording discovers required auth without validating signatures. Omit for hash.",
            ),
        })
        .superRefine((input, context) => {
          if (input.kind === "hash" && input.authMode !== undefined)
            context.addIssue({
              code: "custom",
              path: ["authMode"],
              message:
                "authMode is only valid for kind=xdr. History is not resimulated.",
            });
        }),
      outputSchema: debugReportSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ network, kind, value, authMode }) => {
      try {
        const provider = rpcForNetwork(network);
        const result =
          kind === "hash"
            ? await getTransactionByHash(network, provider, value)
            : await simulateEnvelope(
                network,
                provider,
                value,
                authMode === undefined ? {} : { authMode },
              );
        const mode =
          result.authMode === null
            ? "historical lookup; no resimulation"
            : `auth mode ${result.authMode}${result.authMode === "enforce" ? "" : "; recorded authorization does not validate signatures"}`;
        return {
          structuredContent: { ...result },
          content: [
            {
              type: "text" as const,
              text: `${result.origin === "history" ? "Recorded transaction" : "Current simulation"} on ${network}, ledger ${result.observedLedger}, ${mode}. Outcome: ${result.outcome}. ${result.diagnostic.explanation} ${result.diagnostic.action}`,
            },
            { type: "text" as const, text: JSON.stringify(result) },
          ],
        };
      } catch (error) {
        return toolFailure(error, network);
      }
    },
  );
  return server;
}
