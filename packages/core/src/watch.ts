import type { PulseNetwork } from "./network.js";
import type { ContractTtlResult, TtlEntryKind } from "./ttl.js";

export type WatchTarget =
  | { network: PulseNetwork; address: string; kind: "contract" }
  | { network: PulseNetwork; address: string; kind: "wallet" };

export interface WatchlistEntry {
  ownerId: string;
  target: WatchTarget;
  createdAt: string;
}

export interface WatchlistStore {
  /** The server adapter authenticates ownerId and validates/deduplicates StrKeys. */
  save(ownerId: string, target: WatchTarget): Promise<WatchlistEntry>;
  list(ownerId: string, network?: PulseNetwork): Promise<WatchlistEntry[]>;
  remove(ownerId: string, target: WatchTarget): Promise<void>;
}

export interface TtlWatchSource {
  /** Only contracts have TTL; implementations reuse checkContractTtl. */
  read(target: {
    network: PulseNetwork;
    contractId: string;
  }): Promise<ContractTtlResult>;
}

export type ActivityRole =
  | "transaction_source"
  | "operation_source"
  | "transfer_sender"
  | "transfer_recipient"
  | "invoked_contract"
  | "event_emitter";

export interface ActivityParticipant {
  address: string;
  role: ActivityRole;
  evidence:
    | { kind: "transaction_envelope" }
    | { kind: "operation"; operationIndex: number }
    | { kind: "event"; eventId: string };
}

export interface LedgerActivity {
  network: PulseNetwork;
  source: "ledger";
  id: string;
  hash: string;
  ledger: number;
  outcome: "success" | "failed";
  failureReason?: string;
  participants: ActivityParticipant[];
}

export interface ActivityPage {
  network: PulseNetwork;
  source: "ledger";
  observedLedger: number;
  activities: LedgerActivity[];
  nextCursor: string | null;
}

export interface ActivitySource {
  readPage(network: PulseNetwork, cursor?: string): Promise<ActivityPage>;
}

export type WatchObservation =
  | { kind: "ttl"; result: ContractTtlResult }
  | { kind: "activity"; activity: LedgerActivity };

interface WatchMatchBase {
  /** Stable across restarts; TTL includes key, threshold and expiration episode. */
  matchId: string;
  ownerId: string;
  subscriptionId: string;
  target: WatchTarget;
  source: "ledger";
  ledger: number;
  reason: string;
}

export type WatchMatch = WatchMatchBase &
  (
    | {
        kind: "ttl_at_risk" | "ttl_critical";
        target: Extract<WatchTarget, { kind: "contract" }>;
        entryKind: TtlEntryKind;
        liveUntilLedgerSeq: number;
        thresholdDays: number;
        episodeId: string;
      }
    | {
        kind: "transaction_failed";
        activityId: string;
        hash: string;
        outcome: "failed";
        role: ActivityRole;
      }
    | {
        kind: "activity";
        activityId: string;
        hash: string;
        outcome: "success";
        role: ActivityRole;
      }
  );

export interface WatchRule {
  /** Configured for a subscription; a required auth entry alone proves no activity. */
  match(observation: WatchObservation): WatchMatch[];
}

/** Opaque destination reference: never a webhook URL, bot token or credential. */
export interface AlertDestination {
  kind: "webhook" | "telegram" | "discord";
  id: string;
}

export type WatchNotification = WatchMatch & {
  /** Stable per match, subscription and destination, including retries. */
  id: string;
  destination: AlertDestination;
};

export type AlertDeliveryResult =
  | { status: "delivered"; deliveredAt: string }
  | {
      status: "retryable_failure";
      reason: string;
      retryAfterSeconds?: number;
    }
  | { status: "permanent_failure"; reason: string };

export interface AlertSink {
  /** Workers persist each result and retry destinations independently. */
  deliver(notification: WatchNotification): Promise<AlertDeliveryResult>;
}
