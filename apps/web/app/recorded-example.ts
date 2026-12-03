import type { ContractTtlResult } from "@pulse/core";

// Captured from soroban-testnet.stellar.org on 2026-12-02; never refreshed or signed.
export const recordedExample: ContractTtlResult = {
  network: "testnet",
  source: "ledger",
  contractId: "CDVSGPL3HFBGJ6ZEYQUAVE3OH3XE2ZE5ZT2GWPA3LKOYVD4UBPQJ2VHB",
  observedLedger: 6049719,
  cadenceSeconds: 5,
  cadenceSource: "two_recent_ledgers",
  entries: [
    {
      kind: "instance",
      status: "expired",
      source: "ledger",
      observedLedger: 6049719,
      liveUntilLedgerSeq: 0,
      remainingLedgers: 0,
      estimatedDays: 0,
      risk: "At risk",
    },
    {
      kind: "wasm",
      status: "expired",
      source: "ledger",
      observedLedger: 6049719,
      liveUntilLedgerSeq: 0,
      remainingLedgers: 0,
      estimatedDays: 0,
      risk: "At risk",
    },
  ],
};
