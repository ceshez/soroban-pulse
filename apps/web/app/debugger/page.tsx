"use client";
import { useEffect, useRef, useState } from "react";
import { useNetwork } from "../workspace";
import { authExample } from "../auth-example";
type Report = {
  observedLedger: number;
  network: string;
  outcome: string;
  explanation: string;
  error: string | null;
  authorization: unknown[];
  diagnosticEvents: unknown[];
  transactionData: {
    resources: {
      footprint: { read_only: unknown[]; read_write: unknown[] };
      instructions: number;
      disk_read_bytes: number;
      write_bytes: number;
    };
  } | null;
  minResourceFee: string | null;
};
export default function Page() {
  const { network, setNetwork } = useNetwork();
  const [value, setValue] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    setValue(q.get("example") === "auth" ? authExample : (q.get("xdr") ?? ""));
    const n = q.get("network");
    if (n === "testnet" || n === "mainnet") setNetwork(n);
  }, [setNetwork]);
  useEffect(() => {
    request.current?.abort();
    setReport(null);
    setError("");
    setBusy(false);
    return () => request.current?.abort();
  }, [network]);
  async function simulate() {
    request.current?.abort();
    const c = new AbortController();
    request.current = c;
    setBusy(true);
    setReport(null);
    setError("");
    try {
      const r = await fetch("/api/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value, action: "simulate", network }),
        signal: c.signal,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message);
      if (!c.signal.aborted) setReport(data.result);
    } catch (e) {
      if (!c.signal.aborted)
        setError(e instanceof Error ? e.message : "Simulation failed.");
    } finally {
      if (!c.signal.aborted) setBusy(false);
    }
  }
  const resources = report?.transactionData?.resources;
  return (
    <div className="debugger-workspace">
      <div className="page-heading">
        <div>
          <div className="eyebrow">TRANSACTION DIAGNOSTICS</div>
          <h1>XDR & Simulation Debugger</h1>
          <p>Simulate one Soroban invocation with authorization enforcement.</p>
        </div>
        <span className="badge">{network} · No submission</span>
      </div>
      <section className="panel">
        <label className="field-label" htmlFor="envelope">
          Transaction XDR
        </label>
        <textarea
          id="envelope"
          rows={2}
          value={value}
          onChange={(e) => {
            request.current?.abort();
            setBusy(false);
            setValue(e.target.value);
            setReport(null);
            setError("");
          }}
          placeholder="Paste a transaction envelope…"
        />
        <div className="actions">
          <button
            className="primary"
            disabled={busy || !value.trim()}
            onClick={() => void simulate()}
          >
            {busy ? "Simulating…" : "Simulate transaction"}
          </button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
      {report && (
        <section className="notice" role="status">
          <strong>
            {report.outcome === "success"
              ? "Simulation succeeded"
              : "Simulation failed"}{" "}
            · {report.network} · Ledger {report.observedLedger}
          </strong>
          <p>{report.explanation}</p>
          {report.error && <code>{report.error}</code>}
        </section>
      )}
      <div className="result-grid">
        <section className="panel">
          <h2>Authorization</h2>
          <p>
            Required credentials and invocation trees. Presence alone does not
            verify a signature.
          </p>
          {report?.authorization.length ? (
            report.authorization.map((a, i) => (
              <details key={i}>
                <summary>Authorization {i + 1} · inspect credential</summary>
                <pre>{JSON.stringify(a, null, 2)}</pre>
              </details>
            ))
          ) : (
            <p>
              {report
                ? "Unavailable · no auth entries returned."
                : "Run a simulation to inspect authorization."}
            </p>
          )}
        </section>
        <section className="panel">
          <h2>Observed calls</h2>
          <p>
            Diagnostic events in RPC order; authorization trees are not
            execution traces.
          </p>
          {report?.diagnosticEvents.length ? (
            report.diagnosticEvents.map((e, i) => (
              <details key={i}>
                <summary>Diagnostic event {i + 1}</summary>
                <pre>{JSON.stringify(e, null, 2)}</pre>
              </details>
            ))
          ) : (
            <p>
              {report
                ? "Unavailable · no diagnostic events returned."
                : "Run a simulation to inspect calls."}
            </p>
          )}
        </section>
        <section className="panel">
          <h2>Footprint</h2>
          <div className="result-grid">
            {["read_only", "read_write"].map((k) => (
              <div key={k}>
                <h3>{k === "read_only" ? "Read-only" : "Read-write"}</h3>
                <pre>
                  {resources
                    ? JSON.stringify(
                        resources.footprint[k as "read_only" | "read_write"],
                        null,
                        2,
                      )
                    : "Unavailable"}
                </pre>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <h2>Resources</h2>
          <p>
            CPU instruction budget:{" "}
            <strong>
              {resources?.instructions.toLocaleString() ?? "Unavailable"}
            </strong>
          </p>
          <p>RAM consumed: Unavailable · not supplied by this RPC response.</p>
          <p>
            Resource fee estimate:{" "}
            <strong>
              {report?.minResourceFee
                ? (Number(report.minResourceFee) / 1e7).toFixed(7) + " XLM"
                : "Unavailable"}
            </strong>
          </p>
          <p>
            Inclusion and total fee: Unavailable · resource fee is not the
            total.
          </p>
        </section>
      </div>
    </div>
  );
}
