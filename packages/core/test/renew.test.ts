import assert from "node:assert/strict";
import test from "node:test";
import {
  Account,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import {
  buildExtendTtlTx,
  RenewError,
  submitExtendTtl,
  type RenewContext,
  type RenewRpc,
} from "../src/index.ts";

const signer = Keypair.random();

function prepared(network = Networks.TESTNET, op = "extend") {
  const tx = new TransactionBuilder(new Account(signer.publicKey(), "10"), {
    fee: "100",
    networkPassphrase: network,
  })
    .addOperation(
      op === "extend"
        ? Operation.extendFootprintTtl({ extendTo: 518400 })
        : Operation.bumpSequence({ bumpTo: "20" }),
    )
    .setTimeout(300)
    .build();
  return { tx, hash: Buffer.from(tx.hash()).toString("hex") };
}

function context(rpc: Partial<RenewRpc> = {}): RenewContext {
  return {
    network: "testnet",
    networkPassphrase: Networks.TESTNET,
    rpc: rpc as RenewRpc,
  };
}

const fast = { attempts: 2, intervalMs: 1 };

test("submits the signed preparation and reports the confirmed ledger", async () => {
  const { tx, hash } = prepared();
  tx.sign(signer);
  let sent = 0;
  const result = await submitExtendTtl(
    context({
      sendTransaction: async () => {
        sent++;
        return { status: "PENDING", hash } as never;
      },
      getTransaction: async () => ({ status: "SUCCESS", ledger: 42 }) as never,
    }),
    {
      signedXdr: tx.toXDR(),
      preparationHash: hash,
      sourceAccount: signer.publicKey(),
    },
    fast,
  );
  assert.equal(sent, 1);
  assert.deepEqual(result, {
    network: "testnet",
    hash,
    status: "SUCCESS",
    ledger: 42,
  });
});

test("rejects envelopes that differ from the preparation", async () => {
  const original = prepared();
  const other = prepared(Networks.TESTNET, "bump");
  other.tx.sign(signer);
  await assert.rejects(
    submitExtendTtl(
      context(),
      {
        signedXdr: other.tx.toXDR(),
        preparationHash: original.hash,
        sourceAccount: signer.publicKey(),
      },
      fast,
    ),
    (e: unknown) =>
      e instanceof RenewError && e.code === "preparation_mismatch",
  );
});

test("rejects an envelope prepared for another network", async () => {
  const { tx, hash } = prepared(Networks.PUBLIC);
  tx.sign(signer);
  await assert.rejects(
    submitExtendTtl(
      context(),
      {
        signedXdr: tx.toXDR(),
        preparationHash: hash,
        sourceAccount: signer.publicKey(),
      },
      fast,
    ),
    (e: unknown) =>
      e instanceof RenewError && e.code === "preparation_mismatch",
  );
});

test("rejects an unsigned envelope without sending it", async () => {
  const { tx, hash } = prepared();
  let sent = false;
  await assert.rejects(
    submitExtendTtl(
      context({
        sendTransaction: async () => {
          sent = true;
          return {} as never;
        },
      }),
      {
        signedXdr: tx.toXDR(),
        preparationHash: hash,
        sourceAccount: signer.publicKey(),
      },
      fast,
    ),
    (e: unknown) => e instanceof RenewError && e.code === "invalid_signed_xdr",
  );
  assert.equal(sent, false);
});

test("validates duration and account before reading the ledger", async () => {
  const contractId = "CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA";
  await assert.rejects(
    buildExtendTtlTx(context(), {
      contractId,
      sourceAccount: signer.publicKey(),
      durationDays: 45,
    }),
    (e: unknown) => e instanceof RenewError && e.code === "invalid_duration",
  );
  await assert.rejects(
    buildExtendTtlTx(context(), {
      contractId,
      sourceAccount: "GBAD",
      durationDays: 30,
    }),
    (e: unknown) => e instanceof RenewError && e.code === "invalid_account",
  );
});
