import { Asset, Networks, rpc } from "@stellar/stellar-sdk";
import { checkContractTtl, createPulseContext } from "../packages/core/dist/index.js";

const endpoints = {
  testnet: process.env.STELLAR_TESTNET_RPC_URL ?? "https://soroban-testnet.stellar.org",
  mainnet: process.env.STELLAR_MAINNET_RPC_URL ?? "https://stellar.api.onfinality.io/public",
};

for (const [network, passphrase] of [
  ["testnet", Networks.TESTNET],
  ["mainnet", Networks.PUBLIC],
]) {
  const contractId = Asset.native().contractId(passphrase);
  const result = await checkContractTtl(
    createPulseContext(network, new rpc.Server(endpoints[network])),
    contractId,
  );
  console.log(JSON.stringify(result));
}
