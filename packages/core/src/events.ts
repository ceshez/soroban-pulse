import type { PulseNetwork } from "./network.js";

/** Inclusive start, exclusive end. An index must report gaps separately. */
export interface LedgerRange {
  startLedger: number;
  endLedger: number;
}

/** JSON-safe ScVal representation; integer precision and map keys are retained. */
export type ScValJson =
  | { type: "void"; value: null }
  | { type: "bool"; value: boolean }
  | { type: "string" | "symbol" | "address"; value: string }
  | { type: "integer"; value: string }
  | { type: "bytes"; encoding: "base64"; value: string }
  | { type: "vec"; value: ScValJson[] }
  | { type: "map"; value: { key: ScValJson; value: ScValJson }[] }
  | { type: "unknown"; xdr: string; reason: string };

export interface RawContractEvent {
  network: PulseNetwork;
  source: "ledger";
  id: string;
  contractId: string;
  ledger: number;
  transactionHash: string;
  /** Original event order within the ledger. */
  order: number;
  topicsXdr: string[];
  valueXdr: string;
}

export type ContractSpecResolution =
  | {
      status: "available";
      network: PulseNetwork;
      contractId: string;
      ledger: number;
      wasmHash: string;
      specEntriesXdr: string[];
      version?: string;
    }
  | {
      status: "unavailable";
      network: PulseNetwork;
      contractId: string;
      ledger: number;
      reason: string;
    };

export interface ContractSpecResolver {
  /** Resolve the executable at this ledger, not merely its current WASM. */
  resolve(
    network: PulseNetwork,
    contractId: string,
    ledger: number,
  ): Promise<ContractSpecResolution>;
}

export interface DecodedContractEvent {
  raw: RawContractEvent;
  topics: ScValJson[];
  value: ScValJson;
  decoding: { status: "complete" } | { status: "partial"; reasons: string[] };
  enrichment:
    | {
        status: "available";
        wasmHash: string;
        eventName?: string;
        topicTypes: string[];
        valueType: string;
      }
    | { status: "unavailable"; reason: string };
}

export interface EventDecoder {
  /** Never drop raw XDR when a value or its WASM Spec cannot be decoded. */
  decode(
    rawEvent: RawContractEvent,
    resolvedSpec?: ContractSpecResolution,
  ): DecodedContractEvent;
}

export interface EventQuery {
  network: PulseNetwork;
  contractId: string;
  range: LedgerRange;
  /** Topic ScVal XDR filters; '*' matches a single topic. */
  topics?: string[][];
  /** Opaque index cursor; adapters preserve it without parsing. */
  cursor?: string;
  limit?: number;
}

export interface EventCoverage {
  firstCoveredLedger?: number;
  lastProcessedLedger?: number;
  /** Known indexed intervals, using the same [start, end) convention. */
  covered: LedgerRange[];
  gaps: (LedgerRange & { reason: string })[];
}

export interface EventPage {
  network: PulseNetwork;
  source: "ledger";
  contractId: string;
  range: LedgerRange;
  /** Ledger order, then original event order within each ledger. */
  events: DecodedContractEvent[];
  nextCursor: string | null;
  coverage: EventCoverage;
}

export interface EventIndex {
  /** Identical public result for HTTP, web and MCP; no transport credentials. */
  queryEvents(query: EventQuery): Promise<EventPage>;
}
