import { Networks, type rpc } from "@stellar/stellar-sdk";

export type PulseNetwork = "testnet" | "mainnet";
export type PulseRpc = Pick<rpc.Server, "getLedgerEntries" | "getLedgers">;

export interface PulseContext {
  readonly network: PulseNetwork;
  readonly networkPassphrase: string;
  readonly rpc: PulseRpc;
}

export function createPulseContext(
  network: PulseNetwork,
  rpcClient: PulseRpc,
): PulseContext {
  return {
    network,
    networkPassphrase:
      network === "testnet" ? Networks.TESTNET : Networks.PUBLIC,
    rpc: rpcClient,
  };
}
