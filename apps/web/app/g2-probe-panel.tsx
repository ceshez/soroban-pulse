"use client";
import { useState } from "react";
import G2VarialPanel from "./g2-varial-panel";
import { useCavos } from "@cavos/kit/react";
import { StellarRelayer } from "@cavos/kit/stellar";
import { Networks, TransactionBuilder } from "@stellar/stellar-sdk";
import {
  hex,
  validateG2Probe,
  validateG2Signature,
  type G2Probe,
} from "./g2-probe";

export default function G2ProbePanel() {
  const { wallet, address } = useCavos();
  const [probe, setProbe] = useState<G2Probe | null>(null);
  const [signedXdr, setSignedXdr] = useState("");
  const [feePayer, setFeePayer] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [message, setMessage] = useState("");
  const [hash, setHash] = useState("");
  const [outerFee, setOuterFee] = useState("");
  const stellar = wallet?.chain === "stellar" ? wallet : null;
  function relayer() {
    const appId = process.env.NEXT_PUBLIC_CAVOS_APP_ID;
    if (
      !appId ||
      process.env.NEXT_PUBLIC_CAVOS_ENVIRONMENT !== "development" ||
      !["localhost", "127.0.0.1"].includes(window.location.hostname)
    )
      throw new Error(
        "This compatibility probe is only available locally in development.",
      );
    return new StellarRelayer({
      baseUrl: "https://cavos.xyz",
      appId,
      environment: "development",
      network: "stellar-testnet",
    });
  }
  async function run(action: "load" | "sign" | "submit") {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (
        !stellar ||
        stellar.network !== "stellar-testnet" ||
        stellar.status !== "ready" ||
        !address
      )
        throw new Error("Connect the activated Testnet account first.");
      const sponsor = relayer();
      if (action === "load") {
        setProbe(null);
        setSignedXdr("");
        setFeePayer("");
        setOuterFee("");
        const response = await fetch("/g2-testnet-preparation.json", {
          cache: "no-store",
        });
        if (!response.ok)
          throw new Error("The local preparation is unavailable.");
        const preparation: G2Probe = await response.json();
        const tx = validateG2Probe(preparation, address);
        const payer = await sponsor.getSource();
        if (payer === address)
          throw new Error("The sponsor must be different from the user.");
        const bump = TransactionBuilder.buildFeeBumpTransaction(
          payer,
          "100",
          tx,
          Networks.TESTNET,
        );
        if (BigInt(bump.fee) > 10000000n)
          throw new Error("Sponsor fee exceeds 1 test XLM.");
        setProbe(preparation);
        setFeePayer(payer);
        setOuterFee(bump.fee);
        setMessage("Prepared. No signature or submission has been requested.");
      } else {
        if (!probe || !feePayer) throw new Error("Load the preparation first.");
        validateG2Probe(probe, address);
        if (action === "sign") {
          setSignedXdr("");
          const signed = await stellar.signXdr(probe.unsignedXdr);
          validateG2Signature(probe, address, signed);
          setSignedXdr(signed);
          setMessage(
            "Signature verified against the observed account signer. Transaction unchanged. Not submitted.",
          );
        } else {
          if (attempted)
            throw new Error(
              "Submission already attempted. Check the displayed hash before any retry.",
            );
          const signed = validateG2Signature(probe, address, signedXdr);
          if ((await sponsor.getSource()) !== feePayer)
            throw new Error(
              "Sponsor changed. Load and review a new preparation.",
            );
          const bump = TransactionBuilder.buildFeeBumpTransaction(
            feePayer,
            "100",
            signed,
            Networks.TESTNET,
          );
          if (bump.fee !== outerFee || BigInt(bump.fee) > 10000000n)
            throw new Error("Sponsor fee changed.");
          const expectedHash = hex(bump.hash());
          setHash(expectedHash);
          setAttempted(true);
          const returnedHash = await sponsor.submit("soroban", bump.toXDR());
          if (
            returnedHash !== expectedHash &&
            returnedHash !== probe.transactionHash
          )
            throw new Error(
              "Relayer returned a different hash. Preserve this result for investigation.",
            );
          setHash(returnedHash);
          setMessage(
            "Relayer accepted the request. Independent network confirmation and TTL reread are still required.",
          );
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Compatibility probe failed.",
      );
    } finally {
      setBusy(false);
    }
  }
  const xlm = (stroops: string) => (Number(stroops) / 1e7).toFixed(7);
  return (
    <div style={{ clear: "both", overflowWrap: "anywhere" }}>
      <h2>TTL compatibility · Testnet only</h2>
      <p>
        Manual G2 probe. No paid fallback. Sponsorship remains unverified until
        confirmed on-chain.
      </p>
      <button disabled={busy || attempted} onClick={() => run("load")}>
        Load TTL preparation (read only)
      </button>
      {probe && (
        <>
          <p>Contract: {probe.contractId}</p>
          <p>
            Instance only · extendTo {probe.extendTo} ledgers from execution.
            Previous live-until: {probe.liveUntilBefore}. Simulation ledger:{" "}
            {probe.simulationLedger}.
          </p>
          <p>
            Inner fee: {xlm(probe.feeStroops)} test XLM. Sponsor envelope
            maximum: {outerFee ? xlm(outerFee) : "Unavailable"} test XLM.
            Expected user fee: 0 XLM if accepted.
          </p>
          <p>Fee payer: {feePayer}</p>
          <p>
            Expires: {new Date(probe.expiresAt * 1000).toLocaleTimeString()}
          </p>
          <button
            disabled={busy || attempted || !!signedXdr}
            onClick={() => run("sign")}
          >
            1. Sign TTL probe (no submission)
          </button>
          <button
            disabled={busy || attempted || !signedXdr}
            onClick={() => run("submit")}
          >
            2. Request sponsorship and submit Testnet
          </button>
        </>
      )}
      <p role="status" style={{ clear: "both" }}>
        {busy ? "Working…" : message}
      </p>
      {hash && <p>Submission hash (check before retry): {hash}</p>}
      <G2VarialPanel />
    </div>
  );
}
