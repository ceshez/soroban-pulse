import { StrKey, xdr } from "@stellar/stellar-sdk";

export const contractId = StrKey.encodeContract(Buffer.alloc(32, 7));
export const sensitiveSentinel = "never-print-provider-credential";

export function fixtureRpc(scenario = "disparate") {
  return {
    async getLedgerEntries(key) {
      if (scenario === "rpc_error") {
        throw new Error(
          `https://user:${sensitiveSentinel}@provider.invalid/rpc`,
        );
      }
      const instance = key.type === "contractData";
      const ledger = instance ? 1000 : 1003;
      if (scenario === "missing" && instance)
        return { latestLedger: ledger, entries: [] };
      return {
        latestLedger: ledger,
        entries: [
          {
            key: { type: instance ? "contractData" : "contractCode" },
            liveUntilLedgerSeq:
              ledger +
              (scenario === "at_risk" ? 120960 : instance ? 120961 : 17280),
            val: instance
              ? {
                  type: "contractData",
                  value: {
                    val: {
                      type: "scvContractInstance",
                      value: {
                        executable:
                          scenario === "sac"
                            ? { type: "contractExecutableStellarAsset" }
                            : {
                                type: "contractExecutableWasm",
                                wasmHash: new xdr.Hash(Buffer.alloc(32, 3)),
                              },
                      },
                    },
                  },
                }
              : { type: "contractCode" },
          },
        ],
      };
    },
    async getLedgers() {
      if (scenario === "no_cadence") throw new Error("History unavailable");
      return {
        ledgers: [
          { sequence: 999, ledgerCloseTime: "2026-12-02T00:00:00Z" },
          { sequence: 1000, ledgerCloseTime: "2026-12-02T00:00:05Z" },
        ],
      };
    },
  };
}
