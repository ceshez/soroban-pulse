"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ContractTtlResult, PulseNetwork, TtlEntry } from "@pulse/core";
import "./pulse.css";
import "./live.css";
import { recordedExample } from "./recorded-example";

const examples = [
  {
    label: "Native XLM · Testnet",
    contractId: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  },
  {
    label: "Blend pool · Testnet",
    contractId: "CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF",
  },
];

function statusLabel(row: TtlEntry): string {
  if (row.status === "not_applicable") return "Not applicable";
  if (row.status === "missing") return "Key not returned";
  if (row.status === "unknown") return "Unavailable";
  if (row.status === "expired") return "Expired";
  return row.risk ?? "Active";
}

function TtlCard({ row, index }: { row: TtlEntry; index: number }) {
  const isRisk = row.risk === "At risk";
  return (
    <article className={`metric-card ${index === 1 ? "alternate" : ""}`}>
      <div className="metric-top">
        <span>{index === 0 ? "01 / CONTRACT INSTANCE" : "02 / WASM CODE"}</span>
        <span className="metric-icon" aria-hidden="true">
          ↗
        </span>
      </div>
      <div>
        <div className="metric-value">
          {row.estimatedDays?.toFixed(1) ?? "—"}{" "}
          <span>
            {row.estimatedDays === undefined ? "days unavailable" : "days"}
          </span>
        </div>
        <div className={`metric-state ${isRisk ? "at-risk" : ""}`}>
          <span className="state-dot" aria-hidden="true" /> {statusLabel(row)}
        </div>
        {row.unavailableReason && (
          <p className="row-reason">{row.unavailableReason}</p>
        )}
      </div>
      <div className="meter" aria-hidden="true">
        <span
          className={isRisk ? "risk-meter" : ""}
          style={{
            width:
              row.remainingLedgers === undefined
                ? "0%"
                : `${Math.max(3, Math.min(100, ((row.estimatedDays ?? 0) / 30) * 100))}%`,
          }}
        />
      </div>
      <div className="metric-bottom">
        <span>LEDGERS REMAINING</span>
        <strong>
          {row.remainingLedgers?.toLocaleString() ?? "Unavailable"}
        </strong>
      </div>
      <div className="entry-expiry">
        LAST LIVE LEDGER{" "}
        <strong>
          {row.liveUntilLedgerSeq?.toLocaleString() ?? "Unavailable"}
        </strong>{" "}
        · OBSERVED <strong>{row.observedLedger.toLocaleString()}</strong>
      </div>
    </article>
  );
}

export default function Home() {
  const [network, setNetwork] = useState<PulseNetwork>("testnet");
  const [contractId, setContractId] = useState("");
  const [result, setResult] = useState<ContractTtlResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const request = useRef<{ serial: number; controller?: AbortController }>({
    serial: 0,
  });

  useEffect(() => () => request.current.controller?.abort(), []);

  function invalidate() {
    request.current.serial += 1;
    request.current.controller?.abort();
    setResult(null);
    setError("");
    setLoading(false);
    setCopied(false);
    setRecorded(false);
  }

  async function load(id: string, selectedNetwork: PulseNetwork) {
    const serial = ++request.current.serial;
    request.current.controller?.abort();
    const controller = new AbortController();
    request.current.controller = controller;
    setLoading(true);
    setError("");
    setResult(null);
    setRecorded(false);
    try {
      const params = new URLSearchParams({
        network: selectedNetwork,
        contractId: id.trim(),
      });
      const response = await fetch(`/api/ttl?${params}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      const data: ContractTtlResult | { code: string; message: string } =
        await response.json();
      if (serial !== request.current.serial) return;
      if (!response.ok)
        throw new Error(
          "message" in data ? data.message : "The TTL check failed.",
        );
      setResult(data as ContractTtlResult);
      document
        .querySelector("#results")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (cause) {
      if (serial !== request.current.serial || controller.signal.aborted)
        return;
      setError(
        cause instanceof Error ? cause.message : "The TTL check failed.",
      );
    } finally {
      if (serial === request.current.serial) setLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void load(contractId, network);
  }

  function chooseExample(id: string) {
    setNetwork("testnet");
    setContractId(id);
    void load(id, "testnet");
  }

  function showRecorded() {
    invalidate();
    setNetwork("testnet");
    setContractId(recordedExample.contractId);
    setResult(recordedExample);
    setRecorded(true);
    document
      .querySelector("#results")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <div className="preview-strip live-strip">
        {recorded ? "Recorded example" : "Live TTL lookup"}{" "}
        <span>Read-only · No account required</span>
      </div>
      <div className="site-shell">
        <header className="site-header">
          <a className="brand" href="/" aria-label="Soroban Pulse home">
            <span className="brand-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>{" "}
            SOROBAN <strong>PULSE</strong>
          </a>
          <nav aria-label="Main navigation">
            <a className="active" aria-current="page" href="/">
              TTL Guard
            </a>
            <a href="/preview/debugger.html">Debugger preview</a>
          </nav>
          <span className="header-note">
            <span className="status-dot" /> STELLAR DEVELOPER TOOLS
          </span>
        </header>
        <main>
          <section className="hero ttl-hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="eyebrow-line" /> 01 / CONTRACT HEALTH
              </div>
              <h1 id="hero-title">
                Keep your
                <br />
                <span>contracts</span>
                <br />
                alive<span className="period">.</span>
              </h1>
              <p className="hero-description">
                See when your contract instance and WASM expire. Know what needs
                attention before it disappears.
              </p>
              <form className="lookup-form" onSubmit={submit}>
                <div className="field-top">
                  <label htmlFor="contract-id">CONTRACT ID</label>
                  <label htmlFor="network">NETWORK</label>
                </div>
                <div className="lookup-row">
                  <input
                    id="contract-id"
                    value={contractId}
                    onChange={(event) => {
                      invalidate();
                      setContractId(event.target.value);
                    }}
                    spellCheck={false}
                    autoComplete="off"
                    placeholder="Paste a C… contract ID"
                    aria-describedby={error ? "ttl-error" : "ttl-hint"}
                  />
                  <select
                    id="network"
                    value={network}
                    onChange={(event) => {
                      invalidate();
                      setNetwork(event.target.value as PulseNetwork);
                    }}
                  >
                    <option value="testnet">Testnet</option>
                    <option value="mainnet">Mainnet</option>
                  </select>
                  <button
                    className="action-button"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? "Checking…" : "Check TTL"}{" "}
                    <span className="button-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </button>
                </div>
                <p
                  className="form-hint"
                  id={error ? "ttl-error" : "ttl-hint"}
                  role={error ? "alert" : undefined}
                >
                  {error ||
                    (loading
                      ? "Reading current ledger entries…"
                      : "Read-only lookup. No wallet connection required.")}
                </p>
              </form>
              <div className="examples">
                <span>LIVE TESTNET EXAMPLES</span>
                {examples.map((example) => (
                  <button
                    key={example.contractId}
                    type="button"
                    onClick={() => chooseExample(example.contractId)}
                  >
                    {example.label} <span aria-hidden="true">↗</span>
                  </button>
                ))}
                <button type="button" onClick={showRecorded}>
                  Recorded expiry <span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>
            <div className="hero-art ttl-art" aria-hidden="true">
              <div className="art-grid" />
              <div className="orb orb-one" />
              <div className="orb orb-two" />
              <div className="orb orb-three" />
              <div className="orange-sweep" />
              <div className="orange-core" />
              <div className="art-label art-label-top">LEDGER / SIGNAL</div>
              <div className="art-label art-label-bottom">
                STELLAR NETWORK · 001
              </div>
              <div className="floating-card">
                <div className="float-top">
                  <span className="pulse-dot" />{" "}
                  {recorded
                    ? "RECORDED STATUS"
                    : result
                      ? "LIVE CONTRACT STATUS"
                      : "EXAMPLE STATUS"}{" "}
                  <span>↗</span>
                </div>
                <div className="float-number">
                  {result?.entries[0].estimatedDays?.toFixed(1) ?? "—"}{" "}
                  <small>days</small>
                </div>
                <div className="float-bottom">
                  INSTANCE TTL{" "}
                  <span>
                    {result
                      ? statusLabel(result.entries[0]).toUpperCase()
                      : "CHECK TO VIEW"}
                  </span>
                </div>
              </div>
            </div>
            <div className="hero-watermark" aria-hidden="true">
              PULSE
            </div>
          </section>
          <section
            className="results"
            id="results"
            aria-labelledby="results-title"
          >
            <div className="section-overline">
              <span>THE CURRENT VIEW</span>
              <span>01 — 02</span>
            </div>
            <div className="results-heading">
              <div>
                <p className="section-kicker">Contract expiration</p>
                <h2 id="results-title">
                  A clearer view
                  <br />
                  of <span>what lasts.</span>
                </h2>
              </div>
              <p>
                Two independent pieces keep a Soroban contract available: its
                instance and its code. Their lifetimes can differ.
              </p>
            </div>
            {result ? (
              <>
                <div className="result-summary" aria-live="polite">
                  <div>
                    <span className="summary-label">CONTRACT</span>
                    <strong className="contract-value">
                      {result.contractId}
                    </strong>
                  </div>
                  <div>
                    <span className="summary-label">SOURCE</span>
                    <strong>
                      {recorded
                        ? "Recorded example · 2026-12-02"
                        : "Live ledger"}
                    </strong>
                  </div>
                  <div>
                    <span className="summary-label">NETWORK / LEDGER</span>
                    <strong>
                      {result.network} /{" "}
                      {result.observedLedger.toLocaleString()}
                    </strong>
                  </div>
                  <button
                    className="copy-id"
                    type="button"
                    onClick={() => {
                      void navigator.clipboard
                        .writeText(result.contractId)
                        .then(() => setCopied(true));
                    }}
                  >
                    {copied ? "COPIED" : "COPY ID"}
                  </button>
                </div>
                <div className="result-grid">
                  {result.entries.map((row, index) => (
                    <TtlCard key={row.kind} row={row} index={index} />
                  ))}
                </div>
                <p className="estimate-note">
                  {recorded
                    ? "Captured from Testnet ledger 6,049,719 on 2026-12-02. This snapshot cannot be renewed or signed."
                    : result.cadenceSeconds === undefined
                      ? "Day estimates unavailable: recent ledger-close cadence was not returned. Ledger counts remain exact for each reading."
                      : `Day estimates use ${result.cadenceSeconds} seconds per ledger measured from two recent closes; they are estimates.`}
                </p>
              </>
            ) : (
              <div className="empty-result" aria-live="polite">
                <span className="empty-symbol">↗</span>
                <h3>
                  {loading
                    ? "Reading the ledger…"
                    : "Your contract data starts here."}
                </h3>
                <p>
                  {loading
                    ? "Fetching instance and code entries from Stellar RPC."
                    : "Enter a contract ID or choose a live Testnet example to inspect the current TTL."}
                </p>
              </div>
            )}
            <div className="result-footer">
              <p>
                <span className="asterisk">✳</span> Pulse reads current ledger
                state. A missing key does not by itself prove archival.
              </p>
              <a href="/preview/debugger.html">
                Explore Debugger preview <span aria-hidden="true">↗</span>
              </a>
            </div>
          </section>
        </main>
        <footer>
          <span>
            SOROBAN PULSE{" "}
            <span className="footer-soft">/ DEVELOP WITH CLARITY</span>
          </span>
          <span>READ-ONLY TTL GUARD · 2026</span>
        </footer>
      </div>
    </>
  );
}
