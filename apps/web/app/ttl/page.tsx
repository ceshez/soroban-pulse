"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ContractTtlResult, PulseNetwork } from "@pulse/core";
import { useNetwork } from "../workspace";
import { usePersistedState } from "../persisted-state";
import { recordedExample } from "../recorded-example";
import { ttlExamples } from "./ttl-examples";
import ExtendTtl from "./extend-ttl";
import styles from "./ttl.module.css";
export default function Page() {
  const { network, setNetwork } = useNetwork();
  useEffect(() => {
    const n = new URLSearchParams(location.search).get("network");
    if (n === "testnet" || n === "mainnet") setNetwork(n);
  }, [setNetwork]);
  return <Ttl key={network} network={network} />;
}
function Ttl({ network }: { network: PulseNetwork }) {
  const [id, setId] = usePersistedState(`pulse.ttl.contractId.${network}`, "");
  const [result, setResult] = useState<ContractTtlResult | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const autoRead = useRef<ReturnType<typeof setTimeout> | null>(null);
  function cancelAutoRead() {
    if (autoRead.current !== null) clearTimeout(autoRead.current);
    autoRead.current = null;
  }
  function invalidate() {
    cancelAutoRead();
    controller.current?.abort();
    setResult(null);
    setBusy(false);
    setError("");
    setRecorded(false);
  }
  async function load(value: string) {
    cancelAutoRead();
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    setBusy(true);
    setResult(null);
    setError("");
    setRecorded(false);
    try {
      const r = await fetch(
        "/api/ttl?" + new URLSearchParams({ network, contractId: value }),
        { signal: c.signal },
      );
      const data = await r.json();
      if (!r.ok) throw new Error(data.message);
      if (!c.signal.aborted) setResult(data);
    } catch (e) {
      if (!c.signal.aborted)
        setError(e instanceof Error ? e.message : "RPC unavailable.");
    } finally {
      if (!c.signal.aborted) setBusy(false);
    }
  }
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const value =
      q.get("contractId") ??
      (network === "testnet" && q.get("example") === "at-risk"
        ? ttlExamples.atRiskTestnet
        : network === "testnet" && q.get("example") === "healthy"
          ? ttlExamples.healthyTestnet
          : null);
    if (q.get("example") === "recorded" && network === "testnet") {
      setId(recordedExample.contractId);
      setResult(recordedExample);
      setRecorded(true);
    } else if (value) {
      setId(value);
      void load(value);
    }
    return () => {
      cancelAutoRead();
      controller.current?.abort();
    };
  }, []);
  function submit(e: FormEvent) {
    e.preventDefault();
    void load(id.trim());
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">CONTRACT HEALTH</div>
          <h1>TTL & Rent Guard</h1>
          <p>Inspect instance and WASM expiration directly from the ledger.</p>
        </div>
        <span className="badge">{network}</span>
      </div>
      <section className="panel">
        <form onSubmit={submit} aria-busy={busy}>
          <label className="field-label" htmlFor="contract">
            Contract ID
          </label>
          <div className="quick-search">
            <input
              id="contract"
              value={id}
              onChange={(e) => {
                invalidate();
                const value = e.target.value;
                setId(value);
                // Shape gates automatic requests; core validates the StrKey checksum.
                const candidate = value.trim();
                if (/^C[A-Z2-7]{55}$/.test(candidate)) {
                  autoRead.current = setTimeout(
                    () => void load(candidate),
                    450,
                  );
                }
              }}
              placeholder="Paste a C… contract ID"
              spellCheck={false}
            />
            <button className="primary" disabled={busy}>
              {busy ? "Reading ledger…" : "Check TTL"}
              <span className="button-arrow" aria-hidden="true">
                ↗
              </span>
            </button>
          </div>
        </form>
        <div className="examples">
          <button
            onClick={() => {
              const v =
                network === "testnet"
                  ? ttlExamples.healthyTestnet
                  : ttlExamples.nativeMainnet;
              setId(v);
              void load(v);
            }}
          >
            {network === "testnet"
              ? "Healthy contract · live"
              : "Native XLM · live"}
          </button>
          {network === "testnet" && (
            <button
              title="Query the current TTL; this example may change or expire."
              onClick={() => {
                setId(ttlExamples.atRiskTestnet);
                void load(ttlExamples.atRiskTestnet);
              }}
            >
              At-risk contract · live
            </button>
          )}
          <button
            disabled={network !== "testnet"}
            title="Recorded Testnet snapshot"
            onClick={() => {
              invalidate();
              setId(recordedExample.contractId);
              setResult(recordedExample);
              setRecorded(true);
            }}
          >
            Recorded expiry
          </button>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </section>
      {result ? (
        <>
          <div className="result-summary">
            <div>
              <strong className="contract-value mono">
                {result.contractId}
              </strong>
              {recorded ? "Recorded example · 2026-12-02" : "Live ledger"} ·{" "}
              {result.network} · Ledger {result.observedLedger.toLocaleString()}
            </div>
          </div>
          <div className="result-grid">
            {result.entries.map((row) => {
              const showHours =
                row.estimatedHours !== undefined && row.estimatedHours <= 168;
              const remaining = showHours
                ? row.estimatedHours
                : row.estimatedDays;
              const health =
                row.status === "active"
                  ? row.risk
                  : row.status === "expired"
                    ? "Expired"
                    : undefined;
              const signal =
                health === "Healthy"
                  ? "healthy"
                  : health === "At risk"
                    ? "warning"
                    : health === "Critical" || health === "Expired"
                      ? "critical"
                      : "neutral";
              return (
                <article className="panel metric-card" key={row.kind}>
                  <h2>
                    {row.kind === "instance" ? "Instance storage" : "WASM code"}
                  </h2>
                  <p className={styles.entryType}>
                    {row.kind === "instance"
                      ? "ContractData · Instance"
                      : "ContractCode"}
                  </p>
                  <div className="metric-value">
                    {remaining?.toFixed(1) ?? "—"}{" "}
                    <span>
                      estimated {showHours ? "hours" : "days"} remaining
                    </span>
                  </div>
                  <div
                    className={`metric-state ${styles.state} ${styles[signal]}`}
                  >
                    <span aria-hidden="true" className={styles.signal}>
                      {signal === "healthy"
                        ? "✓"
                        : signal === "neutral"
                          ? "—"
                          : "!"}
                    </span>
                    {health ??
                      {
                        not_applicable: "Not applicable",
                        missing: "Key not returned",
                        unknown: "Unavailable",
                        expired: "Expired",
                        active: "Unavailable",
                      }[row.status]}
                  </div>
                  {row.unavailableReason && (
                    <p className="row-reason">{row.unavailableReason}</p>
                  )}
                  <div className="metric-bottom">
                    <span>Ledgers remaining</span>
                    <strong>
                      {row.remainingLedgers?.toLocaleString() ?? "Unavailable"}
                    </strong>
                  </div>
                  <div className="entry-expiry">
                    <span title="liveUntilLedgerSeq">Last live ledger</span>
                    <strong>
                      {row.liveUntilLedgerSeq?.toLocaleString() ??
                        "Unavailable"}
                    </strong>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="estimate-note">
            {recorded
              ? "Recorded data cannot be renewed."
              : result.cadenceSeconds === undefined
                ? "Time estimates unavailable; exact ledger counts are shown."
                : "Time estimates use observed ledger-close cadence."}
          </p>
          {recorded ? (
            <div className="notice">
              <strong>Recorded snapshot.</strong>
              This example is not live, so it cannot be extended.
            </div>
          ) : (
            <ExtendTtl
              network={network}
              result={result}
              onExtended={(after) => {
                if (after) setResult(after);
              }}
            />
          )}
        </>
      ) : (
        <div className="empty-result" role="status">
          <h3>
            {busy ? "Reading current ledger entries…" : "Inspect a contract"}
          </h3>
          <p>
            Paste a contract ID to see its instance and WASM lifetime. No
            account required.
          </p>
        </div>
      )}
    </>
  );
}
