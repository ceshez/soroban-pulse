"use client";
import { useRef, useState } from "react";
import { useCavos } from "@cavos/kit/react";
import { Networks, TransactionBuilder } from "@stellar/stellar-sdk";
import {
  G2_SOURCE,
  VARIAL_SPONSOR,
  hex,
  validateG2Probe,
  validateG2Signature,
  validateVarialEnvelope,
  type VarialProbe,
} from "./g2-probe";

const attemptKey = "pulse:g2:varial:testnet:attempt";
async function rpc(method: string, params: Record<string, unknown>) {
  const response = await fetch("https://soroban-testnet.stellar.org", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(25000),
  });
  const body = await response.json();
  if (!response.ok || body.error)
    throw new Error(JSON.stringify(body.error ?? body));
  return body.result;
}

export default function G2VarialPanel() {
  const { wallet, address } = useCavos();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [probe, setProbe] = useState<VarialProbe | null>(null);
  const [inner, setInner] = useState("");
  const [outer, setOuter] = useState("");
  const [fee, setFee] = useState("");
  const [hash, setHash] = useState("");
  const [message, setMessage] = useState("");

  async function run(action: "load" | "inner" | "outer" | "submit" | "check") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      if (
        process.env.NEXT_PUBLIC_CAVOS_ENVIRONMENT !== "development" ||
        !["localhost", "127.0.0.1"].includes(window.location.hostname)
      )
        throw new Error("Local development diagnostic only.");
      const prior = localStorage.getItem(attemptKey);
      if (prior) setHash(prior);
      if (action === "check") {
        if (!prior) throw new Error("No recorded submission attempt.");
        const result = await rpc("getTransaction", { hash: prior });
        setMessage(
          `Network status: ${result.status}. Ledger: ${result.ledger ?? "Unavailable"}. Independent TTL reread is required. Do not retry a pending or unknown result.`,
        );
        return;
      }
      if (prior)
        throw new Error(
          "Submission already attempted. Check its hash before preparing any retry.",
        );
      if (
        wallet?.chain !== "stellar" ||
        wallet.network !== "stellar-testnet" ||
        wallet.status !== "ready" ||
        address !== G2_SOURCE
      )
        throw new Error(
          "Connect the reviewed, activated Cavos Testnet account.",
        );
      if (action === "load") {
        setProbe(null);
        setInner("");
        setOuter("");
        setFee("");
        const response = await fetch("/g2-varial-preparation.json", {
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Varial preparation unavailable.");
        const p: VarialProbe = await response.json();
        if (p.paymentMode !== "varial" || p.feePayer !== VARIAL_SPONSOR)
          throw new Error("Unexpected payment mode or sponsor.");
        const tx = validateG2Probe(p, address);
        const bump = TransactionBuilder.buildFeeBumpTransaction(
          VARIAL_SPONSOR,
          "100",
          tx,
          Networks.TESTNET,
        );
        if (BigInt(bump.fee) > 10000000n)
          throw new Error("Fee exceeds 1 test XLM ceiling.");
        setProbe(p);
        setFee(bump.fee);
        setMessage(
          "Review the fee paid by your Varial account before signing.",
        );
        return;
      }
      if (!probe)
        throw new Error("Load the separate Varial preparation first.");
      const tx = validateG2Probe(probe, address);
      // Public read only; reject account changes before requesting a signature or sending.
      const accounts = await Promise.all(
        [G2_SOURCE, VARIAL_SPONSOR].map(async (key) => {
          const response = await fetch(
            `https://horizon-testnet.stellar.org/accounts/${key}`,
            { cache: "no-store", signal: AbortSignal.timeout(25000) },
          );
          if (!response.ok)
            throw new Error("Account verification unavailable.");
          return response.json();
        }),
      );
      const [source, sponsor] = accounts;
      if (BigInt(source.sequence) + 1n !== BigInt(tx.sequence))
        throw new Error("Source sequence changed. Prepare a new probe.");
      if (
        sponsor.signers.length !== 1 ||
        sponsor.signers[0].key !== VARIAL_SPONSOR ||
        sponsor.signers[0].weight <
          Math.max(1, sponsor.thresholds.low_threshold)
      )
        throw new Error("Sponsor signers changed; review required.");
      if (action === "inner") {
        setInner("");
        setOuter("");
        const signed = await wallet.signXdr(probe.unsignedXdr);
        validateG2Signature(probe, address, signed);
        setInner(signed);
        setMessage(
          "Cavos signature verified. Not submitted. Next: Varial fee authorization.",
        );
      } else if (action === "outer") {
        setOuter("");
        const signed = validateG2Signature(probe, address, inner);
        const { VarialModule } =
          await import("@creit.tech/stellar-wallets-kit/modules/freighter");
        const varial = new VarialModule();
        if ((await varial.getNetwork()).networkPassphrase !== Networks.TESTNET)
          throw new Error("Select Testnet in Varial first.");
        if ((await varial.getAddress({})).address !== VARIAL_SPONSOR)
          throw new Error("Select the reviewed sponsor account in Varial.");
        const bump = TransactionBuilder.buildFeeBumpTransaction(
          VARIAL_SPONSOR,
          "100",
          signed,
          Networks.TESTNET,
        );
        if (bump.fee !== fee) throw new Error("Reviewed fee changed.");
        const result = await varial.signTransaction(bump.toXDR(), {
          address: VARIAL_SPONSOR,
          networkPassphrase: Networks.TESTNET,
        });
        validateVarialEnvelope(probe, inner, result.signedTxXdr);
        setOuter(result.signedTxXdr);
        setMessage(
          "Both signatures verified. Not submitted. The next button spends test XLM from Varial.",
        );
      } else {
        const signed = validateVarialEnvelope(probe, inner, outer);
        if (signed.fee !== fee) throw new Error("Reviewed fee changed.");
        const expectedHash = hex(signed.hash());
        // Persist before network IO. Reloads and timeouts must not cause blind retries.
        localStorage.setItem(attemptKey, expectedHash);
        setHash(expectedHash);
        const result = await rpc("sendTransaction", {
          transaction: signed.toXDR(),
        });
        if (result.hash !== expectedHash)
          throw new Error(
            "Unexpected RPC hash. Preserve the displayed hash and response for review.",
          );
        setMessage(
          `RPC submission: ${result.status}. ${result.errorResultXdr ? `Error XDR: ${result.errorResultXdr}.` : ""} Check network status; acceptance alone does not prove TTL renewal.`,
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Varial diagnostic failed.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section
      style={{
        clear: "both",
        overflowWrap: "anywhere",
        borderTop: "1px solid #D2D4D5",
        marginTop: 16,
      }}
    >
      <h2>Pay TTL fee with Varial · Testnet</h2>
      <p>
        Separate manual test. Your Varial account pays. This does not verify
        Cavos sponsorship.
      </p>
      <button disabled={busy || !!hash} onClick={() => void run("load")}>
        Load Varial preparation (read only)
      </button>
      {probe && (
        <>
          <p>Contract: {probe.contractId}</p>
          <p>
            Instance only · extendTo {probe.extendTo} ledgers. Previous
            live-until: {probe.liveUntilBefore}. Simulation ledger:{" "}
            {probe.simulationLedger}.
          </p>
          <p>Fee payer: {VARIAL_SPONSOR}</p>
          <p>
            Maximum total fee: {(Number(fee) / 1e7).toFixed(7)} test XLM, paid
            by you via Varial. Cavos account pays 0 XLM.
          </p>
          <p>Expires: {new Date(probe.expiresAt * 1000).toLocaleString()}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button
              disabled={busy || !!hash || !!inner}
              onClick={() => void run("inner")}
            >
              1. Sign TTL with Cavos (no submission)
            </button>
            <button
              disabled={busy || !!hash || !inner || !!outer}
              onClick={() => void run("outer")}
            >
              2. Sign fee payment with Varial (no submission)
            </button>
            <button
              disabled={busy || !!hash || !outer}
              onClick={() => void run("submit")}
            >
              3. Pay test XLM and submit
            </button>
          </div>
        </>
      )}
      <p role="status" style={{ clear: "both" }}>
        {busy ? "Working…" : message}
      </p>
      {hash && <p>Submission hash: {hash}</p>}
      <button disabled={busy} onClick={() => void run("check")}>
        Check previous submission (read only)
      </button>
    </section>
  );
}
