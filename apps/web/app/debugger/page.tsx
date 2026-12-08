"use client";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import type {
  DebugAuthMode,
  DebugCall,
  DebugFootprintKey,
  DebugInvocation,
  DebugMetric,
  DebugReport,
} from "@pulse/core";
import { useNetwork } from "../workspace";
import PillSelect from "../pill-select";
import { debugExamples, failureExamples } from "./examples";
import styles from "./debugger.module.css";

const short = (value: string | null) =>
  value ? `${value.slice(0, 6)}…${value.slice(-5)}` : "Unavailable";
const authModeOptions: Array<{ value: DebugAuthMode; label: string }> = [
  { value: "enforce", label: "Enforce · verify required auth" },
  { value: "record", label: "Record · discover auth, no verification" },
  { value: "record_allow_nonroot", label: "Record non-root · no verification" },
];
const originLabel = (report: DebugReport) =>
  report.origin === "history" ? "Recorded transaction" : "Current simulation";
function xlm(value: DebugMetric["value"]) {
  if (value === null || !/^-?\d+$/.test(String(value))) return "Unavailable";
  const amount = BigInt(value);
  const absolute = amount < 0n ? -amount : amount;
  return `${amount < 0n ? "-" : ""}${absolute / 10000000n}.${(absolute % 10000000n).toString().padStart(7, "0")} XLM`;
}
function Provenance({ report }: { report: DebugReport }) {
  return (
    <p className={styles.provenance}>
      {originLabel(report)} · {report.network} · Ledger{" "}
      {report.observedLedger.toLocaleString()}
    </p>
  );
}
function Raw({ title, value }: { title: string; value: unknown }) {
  const [message, setMessage] = useState("");
  const text =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return (
    <details className={styles.raw}>
      <summary>{title}</summary>
      <button
        type="button"
        className={styles.smallButton}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setMessage("Copied");
          } catch {
            setMessage("Copy unavailable; select the text below.");
          }
        }}
      >
        Copy {title}
      </button>
      <span role="status" className={styles.copyStatus}>
        {message}
      </span>
      <pre>{text}</pre>
    </details>
  );
}
function Invocation({ node }: { node: DebugInvocation }) {
  return (
    <li>
      <details>
        <summary>
          <strong>{node.function}</strong>{" "}
          <span className={styles.mono}>{short(node.contract)}</span>
        </summary>
        <p className={styles.address}>
          {node.contract ??
            "Contract address unavailable for this authorized function."}
        </p>
        <Raw title="Authorized arguments" value={node.arguments} />
        <Raw title="Invocation XDR" value={node.xdr} />
        {node.children.length > 0 && (
          <ul className={styles.tree}>
            {node.children.map((child, i) => (
              <Invocation node={child} key={i} />
            ))}
          </ul>
        )}
      </details>
    </li>
  );
}
function Call({
  node,
  nodes,
  nested,
  failure,
}: {
  node: DebugCall;
  nodes: DebugCall[];
  nested: boolean;
  failure: string | null;
}) {
  return (
    <li>
      <details>
        <summary>
          <span className={styles.callSummary}>
            <strong>{node.function}</strong>{" "}
            <span className={styles.mono}>{short(node.contract)}</span>
            <span
              className={`${styles.callStatus} ${node.successful ? styles.callSuccess : styles.callFailure}`}
            >
              {node.successful ? "OK" : "Failed here"}
            </span>
          </span>
          {!node.successful && failure && (
            <span className={styles.callReason}>{failure}</span>
          )}
        </summary>
        <p className={styles.address}>{node.contract}</p>
        <p>
          Event {node.order} ·{" "}
          {node.returned ? "Return observed" : "Return unavailable"} ·{" "}
          {node.successful
            ? "Successful contract context"
            : "Failed contract context"}
        </p>
        <p>{node.argumentsNote}</p>
        <Raw title="Decoded arguments" value={node.arguments} />
        <Raw title="Call event XDR" value={node.xdr} />
        {nested && node.children.length > 0 && (
          <ul className={styles.tree}>
            {node.children.map((id) => {
              const child = nodes.find((item) => item.id === id);
              return child ? (
                <Call
                  key={id}
                  node={child}
                  nodes={nodes}
                  nested
                  failure={failure}
                />
              ) : null;
            })}
          </ul>
        )}
      </details>
    </li>
  );
}
function Keys({
  name,
  entries,
  available,
}: {
  name: string;
  entries: DebugFootprintKey[];
  available: boolean;
}) {
  return (
    <div>
      <h3>
        {name} {available && <span>· {entries.length}</span>}
      </h3>
      {!entries.length && (
        <p>{available ? "No keys in this set." : "Unavailable"}</p>
      )}
      {entries.map((entry, index) => (
        <details key={entry.xdr}>
          <summary>
            Key {index + 1} · {entry.serializedBytes.toLocaleString()} bytes
          </summary>
          <pre>{JSON.stringify(entry.decoded, null, 2)}</pre>
          <Raw title={`${name} key XDR`} value={entry.xdr} />
        </details>
      ))}
    </div>
  );
}
function Metric({
  label,
  metric,
  money = false,
}: {
  label: string;
  metric: DebugMetric;
  money?: boolean;
}) {
  return (
    <div className={styles.metric}>
      <dt>
        {label} <span>· {metric.meaning}</span>
      </dt>
      <dd>
        {metric.value === null
          ? "Unavailable"
          : money
            ? xlm(metric.value)
            : `${typeof metric.value === "number" ? metric.value.toLocaleString() : metric.value} ${metric.unit}`}
        <p>{metric.unavailableReason ?? `Source: ${metric.source}`}</p>
      </dd>
    </div>
  );
}
function Fees({ report }: { report: DebugReport }) {
  const { fees } = report.resources;
  const inclusion = fees.inclusion.value;
  const resource = fees.resource.value;
  const complete =
    inclusion !== null &&
    resource !== null &&
    /^\d+$/.test(String(inclusion)) &&
    /^\d+$/.test(String(resource));
  const total = complete ? BigInt(inclusion) + BigInt(resource) : 0n;
  const resourcePercent =
    complete && total > 0n
      ? Number((BigInt(resource) * 10000n) / total) / 100
      : null;
  return (
    <>
      <div className={styles.total}>
        <span>Total fee · {fees.total.meaning}</span>
        <strong>{xlm(fees.total.value)}</strong>
      </div>
      {resourcePercent !== null && (
        <>
          <div
            className={styles.feeBar}
            role="img"
            aria-label={`Estimated fee composition: resources ${xlm(resource)}, inclusion ${xlm(inclusion)}.`}
          >
            <span style={{ width: `${resourcePercent}%` }} />
            <span style={{ width: `${100 - resourcePercent}%` }} />
          </div>
          <p className={styles.legend}>
            Resources (orange) + inclusion (dark). Composition of the estimate,
            not a usage limit.
          </p>
        </>
      )}
      <dl className={styles.metrics}>
        <Metric label="Inclusion fee" metric={fees.inclusion} money />
        <Metric label="Resource fee" metric={fees.resource} money />
      </dl>
      {fees.total.unavailableReason && (
        <p>Unavailable · {fees.total.unavailableReason}</p>
      )}
    </>
  );
}
// A failed simulation stops before Soroban returns a footprint or resource
// budget; say so once instead of listing every field as unavailable.
function notComputed(report: DebugReport) {
  return report.outcome === "failed" && report.origin === "simulation"
    ? "Not computed: the simulation failed before Soroban returned this data. Fix the error above and simulate again."
    : null;
}
function Card({
  title,
  report,
  children,
}: {
  title: string;
  report: DebugReport | null;
  children: ReactNode;
}) {
  return (
    <section className={`panel ${styles.card}`}>
      <h2>{title}</h2>
      {report && <Provenance report={report} />}
      {children}
    </section>
  );
}
function Cards({ report }: { report: DebugReport | null }) {
  const empty = <p>Inspect a transaction to see the available evidence.</p>;
  return (
    <div className={styles.grid}>
      <Card title="Authorization" report={report}>
        {report ? (
          <>
            <p>
              Mode: <strong>{report.authMode ?? "Recorded execution"}</strong>.{" "}
              {report.authMode?.startsWith("record") &&
                "Authorization discovery does not validate signatures."}
            </p>
            {!report.authorizations.entries.length && (
              <p>Unavailable · {report.authorizations.unavailableReason}</p>
            )}
            {report.authorizations.entries.map((entry, index) => (
              <details
                key={`${entry.xdr}-${index}`}
                className={styles.authEntry}
              >
                <summary>
                  <span className={styles.mono}>{short(entry.address)}</span>
                  <span className={`${styles.status} ${styles[entry.status]}`}>
                    <span aria-hidden="true">
                      {entry.status === "signed"
                        ? "✓"
                        : entry.status === "missing_signature"
                          ? "!"
                          : "—"}
                    </span>
                    {entry.status === "signed"
                      ? "Signed"
                      : entry.status === "missing_signature"
                        ? "Missing signature"
                        : "Unavailable"}
                  </span>
                </summary>
                <p className={styles.address}>
                  {entry.address ?? "Address unavailable"}
                </p>
                <p>
                  {entry.credential} · Scope: {entry.validationScope}
                </p>
                <p>{entry.evidence}</p>
                <p>
                  Signature expiration ledger:{" "}
                  {entry.signatureExpirationLedger?.toLocaleString() ??
                    "Unavailable"}
                </p>
                {entry.validationEvidence && (
                  <Raw
                    title="Validation evidence"
                    value={entry.validationEvidence}
                  />
                )}
                <ul className={styles.tree}>
                  <Invocation node={entry.invocation} />
                </ul>
                <Raw title="Credential XDR" value={entry.xdr} />
              </details>
            ))}
            <details>
              <summary>
                Envelope signatures · {report.envelopeSignatures.count}
              </summary>
              <p>{report.envelopeSignatures.evidence}</p>
              <p>Validation: {report.envelopeSignatures.validation}</p>
            </details>
          </>
        ) : (
          empty
        )}
      </Card>
      <Card title="Observed calls · Call trace" report={report}>
        {report ? (
          <>
            <p>
              {report.calls.mode === "tree"
                ? "Observed call tree"
                : report.calls.mode === "sequence"
                  ? "Observed sequence · partial trace"
                  : "Unavailable"}
            </p>
            {report.calls.unavailableReason && (
              <p>{report.calls.unavailableReason}</p>
            )}
            <ul className={styles.tree}>
              {report.calls.nodes
                .filter(
                  (node) =>
                    report.calls.mode !== "tree" || node.parentId === null,
                )
                .map((node) => (
                  <Call
                    key={node.id}
                    node={node}
                    nodes={report.calls.nodes}
                    nested={report.calls.mode === "tree"}
                    failure={
                      report.outcome === "failed"
                        ? report.diagnostic.explanation
                        : null
                    }
                  />
                ))}
            </ul>
          </>
        ) : (
          empty
        )}
      </Card>
      <Card title="Footprint" report={report}>
        {report && notComputed(report) && report.footprint.count === null ? (
          <p className={styles.notComputed}>{notComputed(report)}</p>
        ) : report ? (
          <>
            <p>
              <strong>
                {report.footprint.count?.toLocaleString() ?? "Unavailable"}
              </strong>{" "}
              keys ·{" "}
              <strong>
                {report.footprint.serializedBytes?.toLocaleString() ??
                  "Unavailable"}
              </strong>{" "}
              serialized bytes
            </p>
            <p>
              {report.footprint.unavailableReason ??
                report.footprint.measurement}
            </p>
            <div className={styles.keyColumns}>
              <Keys
                name="Read-only"
                entries={report.footprint.readOnly}
                available={report.footprint.count !== null}
              />
              <Keys
                name="Read-write"
                entries={report.footprint.readWrite}
                available={report.footprint.count !== null}
              />
            </div>
          </>
        ) : (
          empty
        )}
      </Card>
      <Card title="Resources" report={report}>
        {report &&
        notComputed(report) &&
        report.resources.cpu.value === null ? (
          <>
            <p className={styles.notComputed}>{notComputed(report)}</p>
            <dl className={styles.metrics}>
              <Metric
                label="Inclusion fee"
                metric={report.resources.fees.inclusion}
                money
              />
            </dl>
          </>
        ) : report ? (
          <>
            <Fees report={report} />
            <dl className={styles.metrics}>
              <Metric label="CPU instructions" metric={report.resources.cpu} />
              <Metric
                label="CPU measured"
                metric={report.resources.cpuConsumed}
              />
              <Metric label="RAM" metric={report.resources.ram} />
              <Metric label="Disk read" metric={report.resources.diskRead} />
              <Metric label="Write" metric={report.resources.write} />
            </dl>
            <p>
              No CPU or RAM usage bar is available without measured consumption
              and a comparable limit.
            </p>
          </>
        ) : (
          empty
        )}
      </Card>
    </div>
  );
}
export default function Page() {
  const { network, setNetwork } = useNetwork();
  const [input, setInput] = useState<"xdr" | "hash">("xdr");
  const [values, setValues] = useState({ xdr: "", hash: "" });
  const [authMode, setAuthMode] = useState<DebugAuthMode>("enforce");
  const [history, setHistory] = useState<DebugReport | null>(null);
  const [simulation, setSimulation] = useState<DebugReport | null>(null);
  const [selected, setSelected] = useState<"history" | "simulation">(
    "simulation",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const n = q.get("network");
    if (n === "testnet" || n === "mainnet") setNetwork(n);
    const exampleNetwork = n === "mainnet" ? "mainnet" : "testnet";
    setValues({
      xdr:
        q.get("example") === "auth"
          ? debugExamples[exampleNetwork].failure
          : (q.get("xdr") ?? ""),
      hash: q.get("hash") ?? "",
    });
    if (q.get("hash")) setInput("hash");
  }, [setNetwork]);
  useEffect(() => {
    request.current?.abort();
    setHistory(null);
    setSimulation(null);
    setError("");
    setBusy(false);
    return () => request.current?.abort();
  }, [network]);
  function invalidate() {
    request.current?.abort();
    setBusy(false);
    setError("");
    setHistory(null);
    setSimulation(null);
  }
  async function inspect(
    action: "history" | "simulate",
    value: string,
    preserveHistory = false,
    mode = authMode,
  ) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    setSimulation(null);
    if (!preserveHistory) setHistory(null);
    else setSelected("history");
    try {
      const response = await fetch("/api/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          network,
          action,
          value: value.trim(),
          ...(action === "simulate" ? { authMode: mode } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(`${data.message}${data.code ? ` (${data.code})` : ""}`);
      if (!controller.signal.aborted) {
        if (action === "history") {
          setHistory(data.result);
          setSelected("history");
        } else {
          setSimulation(data.result);
          setSelected("simulation");
        }
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof Error ? e.message : "The inspection request failed.",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void inspect(input === "hash" ? "history" : "simulate", values[input]);
  }
  function changeMode(mode: DebugAuthMode) {
    request.current?.abort();
    setBusy(false);
    setError("");
    setSimulation(null);
    setAuthMode(mode);
    if (history) setSelected("history");
  }
  const current = selected === "history" ? history : simulation;
  const report = current?.network === network ? current : null;
  const historical = history?.network === network ? history : null;
  return (
    <div className={`debugger-workspace ${styles.workspace}`}>
      <div className="page-heading">
        <div>
          <div className="eyebrow">TRANSACTION DIAGNOSTICS</div>
          <h1>XDR & Simulation Debugger</h1>
          <p>
            Inspect a recorded transaction or simulate against the current
            ledger.
          </p>
        </div>
        <span className="badge">{network} · No submission</span>
      </div>
      <section className={`panel ${styles.form}`}>
        <div
          className={styles.tabs}
          role="tablist"
          aria-label="Transaction input"
          onKeyDown={(event) => {
            if (
              ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
            ) {
              event.preventDefault();
              const next =
                event.key === "Home"
                  ? "xdr"
                  : event.key === "End"
                    ? "hash"
                    : input === "xdr"
                      ? "hash"
                      : "xdr";
              invalidate();
              setInput(next);
              document.getElementById(`tab-${next}`)?.focus();
            }
          }}
        >
          {(["xdr", "hash"] as const).map((kind) => (
            <button
              type="button"
              role="tab"
              id={`tab-${kind}`}
              aria-controls={`input-${kind}`}
              aria-selected={input === kind}
              tabIndex={input === kind ? 0 : -1}
              key={kind}
              onClick={() => {
                invalidate();
                setInput(kind);
              }}
            >
              {kind === "xdr" ? "Transaction XDR" : "Transaction hash"}
            </button>
          ))}
        </div>
        <form onSubmit={submit} aria-busy={busy}>
          <div
            role="tabpanel"
            id={`input-${input}`}
            aria-labelledby={`tab-${input}`}
          >
            <label className="field-label" htmlFor="transaction-input">
              {input === "xdr" ? "Transaction XDR" : "Transaction hash"}
            </label>
            {input === "xdr" ? (
              <textarea
                id="transaction-input"
                rows={2}
                spellCheck={false}
                value={values.xdr}
                placeholder="Paste an unsigned or signed transaction envelope…"
                onChange={(e) => {
                  invalidate();
                  setValues({ ...values, xdr: e.target.value });
                }}
              />
            ) : (
              <input
                id="transaction-input"
                spellCheck={false}
                value={values.hash}
                placeholder="Paste a 64-character transaction hash…"
                onChange={(e) => {
                  invalidate();
                  setValues({ ...values, hash: e.target.value });
                }}
              />
            )}
          </div>
          <div className={styles.controls}>
            <div className={styles.mode}>
              <span>Simulation authorization</span>
              <PillSelect
                value={authMode}
                options={authModeOptions}
                label="Simulation authorization"
                onChange={changeMode}
                className="auth-picker"
              />
            </div>
            <button
              className="primary"
              disabled={busy || !values[input].trim()}
            >
              {busy
                ? "Inspecting…"
                : input === "hash"
                  ? "Look up transaction"
                  : "Simulate transaction"}
              <span className="button-arrow" aria-hidden="true">
                ↗
              </span>
            </button>
          </div>
          <p className={styles.help}>
            {input === "hash"
              ? "Hash lookup reads retained history only. The selected mode applies only if you explicitly simulate."
              : authMode === "enforce"
                ? "Enforce checks Soroban authorization during this simulation. It does not validate envelope-signature thresholds."
                : "Record discovers required authorization without validating signatures. Attached auth must be removed before recording."}
          </p>
        </form>
        <div className="examples">
          <button
            onClick={() => {
              invalidate();
              setInput("xdr");
              setValues({ ...values, xdr: debugExamples[network].failure });
              setAuthMode("enforce");
              void inspect(
                "simulate",
                debugExamples[network].failure,
                false,
                "enforce",
              );
            }}
          >
            Auth failure · live simulation
          </button>
          <button
            onClick={() => {
              invalidate();
              setInput("xdr");
              setValues({ ...values, xdr: debugExamples[network].record });
              setAuthMode("record");
              void inspect(
                "simulate",
                debugExamples[network].record,
                false,
                "record",
              );
            }}
          >
            Discover auth · live (record)
          </button>
        </div>
        {network === "testnet" && (
          <div className="examples" aria-label="Failure examples">
            {failureExamples.map((example) => (
              <button
                key={example.label}
                onClick={() => {
                  invalidate();
                  setInput("xdr");
                  setValues({ ...values, xdr: example.xdr });
                  setAuthMode(example.authMode);
                  void inspect(
                    "simulate",
                    example.xdr,
                    false,
                    example.authMode,
                  );
                }}
              >
                {example.label} · live
              </button>
            ))}
          </div>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
      {historical && simulation?.network === network && (
        <div className={styles.reportSwitch} aria-label="Available reports">
          {historical && (
            <button
              aria-pressed={selected === "history"}
              onClick={() => setSelected("history")}
            >
              Recorded transaction · Ledger{" "}
              {historical.observedLedger.toLocaleString()}
            </button>
          )}
          {simulation?.network === network && (
            <button
              aria-pressed={selected === "simulation"}
              onClick={() => setSelected("simulation")}
            >
              Current simulation · Ledger{" "}
              {simulation.observedLedger.toLocaleString()}
            </button>
          )}
        </div>
      )}
      {report && (
        <section className={`panel ${styles.diagnosis}`} role="status">
          <div className={styles.diagnosisTitle}>
            <h2>
              {report.outcome === "success"
                ? "Execution succeeded"
                : "Execution failed"}
            </h2>
            <span
              className={`${styles.status} ${report.outcome === "success" ? styles.signed : styles.missing_signature}`}
            >
              {report.diagnostic.category}
            </span>
          </div>
          <Provenance report={report} />
          <p>{report.diagnostic.explanation}</p>
          <p>
            <strong>Next step:</strong> {report.diagnostic.action}
          </p>
          {report.restoration?.required && (
            <p>
              <strong>Restoration required before submission.</strong>{" "}
              {report.restoration.evidence}
            </p>
          )}
          {report.hash && (
            <p className={styles.address}>Transaction hash: {report.hash}</p>
          )}
          <Raw
            title="Diagnostic evidence and original code"
            value={{
              code: report.diagnostic.rawCode,
              evidence: report.diagnostic.evidence,
              error: report.error,
            }}
          />
          {historical && (
            <button
              type="button"
              className={styles.smallButton}
              disabled={busy}
              onClick={() =>
                void inspect("simulate", historical.envelopeXdr, true)
              }
            >
              Simulate against current state
            </button>
          )}
        </section>
      )}
      {busy && (
        <p role="status">
          Reading{" "}
          {input === "hash" ? "the selected transaction" : "the current ledger"}
          …
        </p>
      )}
      <Cards report={report} />
    </div>
  );
}
