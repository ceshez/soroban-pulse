import {
  Account,
  Address,
  Contract,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  rpc,
} from "@stellar/stellar-sdk";
import { simulateEnvelope } from "../packages/core/dist/index.js";
const source = StrKey.encodeEd25519PublicKey(new Uint8Array(32).fill(1));
const from = StrKey.encodeEd25519PublicKey(new Uint8Array(32).fill(2));
const contract = new Contract(
  "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
);
const envelope = new TransactionBuilder(new Account(source, "0"), {
  fee: "100",
  networkPassphrase: Networks.TESTNET,
})
  .addOperation(
    contract.call(
      "transfer",
      new Address(from).toScVal(),
      new Address(source).toScVal(),
      nativeToScVal(1n, { type: "i128" }),
    ),
  )
  .setTimeout(0)
  .build()
  .toXDR();
const result = await simulateEnvelope(
  "testnet",
  new rpc.Server("https://soroban-testnet.stellar.org"),
  envelope,
);
console.log(
  JSON.stringify({
    envelope,
    outcome: result.outcome,
    ledger: result.observedLedger,
    error: result.error,
    explanation: result.explanation,
  }),
);
