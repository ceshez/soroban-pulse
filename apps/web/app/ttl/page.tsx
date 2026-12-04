"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ContractTtlResult, PulseNetwork } from "@pulse/core";
import { useNetwork } from "../workspace";
import { recordedExample } from "../recorded-example";
export default function Page() {
  const { network, setNetwork } = useNetwork();
  useEffect(() => {
    const n = new URLSearchParams(location.search).get("network");
    if (n === "testnet" || n === "mainnet") setNetwork(n);
  }, [setNetwork]);
  return <Ttl key={network} network={network} />;
}
function Ttl({ network }: { network: PulseNetwork }) {
  const [id, setId] = useState("");
  const [result, setResult] = useState<ContractTtlResult | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  function invalidate() {
    controller.current?.abort();
    setResult(null);
    setBusy(false);
    setError("");
    setRecorded(false);
  }
  async function load(value: string) {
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
    const value = q.get("contractId");
    if (q.get("example") === "recorded" && network === "testnet") {
      setId(recordedExample.contractId);
      setResult(recordedExample);
      setRecorded(true);
    } else if (value) {
      setId(value);
      void load(value);
    }
    return () => controller.current?.abort();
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
        <span className="badge">{network} · Read-only</span>
      </div>
      <section className="panel">
        <form onSubmit={submit}>
          <label className="field-label" htmlFor="contract">
            Contract ID
          </label>
          <div className="quick-search">
            <input
              id="contract"
              value={id}
              onChange={(e) => {
                invalidate();
                setId(e.target.value);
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
                  ? "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"
                  : "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA";
              setId(v);
              void load(v);
            }}
          >
            Native XLM · live
          </button>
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
            {result.entries.map((row) => (
              <article className="panel metric-card" key={row.kind}>
                <h2>
                  {row.kind === "instance" ? "Instance storage" : "WASM code"}
                </h2>
                <div className="metric-value">
                  {row.estimatedDays?.toFixed(1) ?? "—"}{" "}
                  <span>estimated days remaining</span>
                </div>
                <div
                  className={
                    row.risk === "At risk"
                      ? "metric-state at-risk"
                      : "metric-state"
                  }
                >
                  {(row.status === "active" ? row.risk : undefined) ??
                    {
                      not_applicable: "Not applicable",
                      missing: "Key not returned",
                      unknown: "Unavailable",
                      expired: "Expired",
                      active: "Active",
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
                  <span>Last live ledger</span>
                  <strong>
                    {row.liveUntilLedgerSeq?.toLocaleString() ?? "Unavailable"}
                  </strong>
                </div>
              </article>
            ))}
          </div>
          <p className="estimate-note">
            {recorded
              ? "Recorded data cannot be renewed."
              : result.cadenceSeconds === undefined
                ? "Time estimates unavailable; exact ledger counts are shown."
                : "Time estimates use observed ledger-close cadence."}
          </p>
          <div className="notice">
            TTL extension is awaiting the verified quote and submission backend.
            No transaction is signed from this view.
          </div>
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
