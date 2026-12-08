import { Contract, StrKey, xdr, type rpc } from "@stellar/stellar-sdk";
import type { PulseContext, PulseNetwork } from "./network.js";

export type TtlEntryKind = "instance" | "wasm";
export type TtlEntryStatus =
  "active" | "expired" | "missing" | "not_applicable" | "unknown";

export interface TtlEntry {
  kind: TtlEntryKind;
  status: TtlEntryStatus;
  source: "ledger";
  observedLedger: number;
  liveUntilLedgerSeq?: number;
  remainingLedgers?: number;
  estimatedDays?: number;
  estimatedHours?: number;
  risk?: "Critical" | "At risk" | "Healthy";
  unavailableReason?: string;
}

export interface ContractTtlResult {
  network: PulseNetwork;
  source: "ledger";
  contractId: string;
  observedLedger: number;
  cadenceSeconds?: number;
  cadenceSource?: "two_recent_ledgers";
  entries: [TtlEntry, TtlEntry];
}

export class InvalidContractIdError extends Error {
  readonly code = "invalid_contract_id";
  constructor() {
    super("Enter a valid Stellar contract ID beginning with C.");
  }
}

function asEntry(
  kind: TtlEntryKind,
  observedLedger: number,
  entry: rpc.Api.LedgerEntryResult | undefined,
  cadenceSeconds: number | undefined,
): TtlEntry {
  if (!entry)
    return {
      kind,
      status: "missing",
      source: "ledger",
      observedLedger,
      unavailableReason:
        "The RPC did not return this ledger key; archival is not proven.",
    };
  const liveUntilLedgerSeq = entry.liveUntilLedgerSeq;
  if (liveUntilLedgerSeq === undefined)
    return {
      kind,
      status: "unknown",
      source: "ledger",
      observedLedger,
      unavailableReason: "The RPC did not provide liveUntilLedgerSeq.",
    };
  const remainingLedgers = Math.max(0, liveUntilLedgerSeq - observedLedger);
  const status = liveUntilLedgerSeq < observedLedger ? "expired" : "active";
  const estimatedHours =
    cadenceSeconds === undefined
      ? undefined
      : (remainingLedgers * cadenceSeconds) / 3600;
  return {
    kind,
    status,
    source: "ledger",
    observedLedger,
    liveUntilLedgerSeq,
    remainingLedgers,
    ...(estimatedHours === undefined
      ? { unavailableReason: "A recent ledger-close cadence is unavailable." }
      : {
          estimatedHours,
          estimatedDays: estimatedHours / 24,
          risk:
            estimatedHours <= 24
              ? ("Critical" as const)
              : estimatedHours <= 7 * 24
                ? ("At risk" as const)
                : ("Healthy" as const),
        }),
  };
}

function parseCloseTime(value: string): number | undefined {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) return numeric * 1000;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function readCadence(
  context: PulseContext,
  observedLedger: number,
): Promise<number | undefined> {
  if (observedLedger < 2) return undefined;
  try {
    const result = await context.rpc.getLedgers({
      startLedger: observedLedger - 1,
      pagination: { limit: 2 },
    });
    const [previous, current] = result.ledgers;
    if (
      !previous ||
      !current ||
      previous.sequence !== observedLedger - 1 ||
      current.sequence !== observedLedger
    )
      return undefined;
    const first = parseCloseTime(previous.ledgerCloseTime);
    const second = parseCloseTime(current.ledgerCloseTime);
    if (first === undefined || second === undefined || second <= first)
      return undefined;
    return (second - first) / 1000;
  } catch {
    return undefined;
  }
}

export async function checkContractTtl(
  context: PulseContext,
  contractId: string,
): Promise<ContractTtlResult> {
  if (!StrKey.isValidContract(contractId)) throw new InvalidContractIdError();
  const instanceKey = new Contract(contractId).getFootprint();
  const instanceResponse = await context.rpc.getLedgerEntries(instanceKey);
  const instanceEntry = instanceResponse.entries.find(
    (entry) => entry.key.type === "contractData",
  );
  const instanceLedger = instanceResponse.latestLedger;
  const cadenceSeconds = await readCadence(context, instanceLedger);
  const instance = asEntry(
    "instance",
    instanceLedger,
    instanceEntry,
    cadenceSeconds,
  );

  let wasm: TtlEntry;
  if (!instanceEntry) {
    wasm = {
      kind: "wasm",
      status: "unknown",
      source: "ledger",
      observedLedger: instanceLedger,
      unavailableReason:
        "The instance key is missing, so its executable hash is unknown.",
    };
  } else if (
    instanceEntry.val.type !== "contractData" ||
    instanceEntry.val.value.val.type !== "scvContractInstance"
  ) {
    wasm = {
      kind: "wasm",
      status: "unknown",
      source: "ledger",
      observedLedger: instanceLedger,
      unavailableReason: "The returned instance has an unexpected XDR shape.",
    };
  } else {
    const executable = instanceEntry.val.value.val.value.executable;
    if (executable.type === "contractExecutableStellarAsset") {
      wasm = {
        kind: "wasm",
        status: "not_applicable",
        source: "ledger",
        observedLedger: instanceLedger,
        unavailableReason:
          "Stellar Asset Contracts do not have a separate WASM code entry.",
      };
    } else if (executable.type === "contractExecutableExternalRef") {
      wasm = {
        kind: "wasm",
        status: "unknown",
        source: "ledger",
        observedLedger: instanceLedger,
        unavailableReason:
          "External executable references require a separate lookup.",
      };
    } else {
      const codeKey = xdr.LedgerKey.contractCode(
        new xdr.LedgerKeyContractCode({ hash: executable.wasmHash }),
      );
      const codeResponse = await context.rpc.getLedgerEntries(codeKey);
      const codeEntry = codeResponse.entries.find(
        (entry) => entry.key.type === "contractCode",
      );
      wasm = asEntry(
        "wasm",
        codeResponse.latestLedger,
        codeEntry,
        cadenceSeconds,
      );
    }
  }
  return {
    network: context.network,
    source: "ledger",
    contractId,
    observedLedger: instanceLedger,
    ...(cadenceSeconds === undefined
      ? {}
      : { cadenceSeconds, cadenceSource: "two_recent_ledgers" as const }),
    entries: [instance, wasm],
  };
}
