import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  Account,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  Transaction,
} from "@stellar/stellar-sdk";
import {
  G2_SOURCE,
  VARIAL_SPONSOR,
  validateVarialEnvelope,
  type VarialProbe,
  hex,
  validateG2Probe,
  validateG2Signature,
  type G2Probe,
} from "../apps/web/app/g2-probe.ts";

const fixture: G2Probe = JSON.parse(
  readFileSync(
    new URL("../docs/evidence/g2-testnet-preparation.json", import.meta.url),
    "utf8",
  ),
);
// Normalize older preparation hash only in this controlled fixture test.
fixture.transactionHash = hex(
  TransactionBuilder.fromXDR(fixture.unsignedXdr, Networks.TESTNET).hash(),
);
const now = fixture.expiresAt - 600;
test("Varial fee bump rejects unsigned, wrong signer, changed payer, fee and network", () => {
  const signer = Keypair.random();
  const inner = TransactionBuilder.fromXDR(
    fixture.unsignedXdr,
    Networks.TESTNET,
  ) as Transaction;
  inner.sign(signer);
  const p: VarialProbe = {
    ...fixture,
    paymentMode: "varial",
    feePayer: VARIAL_SPONSOR,
    sponsorBalance: "10",
    account: {
      signers: [{ key: signer.publicKey(), weight: 1 }],
      threshold: 1,
    },
  };
  const bump = TransactionBuilder.buildFeeBumpTransaction(
    VARIAL_SPONSOR,
    "100",
    inner,
    Networks.TESTNET,
  );
  assert.throws(
    () => validateVarialEnvelope(p, inner.toXDR(), bump.toXDR(), now),
    /Missing valid Varial/,
  );
  bump.sign(signer);
  assert.throws(
    () => validateVarialEnvelope(p, inner.toXDR(), bump.toXDR(), now),
    /Missing valid Varial/,
  );
  for (const altered of [
    TransactionBuilder.buildFeeBumpTransaction(
      signer.publicKey(),
      "100",
      inner,
      Networks.TESTNET,
    ),
    TransactionBuilder.buildFeeBumpTransaction(
      VARIAL_SPONSOR,
      "200",
      inner,
      Networks.TESTNET,
    ),
  ])
    assert.throws(
      () => validateVarialEnvelope(p, inner.toXDR(), altered.toXDR(), now),
      /changed the reviewed/,
    );
  assert.throws(() =>
    validateVarialEnvelope(
      { ...p, network: "mainnet" },
      inner.toXDR(),
      bump.toXDR(),
      now,
    ),
  );
  assert.throws(() =>
    validateVarialEnvelope(
      { ...p, feePayer: signer.publicKey() },
      inner.toXDR(),
      bump.toXDR(),
      now,
    ),
  );
});
test("known sponsorship rejection takes precedence over expiration", () => {
  assert.throws(
    () =>
      validateG2Probe(
        { ...fixture, sponsorshipBlocked: true },
        G2_SOURCE,
        fixture.expiresAt + 60,
      ),
    /Cavos rejected TTL sponsorship/,
  );
});
test("reviewed unsigned TTL preparation validates", () => {
  assert.equal(
    validateG2Probe(fixture, G2_SOURCE, now).operations[0]?.type,
    "extendFootprintTtl",
  );
});
test("wrong account, Mainnet label and expired preparation cannot reach signing", () => {
  assert.throws(() =>
    validateG2Probe(fixture, Keypair.random().publicKey(), now),
  );
  assert.throws(() =>
    validateG2Probe({ ...fixture, network: "mainnet" }, G2_SOURCE, now),
  );
  assert.throws(() => validateG2Probe(fixture, G2_SOURCE, fixture.expiresAt));
});
test("altered body, hash and excessive fees cannot reach signing", () => {
  const original = TransactionBuilder.fromXDR(
    fixture.unsignedXdr,
    Networks.TESTNET,
  ) as Transaction;
  const tx = TransactionBuilder.cloneFrom(original, {
    fee: "10000001",
  }).build();
  assert.throws(() =>
    validateG2Probe(
      {
        ...fixture,
        unsignedXdr: tx.toXDR(),
        feeStroops: tx.fee,
        transactionHash: hex(tx.hash()),
      },
      G2_SOURCE,
      now,
    ),
  );
  assert.throws(() =>
    validateG2Probe(
      { ...fixture, transactionHash: "0".repeat(64) },
      G2_SOURCE,
      now,
    ),
  );
});
test("unsigned envelope cannot be submitted as a signed transaction", () => {
  assert.throws(() =>
    validateG2Signature(fixture, G2_SOURCE, fixture.unsignedXdr, now),
  );
});
test("cryptographic verification accepts a controlled signer and rejects another", () => {
  const signer = Keypair.random();
  const tx = TransactionBuilder.fromXDR(
    fixture.unsignedXdr,
    Networks.TESTNET,
  ) as Transaction;
  tx.sign(signer);
  const controlled = {
    ...fixture,
    account: {
      signers: [{ key: signer.publicKey(), weight: 1 }],
      threshold: 1,
    },
  };
  assert.equal(
    hex(validateG2Signature(controlled, G2_SOURCE, tx.toXDR(), now).hash()),
    fixture.transactionHash,
  );
  assert.throws(() => validateG2Signature(fixture, G2_SOURCE, tx.toXDR(), now));
  assert.throws(() =>
    validateG2Signature(
      { ...controlled, account: { ...controlled.account, threshold: 2 } },
      G2_SOURCE,
      tx.toXDR(),
      now,
    ),
  );
});
test("signed transaction with changed sequence is rejected even with a valid signature", () => {
  const signer = Keypair.random();
  const original = TransactionBuilder.fromXDR(
    fixture.unsignedXdr,
    Networks.TESTNET,
  ) as Transaction;
  const tx = new TransactionBuilder(new Account(G2_SOURCE, original.sequence), {
    fee: original.fee,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.extendFootprintTtl({ extendTo: 518400 }))
    .setTimeout(600)
    .build();
  tx.sign(signer);
  const controlled = {
    ...fixture,
    account: {
      signers: [{ key: signer.publicKey(), weight: 1 }],
      threshold: 1,
    },
  };
  assert.throws(() =>
    validateG2Signature(controlled, G2_SOURCE, tx.toXDR(), now),
  );
});
