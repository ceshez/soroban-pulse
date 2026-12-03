import { rpc } from "@stellar/stellar-sdk";
import type { PulseNetwork } from "@pulse/core";

export function createRpcForNetwork(network: PulseNetwork): rpc.Server {
  const endpoint =
    network === "testnet"
      ? (process.env.STELLAR_TESTNET_RPC_URL ??
        "https://soroban-testnet.stellar.org")
      : process.env.STELLAR_MAINNET_RPC_URL;
  if (!endpoint)
    throw new Error(`RPC endpoint is not configured for ${network}.`);
  return new rpc.Server(endpoint);
}
