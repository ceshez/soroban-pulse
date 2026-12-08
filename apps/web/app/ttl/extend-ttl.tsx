"use client";
import { useEffect, useRef, useState } from "react";
import type {
  ContractTtlResult,
  ExtendTtlResult,
  ExtendTtlSubmission,
  PulseNetwork,
} from "@pulse/core";
import { signWithWallet, useWallet } from "../wallet-controls";
import styles from "./ttl.module.css";

function xlm(stroops: string) {
  const value = BigInt(stroops);
  const whole = value / 10_000_000n;
  const fraction = (value % 10_000_000n)
    .toString()
    .padStart(7, "0")
    .replace(/0+$/, "");
  return `${whole}${fraction ? "." + fraction : ""} XLM`;
}

async function post<T>(body: object, signal: AbortSignal): Promise<T> {
  const response = await fetch("/api/ttl/extend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(`${data.message}${data.code ? ` (${data.code})` : ""}`);
  return data as T;
}

export default function ExtendTtl({
  network,
  result,
  onExtended,
}: {
  network: PulseNetwork;
  result: ContractTtlResult;
  onExtended: (after: ContractTtlResult | null) => void;
}) {
  const wallet = useWallet();
  const address = wallet?.network === network ? wallet.address : "";
  const [days, setDays] = useState<30 | 90>(30);
  const [quote, setQuote] = useState<ExtendTtlResult | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [stage, setStage] = useState<
    "idle" | "quoting" | "signing" | "submitting"
  >("idle");
  const [submission, setSubmission] = useState<ExtendTtlSubmission | null>(
    null,
  );
  const [before, setBefore] = useState<
    { kind: string; liveUntil: number; after: number | undefined }[]
  >([]);
  const [error, setError] = useState("");
  const [walletMissing, setWalletMissing] = useState(false);
  const controller = useRef<AbortController | null>(null);

  // Any change of account, contract or duration voids the preparation.
  useEffect(() => {
    controller.current?.abort();
    setQuote(null);
    setConfirmed(false);
    setStage("idle");
    setError("");
    if (address) setWalletMissing(false);
  }, [address, result.contractId, days]);
  useEffect(() => () => controller.current?.abort(), []);

  const renewable = result.entries.some((entry) => entry.status === "active");
  if (!renewable) return null;

  async function prepare() {
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    setStage("quoting");
    setError("");
    setQuote(null);
    setConfirmed(false);
    setSubmission(null);
    try {
      const next = await post<ExtendTtlResult>(
        {
          action: "prepare",
          network,
          contractId: result.contractId,
          sourceAccount: address,
          durationDays: days,
        },
        c.signal,
      );
      if (!c.signal.aborted) setQuote(next);
    } catch (e) {
      if (!c.signal.aborted)
        setError(e instanceof Error ? e.message : "Quote failed.");
    } finally {
      if (!c.signal.aborted) setStage("idle");
    }
  }

  async function signAndSubmit() {
    if (quote?.status !== "prepared") return;
    const c = new AbortController();
    controller.current = c;
    setError("");
    setStage("signing");
    try {
      const signedXdr = await signWithWallet(
        quote.unsignedXdr,
        network,
        address,
      );
      if (c.signal.aborted) return;
      setStage("submitting");
      const { submission: sent, after } = await post<{
        submission: ExtendTtlSubmission;
        after: ContractTtlResult | null;
      }>(
        {
          action: "submit",
          network,
          contractId: result.contractId,
          sourceAccount: address,
          signedXdr,
          preparationHash: quote.preparationHash,
        },
        c.signal,
      );
      if (c.signal.aborted) return;
      setSubmission(sent);
      setBefore(
        quote.keys.map((key) => ({
          kind: key.kind,
          liveUntil: key.liveUntilBefore,
          after: after?.entries.find((entry) => entry.kind === key.kind)
            ?.liveUntilLedgerSeq,
        })),
      );
      setQuote(null);
      if (sent.status === "SUCCESS") onExtended(after);
    } catch (e) {
      if (!c.signal.aborted)
        setError(
          e instanceof Error
            ? e.message
            : "The wallet did not sign. Nothing was sent.",
        );
    } finally {
      if (!c.signal.aborted) setStage("idle");
    }
  }

  const explorer = `https://stellar.expert/explorer/${network === "testnet" ? "testnet" : "public"}/tx/`;
  const busy = stage !== "idle";
  return (
    <section className={`panel ${styles.extend}`} aria-busy={busy}>
      <div className={styles.extendHead}>
        <div>
          <h2>Extend TTL</h2>
          <p>
            One ExtendFootprintTTL transaction for the entries below the target.
            Your wallet signs it and your account pays the fee.
          </p>
        </div>
        <div className={styles.durations} role="group" aria-label="Duration">
          {([30, 90] as const).map((d) => (
            <button
              key={d}
              aria-pressed={days === d}
              disabled={busy}
              onClick={() => setDays(d)}
            >
              +{d} days
            </button>
          ))}
        </div>
      </div>
      <div className="actions">
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            if (!address) {
              setWalletMissing(true);
              return;
            }
            void prepare();
          }}
        >
          {stage === "quoting" ? "Quoting…" : `Quote +${days} days`}
          <span className="button-arrow" aria-hidden="true">
            ↗
          </span>
        </button>
      </div>
      {!address && walletMissing && (
        <div className={`notice ${styles.walletMissing}`} role="alert">
          <strong>No wallet connected.</strong>{" "}
          Use <em>Connect wallet</em> in the top bar, choose a wallet on{" "}
          {network}, then quote again. The extension is signed and paid by that
          account.
        </div>
      )}
      {!address && !walletMissing && (
        <p className={styles.extendHint}>
          Requires a wallet connected on {network}.
        </p>
      )}
      {quote?.status === "already_at_target" && (
        <p className={styles.extendHint} role="status">
          Already at target: every live entry lasts beyond +{days} days (
          {quote.extendTo.toLocaleString()} ledgers). Nothing to extend.
        </p>
      )}
      {quote?.status === "prepared" && (
        <div className={styles.quote}>
          <dl>
            {quote.keys.map((key) => (
              <div key={key.kind}>
                <dt>
                  {key.kind === "instance" ? "Instance storage" : "WASM code"}
                </dt>
                <dd className="mono">
                  Ledger {key.liveUntilBefore.toLocaleString()} →{" "}
                  {key.targetLiveUntil.toLocaleString()}
                </dd>
              </div>
            ))}
            <div>
              <dt>Resource fee</dt>
              <dd>{xlm(quote.fees.resource)}</dd>
            </div>
            <div>
              <dt>Inclusion fee</dt>
              <dd>{xlm(quote.fees.inclusion)}</dd>
            </div>
            <div>
              <dt>Estimated total</dt>
              <dd>
                <strong>{xlm(quote.fees.total)}</strong>
              </dd>
            </div>
            <div>
              <dt>Paid by</dt>
              <dd className="mono">
                {address.slice(0, 6)}…{address.slice(-6)} · {network}
              </dd>
            </div>
          </dl>
          {quote.cappedToNetworkMax && (
            <p className={styles.extendHint}>
              The target was capped at the network maximum TTL.
            </p>
          )}
          {network === "mainnet" && (
            <label className={styles.confirm}>
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              I understand this spends real XLM from this account on Mainnet.
            </label>
          )}
          <div className="actions">
            <button
              className="primary"
              disabled={busy || (network === "mainnet" && !confirmed)}
              onClick={() => void signAndSubmit()}
            >
              {stage === "signing"
                ? "Waiting for wallet…"
                : stage === "submitting"
                  ? "Submitting…"
                  : "Sign & extend"}
            </button>
            <button disabled={busy} onClick={() => setQuote(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {submission && (
        <p className={styles.extendHint} role="status">
          {submission.status === "SUCCESS"
            ? `Extended in ledger ${submission.ledger?.toLocaleString()}. The cards show the re-read TTL.`
            : submission.status === "FAILED"
              ? "The transaction was included but failed."
              : "Submitted; confirmation is still pending. Check TTL again shortly."}{" "}
          <a
            className="mono"
            href={explorer + submission.hash}
            target="_blank"
            rel="noreferrer"
          >
            {submission.hash.slice(0, 10)}…{submission.hash.slice(-6)}
          </a>
          {submission.status === "SUCCESS" &&
            before.map((row) => (
              <span key={row.kind} className={`mono ${styles.beforeAfter}`}>
                {row.kind === "instance" ? "Instance" : "WASM"}: ledger{" "}
                {row.liveUntil.toLocaleString()} →{" "}
                {row.after?.toLocaleString() ?? "re-read unavailable"}
              </span>
            ))}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  );
}
