import test from "node:test";
import assert from "node:assert/strict";
import {
  Account,
  Networks,
  TransactionBuilder,
  Operation,
  StrKey,
} from "@stellar/stellar-sdk";
import {
  inspectEnvelope,
  encodeEnvelope,
  simulateEnvelope,
  explainSimulationError,
  DebugInputError,
} from "../src/index.ts";
const account = StrKey.encodeEd25519PublicKey(new Uint8Array(32).fill(1));
const envelope = new TransactionBuilder(new Account(account, "0"), {
  fee: "100",
  networkPassphrase: Networks.TESTNET,
})
  .addOperation(Operation.manageData({ name: "test", value: "fixture" }))
  .setTimeout(30)
  .build()
  .toXDR();
test("envelope JSON round trip preserves bytes", () =>
  assert.equal(
    encodeEnvelope(JSON.stringify(inspectEnvelope(envelope))),
    envelope,
  ));
test("malformed XDR and schema JSON reject", () => {
  assert.throws(() => inspectEnvelope("broken"), DebugInputError);
  assert.throws(() => encodeEnvelope("{}"), DebugInputError);
});
test("unsupported operation never calls RPC", async () => {
  let called = false;
  await assert.rejects(
    simulateEnvelope(
      "testnet",
      {
        simulateTransaction: async () => {
          called = true;
          throw new Error("should not call");
        },
      },
      envelope,
    ),
    DebugInputError,
  );
  assert.equal(called, false);
});
test("auth and budget diagnostics give distinct next actions", () => {
  assert.match(
    explainSimulationError("HostError Auth InvalidAction"),
    /Authorization/,
  );
  assert.match(explainSimulationError("budget limit"), /resource limit/);
});
