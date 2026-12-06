// Local G2 acceptance harness, not the M1 renewal API.
import {
  Contract,
  FeeBumpTransaction,
  Keypair,
  Networks,
  Transaction,
  TransactionBuilder,
} from "@stellar/stellar-sdk";

export const G2_SOURCE =
  "GDUEBMWTEKPSDO4QQMEQYH47JO6N332GWVJ6FSBJLNFLKIWBVKESLQUM";
export const G2_CONTRACT =
  "CDVE7W5TOD323CMWTUR6RLUHONQDTZAECUDPPM6SZ2TCFKOPPRQR5ZMZ";
export const VARIAL_SPONSOR =
  "GCEEJRQKKLIR2H6367QOA2CICMMET4VCLVI54UD2D5DB2UAX4XWLTGML";
export interface VarialProbe extends G2Probe {
  paymentMode: "varial";
  feePayer: string;
  sponsorBalance: string;
}
export function validateVarialEnvelope(
  p: VarialProbe,
  innerXdr: string,
  outerXdr: string,
  now = Date.now() / 1000,
) {
  if (p.paymentMode !== "varial" || p.feePayer !== VARIAL_SPONSOR)
    throw new Error("Unexpected sponsor preparation.");
  const inner = validateG2Signature(p, G2_SOURCE, innerXdr, now);
  const expected = TransactionBuilder.buildFeeBumpTransaction(
    VARIAL_SPONSOR,
    "100",
    inner,
    Networks.TESTNET,
  );
  const outer = TransactionBuilder.fromXDR(outerXdr, Networks.TESTNET);
  if (
    !(outer instanceof FeeBumpTransaction) ||
    hex(outer.hash()) !== hex(expected.hash()) ||
    outer.innerTransaction.toXDR() !== inner.toXDR() ||
    BigInt(outer.fee) > 10000000n
  )
    throw new Error("Sponsor changed the reviewed envelope or fee.");
  if (
    !outer.signatures.some((sig) =>
      Keypair.fromPublicKey(VARIAL_SPONSOR).verify(outer.hash(), sig.signature),
    )
  )
    throw new Error("Missing valid Varial sponsor signature.");
  return outer;
}
export interface G2Probe {
  sponsorshipBlocked?: boolean;
  network: string;
  source: string;
  contractId: string;
  extendTo: number;
  observedLedger: number;
  liveUntilBefore: number;
  simulationLedger: number;
  feeStroops: string;
  resourceFeeStroops: string;
  unsignedXdr: string;
  transactionHash: string;
  expiresAt: number;
  account: { signers: { key: string; weight: number }[]; threshold: number };
}
export function hex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
export function validateG2Probe(
  p: G2Probe,
  address: string,
  now = Date.now() / 1000,
) {
  if (p.sponsorshipBlocked)
    throw new Error(
      "Cavos rejected TTL sponsorship: Transaction not eligible for sponsorship. Refreshing the XDR will not resolve this rejection. Provider support must be confirmed before another attempt.",
    );
  if (
    p.network !== "testnet" ||
    p.source !== G2_SOURCE ||
    address !== G2_SOURCE ||
    p.contractId !== G2_CONTRACT
  )
    throw new Error(
      "This probe is restricted to the reviewed Testnet account and contract.",
    );
  const tx = TransactionBuilder.fromXDR(p.unsignedXdr, Networks.TESTNET);
  if (
    !(tx instanceof Transaction) ||
    tx.source !== address ||
    tx.signatures.length ||
    tx.operations.length !== 1
  )
    throw new Error("Unexpected probe envelope.");
  const op = tx.operations[0];
  if (
    !op ||
    op.type !== "extendFootprintTtl" ||
    op.source ||
    op.extendTo !== 518400 ||
    p.extendTo !== 518400
  )
    throw new Error("Unexpected TTL operation.");
  const body = tx.tx;
  if (!("ext" in body) || body.ext.type !== "sorobanData")
    throw new Error("Missing Soroban resources.");
  const fp = body.ext.value.resources.footprint;
  if (
    fp.readWrite.length ||
    fp.readOnly.length !== 1 ||
    fp.readOnly[0]?.toXDR("base64") !==
      new Contract(G2_CONTRACT).getFootprint().toXDR("base64")
  )
    throw new Error("Unexpected TTL footprint.");
  if (
    !tx.timeBounds ||
    Number(tx.timeBounds.maxTime) !== p.expiresAt ||
    p.expiresAt <= now + 30 ||
    p.expiresAt > now + 1800
  )
    throw new Error(
      "Probe expired or has invalid time bounds. Ask to prepare it again.",
    );
  if (
    tx.fee !== p.feeStroops ||
    BigInt(tx.fee) > 10000000n ||
    BigInt(tx.fee) <= 100n ||
    hex(tx.hash()) !== p.transactionHash
  )
    throw new Error("Probe fee or hash does not match the preparation.");
  return tx;
}
export function validateG2Signature(
  p: G2Probe,
  address: string,
  signedXdr: string,
  now = Date.now() / 1000,
) {
  const expected = validateG2Probe(p, address, now);
  const signed = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
  if (
    !(signed instanceof Transaction) ||
    hex(signed.hash()) !== hex(expected.hash())
  )
    throw new Error("The signer changed the prepared transaction.");
  let weight = 0;
  for (const signer of p.account.signers) {
    if (
      signer.weight > 0 &&
      signed.signatures.some((sig) =>
        Keypair.fromPublicKey(signer.key).verify(signed.hash(), sig.signature),
      )
    )
      weight += signer.weight;
  }
  if (weight < Math.max(1, p.account.threshold))
    throw new Error("Signature does not meet the observed account threshold.");
  return signed;
}
