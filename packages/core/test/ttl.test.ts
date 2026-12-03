import assert from "node:assert/strict";
import test from "node:test";
import { StrKey, xdr, type rpc } from "@stellar/stellar-sdk";
import {
  checkContractTtl,
  createPulseContext,
  InvalidContractIdError,
  type PulseRpc,
} from "../src/index.ts";

const contractId = StrKey.encodeContract(Buffer.alloc(32, 7));
const codeHash = new xdr.Hash(Buffer.alloc(32, 3));

function fakeEntry(
  type: "contractData" | "contractCode",
  liveUntilLedgerSeq?: number,
  executable: "wasm" | "sac" = "wasm",
): rpc.Api.LedgerEntryResult {
  const val =
    type === "contractData"
      ? {
          type: "contractData",
          value: {
            val: {
              type: "scvContractInstance",
              value: {
                executable:
                  executable === "sac"
                    ? { type: "contractExecutableStellarAsset" }
                    : { type: "contractExecutableWasm", wasmHash: codeHash },
              },
            },
          },
        }
      : { type: "contractCode" };
  return {
    key: { type },
    val,
    ...(liveUntilLedgerSeq === undefined ? {} : { liveUntilLedgerSeq }),
  } as unknown as rpc.Api.LedgerEntryResult;
}

function fixture({
  instanceTtl = 1200,
  codeTtl = 1500,
  codeLedger = 1000,
  executable = "wasm",
  missingInstance = false,
  missingCode = false,
  cadence = true,
}: {
  instanceTtl?: number;
  codeTtl?: number;
  codeLedger?: number;
  executable?: "wasm" | "sac";
  missingInstance?: boolean;
  missingCode?: boolean;
  cadence?: boolean;
} = {}): PulseRpc {
  return {
    async getLedgerEntries(key) {
      if (key.type === "contractData")
        return {
          latestLedger: 1000,
          entries: missingInstance
            ? []
            : [fakeEntry("contractData", instanceTtl, executable)],
        };
      return {
        latestLedger: codeLedger,
        entries: missingCode ? [] : [fakeEntry("contractCode", codeTtl)],
      };
    },
    async getLedgers() {
      if (!cadence) throw new Error("ledger history unavailable");
      return {
        ledgers: [
          { sequence: 999, ledgerCloseTime: "2026-12-02T00:00:00Z" },
          { sequence: 1000, ledgerCloseTime: "2026-12-02T00:00:05Z" },
        ],
      } as rpc.Api.GetLedgersResponse;
    },
  } as PulseRpc;
}

test("last live ledger is inclusive and zero future ledgers remain", async () => {
  const result = await checkContractTtl(
    createPulseContext("testnet", fixture({ instanceTtl: 1000 })),
    contractId,
  );
  assert.equal(result.entries[0].status, "active");
  assert.equal(result.entries[0].remainingLedgers, 0);
  assert.equal(result.entries[0].estimatedDays, 0);
  assert.equal(result.entries[0].risk, "At risk");
});

test("seven days is at risk, while disparate WASM TTL keeps its own ledger", async () => {
  const sevenDays = (7 * 86400) / 5;
  const result = await checkContractTtl(
    createPulseContext(
      "mainnet",
      fixture({
        instanceTtl: 1000 + sevenDays,
        codeTtl: 200000,
        codeLedger: 1003,
      }),
    ),
    contractId,
  );
  assert.equal(result.entries[0].estimatedDays, 7);
  assert.equal(result.entries[0].risk, "At risk");
  assert.equal(result.entries[1].observedLedger, 1003);
  assert.equal(result.entries[1].remainingLedgers, 198997);
  assert.equal(result.entries[1].risk, "Healthy");
});

test("SAC has no separate WASM entry", async () => {
  const result = await checkContractTtl(
    createPulseContext("testnet", fixture({ executable: "sac" })),
    contractId,
  );
  assert.equal(result.entries[1].status, "not_applicable");
});

test("missing keys do not imply archival", async () => {
  const noInstance = await checkContractTtl(
    createPulseContext("testnet", fixture({ missingInstance: true })),
    contractId,
  );
  assert.equal(noInstance.entries[0].status, "missing");
  assert.match(
    noInstance.entries[0].unavailableReason ?? "",
    /archival is not proven/,
  );
  assert.equal(noInstance.entries[1].status, "unknown");
  const noCode = await checkContractTtl(
    createPulseContext("testnet", fixture({ missingCode: true })),
    contractId,
  );
  assert.equal(noCode.entries[1].status, "missing");
});

test("missing cadence leaves days unavailable but preserves ledger counts", async () => {
  const result = await checkContractTtl(
    createPulseContext("testnet", fixture({ cadence: false })),
    contractId,
  );
  assert.equal(result.entries[0].remainingLedgers, 200);
  assert.equal(result.entries[0].estimatedDays, undefined);
  assert.match(
    result.entries[0].unavailableReason ?? "",
    /cadence is unavailable/,
  );
});

test("invalid contract IDs fail before RPC", async () => {
  await assert.rejects(
    checkContractTtl(createPulseContext("testnet", fixture()), "GAAAA"),
    InvalidContractIdError,
  );
});
