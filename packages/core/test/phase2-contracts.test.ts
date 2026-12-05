import assert from "node:assert/strict";
import test from "node:test";
import { StrKey, nativeToScVal } from "@stellar/stellar-sdk";
import type {
  AlertSink,
  ContractSpecResolution,
  ContractTtlResult,
  DecodedContractEvent,
  EventPage,
  LedgerActivity,
  RawContractEvent,
  WatchNotification,
  WatchlistEntry,
  WatchlistStore,
} from "../src/index.ts";
import {
  decodeIndexedEvent,
  deliverNotification,
  inspectSavedTargets,
  queryPublicEvents,
} from "../examples/phase2-contracts.ts";

const contractId = StrKey.encodeContract(Buffer.alloc(32, 11));
const walletAddress = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 12));
const hash = "a".repeat(64);
const largeInteger = "170141183460469231731687303715884105727";
const raw: RawContractEvent = {
  network: "testnet",
  source: "ledger",
  id: "event-42-0",
  contractId,
  ledger: 42,
  transactionHash: hash,
  order: 0,
  topicsXdr: [nativeToScVal("balance", { type: "symbol" }).toXDR("base64")],
  valueXdr: nativeToScVal(BigInt(largeInteger), { type: "i128" }).toXDR(
    "base64",
  ),
};
const decoded: DecodedContractEvent = {
  raw,
  topics: [{ type: "symbol", value: "balance" }],
  value: {
    type: "map",
    value: [
      {
        key: { type: "bytes", encoding: "base64", value: "AQID" },
        value: { type: "integer", value: largeInteger },
      },
      {
        key: { type: "integer", value: "7" },
        value: { type: "unknown", xdr: "AAAAAA==", reason: "Unknown type." },
      },
    ],
  },
  decoding: { status: "partial", reasons: ["Unknown type."] },
  enrichment: {
    status: "unavailable",
    reason: "Historical WASM Spec unavailable.",
  },
};
const page: EventPage = {
  network: "testnet",
  source: "ledger",
  contractId,
  range: { startLedger: 40, endLedger: 44 },
  events: [decoded],
  nextCursor: "opaque-index-cursor",
  coverage: {
    firstCoveredLedger: 42,
    lastProcessedLedger: 43,
    covered: [{ startLedger: 42, endLedger: 44 }],
    gaps: [
      { startLedger: 40, endLedger: 42, reason: "Outside RPC retention." },
    ],
  },
};
const ttl: ContractTtlResult = {
  network: "testnet",
  source: "ledger",
  contractId,
  observedLedger: 42,
  entries: [
    {
      kind: "instance",
      status: "active",
      source: "ledger",
      observedLedger: 42,
      liveUntilLedgerSeq: 43,
      remainingLedgers: 1,
    },
    {
      kind: "wasm",
      status: "missing",
      source: "ledger",
      observedLedger: 42,
      unavailableReason: "The RPC did not return this key.",
    },
  ],
};
const activity: LedgerActivity = {
  network: "testnet",
  source: "ledger",
  id: "transaction-42-0",
  hash,
  ledger: 42,
  outcome: "failed",
  failureReason: "Authorization failed.",
  participants: [
    {
      address: walletAddress,
      role: "transaction_source",
      evidence: { kind: "transaction_envelope" },
    },
  ],
};
const ttlNotification: WatchNotification = {
  id: "notification-owner-sub-contract-instance-critical-episode-discord",
  matchId: "match-contract-instance-critical-episode",
  ownerId: "owner-1",
  subscriptionId: "sub-1",
  target: { network: "testnet", kind: "contract", address: contractId },
  source: "ledger",
  ledger: 42,
  reason: "Instance TTL crossed the critical threshold.",
  kind: "ttl_critical",
  entryKind: "instance",
  liveUntilLedgerSeq: 43,
  thresholdDays: 1,
  episodeId: "episode-1",
  destination: { kind: "discord", id: "destination-1" },
};
const failedNotification: WatchNotification = {
  id: "notification-owner-sub-transaction-webhook",
  matchId: "match-transaction-42-0",
  ownerId: "owner-1",
  subscriptionId: "sub-2",
  target: { network: "testnet", kind: "wallet", address: walletAddress },
  source: "ledger",
  ledger: 42,
  reason: "Authorization failed.",
  kind: "transaction_failed",
  activityId: activity.id,
  hash,
  outcome: "failed",
  role: "transaction_source",
  destination: { kind: "webhook", id: "destination-2" },
};

function roundTrip<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

test("event contract preserves precision, complex keys, XDR, partiality and coverage", async () => {
  assert.deepEqual(roundTrip(page), page);
  const result = await queryPublicEvents(
    {
      queryEvents: async (query) => {
        assert.deepEqual(query.range, page.range);
        assert.equal(query.cursor, "incoming-cursor");
        return page;
      },
    },
    {
      network: "testnet",
      contractId,
      range: page.range,
      cursor: "incoming-cursor",
    },
  );
  assert.equal(result, page);
  assert.ok(JSON.stringify(result).includes(largeInteger));
  assert.equal(result.events[0]?.raw.valueXdr, raw.valueXdr);
});

test("event consumer passes historical identity and present or absent spec explicitly", async () => {
  const resolutions: ContractSpecResolution[] = [
    {
      status: "available",
      network: "testnet",
      contractId,
      ledger: 42,
      wasmHash: "b".repeat(64),
      specEntriesXdr: ["AAAAAA=="],
      version: "fixture-v1",
    },
    {
      status: "unavailable",
      network: "testnet",
      contractId,
      ledger: 42,
      reason: "Historical executable unavailable.",
    },
  ];
  for (const resolution of resolutions) {
    assert.deepEqual(roundTrip(resolution), resolution);
    const result = await decodeIndexedEvent(
      raw,
      {
        resolve: async (network, requestedContract, ledger) => {
          assert.deepEqual(
            [network, requestedContract, ledger],
            ["testnet", contractId, 42],
          );
          return resolution;
        },
      },
      {
        decode: (event, spec) => {
          assert.equal(event, raw);
          assert.equal(spec, resolution);
          return decoded;
        },
      },
    );
    assert.equal(result, decoded);
  }
});

test("TTL and failed-transaction notifications serialize with channel references only", async () => {
  assert.deepEqual(roundTrip(ttlNotification), ttlNotification);
  assert.deepEqual(roundTrip(failedNotification), failedNotification);
  assert.equal("hash" in ttlNotification, false);
  assert.equal(failedNotification.hash, hash);
  const delivered: WatchNotification[] = [];
  const sink: AlertSink = {
    deliver: async (notification) => {
      delivered.push(notification);
      return { status: "delivered", deliveredAt: "2026-12-04T18:00:00Z" };
    },
  };
  for (const kind of ["webhook", "telegram", "discord"] as const) {
    const notification: WatchNotification = {
      ...ttlNotification,
      destination: { kind, id: `destination-${kind}` },
    };
    const result = await deliverNotification(notification, {
      webhook: sink,
      telegram: sink,
      discord: sink,
    });
    assert.equal(result.status, "delivered");
    assert.deepEqual(Object.keys(notification.destination).sort(), [
      "id",
      "kind",
    ]);
  }
  assert.equal(delivered.length, 3);
  assert.equal(new Set(delivered.map((item) => item.matchId)).size, 1);
});

test("watch consumer handles contract TTL and wallet activity as separate observations", async () => {
  const entries: WatchlistEntry[] = [
    {
      ownerId: "owner-1",
      target: ttlNotification.target,
      createdAt: "2026-12-04T18:00:00Z",
    },
    {
      ownerId: "owner-1",
      target: failedNotification.target,
      createdAt: "2026-12-04T18:00:00Z",
    },
  ];
  const store: WatchlistStore = {
    save: async (ownerId, target) => ({
      ownerId,
      target,
      createdAt: "2026-12-04T18:00:00Z",
    }),
    list: async (ownerId, network) => {
      assert.deepEqual([ownerId, network], ["owner-1", "testnet"]);
      return entries;
    },
    remove: async () => {},
  };
  const reads: string[] = [];
  const matches = await inspectSavedTargets(
    "owner-1",
    "testnet",
    store,
    {
      read: async (target) => {
        reads.push(target.contractId);
        return ttl;
      },
    },
    {
      readPage: async () => ({
        network: "testnet",
        source: "ledger",
        observedLedger: 42,
        activities: [activity],
        nextCursor: "next-page",
      }),
    },
    {
      match: (observation) =>
        observation.kind === "ttl" ? [ttlNotification] : [failedNotification],
    },
  );
  assert.deepEqual(reads, [contractId]);
  assert.deepEqual(roundTrip(matches), [ttlNotification, failedNotification]);
});

test("phase 2 module imports expose no runtime services or workers", async () => {
  assert.deepEqual(Object.keys(await import("../src/events.ts")), []);
  assert.deepEqual(Object.keys(await import("../src/watch.ts")), []);
});

test("TTL notification contract rejects a wallet target at compile time", () => {
  const walletTarget = {
    network: "testnet",
    kind: "wallet",
    address: walletAddress,
  } as const;
  const walletTtl = { ...ttlNotification, target: walletTarget };
  // @ts-expect-error Wallets have no TTL; only contract targets are accepted.
  const rejected: WatchNotification = walletTtl;
  assert.equal(rejected.target.kind, "wallet");
});
