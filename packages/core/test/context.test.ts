import assert from "node:assert/strict";
import test from "node:test";
import { Networks } from "@stellar/stellar-sdk";
import { createPulseContext } from "../src/index.ts";

test("network context preserves the injected RPC and maps passphrases", () => {
  const rpc = {
    getLedgerEntries: async () => ({ entries: [], latestLedger: 1 }),
    getLedgers: async () => ({
      ledgers: [],
      latestLedger: 1,
      latestLedgerCloseTime: 0,
      oldestLedger: 1,
      oldestLedgerCloseTime: 0,
      cursor: "",
    }),
  };
  const testnet = createPulseContext("testnet", rpc);
  const mainnet = createPulseContext("mainnet", rpc);
  assert.equal(testnet.rpc, rpc);
  assert.equal(mainnet.rpc, rpc);
  assert.equal(testnet.networkPassphrase, Networks.TESTNET);
  assert.equal(mainnet.networkPassphrase, Networks.PUBLIC);
});
