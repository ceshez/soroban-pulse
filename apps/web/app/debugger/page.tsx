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
import { usePersistedState } from "../persisted-state";
import { debugExamples, failureExamples, successHash } from "./examples";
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
// The host reports the contract's own message as the first item of the
// error event data; the remaining items are the values it attached.
function hostMessage(report: DebugReport) {
  for (const item of report.diagnostic.evidence) {
    try {
      const parsed = JSON.parse(item) as { data?: unknown };
      const data = Array.isArray(parsed.data) ? parsed.data : [parsed.data];
      if (typeof data[0] === "string")
        return { message: data[0], values: data.slice(1).map(String) };
    } catch {
      // Plain host error strings are not JSON.
    }
  }
  return null;
}
function failureTitle(report: DebugReport) {
  const code = report.diagnostic.rawCode ?? report.error ?? "";
  const host = hostMessage(report);
  const contract = code.match(/Error\(Contract, #(\d+)\)/);
  if (contract)
    return `Contract error #${contract[1]}${host ? ` · ${host.message}` : ""}`;
  if (/non-existing value for contract instance/.test(host?.message ?? ""))
    return "Contract not deployed on this network";
  if (/UnexpectedType/.test(code)) return "Wrong argument type";
  if (/symbol not found/.test(host?.message ?? ""))
    return `Unknown function${host?.values[0] ? ` "${host.values[0]}"` : ""}`;
  if (report.diagnostic.category === "auth")
    return "Missing or invalid authorization";
  if (report.diagnostic.category === "budget")
    return "Resource budget exceeded";
  if (report.diagnostic.category === "storage")
    return "Ledger entry unavailable";
  return host?.message ?? "Execution failed";
}
// The failing call is the deepest unsuccessful node; its unsuccessful
// parents only propagate the error.
function failingCallId(report: DebugReport) {
  const failed = report.calls.nodes.filter((node) => !node.successful);
  const leaf = failed.filter(
    (node) =>
      !node.children.some((id) => failed.some((other) => other.id === id)),
  );
  return [...(leaf.length ? leaf : failed)].sort((a, b) => b.order - a.order)[0]
    ?.id;
}
function FailurePoint({
  report,
  node,
}: {
  report: DebugReport;
  node: DebugCall | undefined;
}) {
  const host = hostMessage(report);
  return (
    <div className={styles.failurePoint} role="alert">
      <p className={styles.failureStep}>
        <span className={styles.failurePill}>✕ Failed here</span>
        {node
          ? `Step ${node.order + 1} of ${report.calls.nodes.length} · ${node.function}()`
          : "Before any contract call was observed"}
      </p>
      <h3>{failureTitle(report)}</h3>
      {node && (
        <p className={styles.address}>
          Contract <span className={styles.mono}>{node.contract}</span>
        </p>
      )}
      <dl className={styles.failureFacts}>
        <div>
          <dt>Why</dt>
          <dd>{report.diagnostic.explanation}</dd>
        </div>
        <div>
          <dt>Host error</dt>
          <dd className={styles.mono}>
            {report.diagnostic.rawCode ?? report.error ?? "Unavailable"}
          </dd>
        </div>
        {host && (
          <div>
            <dt>Contract message</dt>
            <dd>
              “{host.message}”
              {host.values.length > 0 && (
                <span className={styles.mono}>
                  {" "}
                  · values: {host.values.join(", ")}
                </span>
              )}
            </dd>
          </div>
        )}
        {node && node.arguments !== null && (
          <div>
            <dt>Called with</dt>
            <dd className={styles.mono}>{JSON.stringify(node.arguments)}</dd>
          </div>
        )}
        <div>
          <dt>How to fix</dt>
          <dd>{report.diagnostic.action}</dd>
        </div>
      </dl>
    </div>
  );
}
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
  failingId,
}: {
  node: DebugCall;
  nodes: DebugCall[];
  nested: boolean;
  failingId: string | undefined;
}) {
  const failedHere = node.id === failingId;
  return (
    <li className={failedHere ? styles.failedNode : undefined}>
      <details>
        <summary>
          <span className={styles.callSummary}>
            <strong>{node.function}</strong>{" "}
            <span className={styles.mono}>{short(node.contract)}</span>
            <span
              className={`${styles.callStatus} ${node.successful ? styles.callSuccess : styles.callFailure}`}
            >
              {node.successful
                ? "OK"
                : failedHere
                  ? "✕ Failed here"
                  : "Error propagated"}
            </span>
          </span>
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
                  failingId={failingId}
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
function CpuUsage({ report }: { report: DebugReport }) {
  const { cpu, cpuConsumed } = report.resources;
  const used = Number(cpuConsumed.value);
  const budget = Number(cpu.value);
  if (cpuConsumed.value === null || cpu.value === null || !(budget > 0))
    return (
      <p>
        No CPU usage bar is available without measured consumption and a
        comparable budget.
      </p>
    );
  const percent = Math.min(100, Math.round((used / budget) * 1000) / 10);
  return (
    <>
      <div
        className={styles.feeBar}
        role="img"
        aria-label={`CPU used ${percent}% of its instruction budget.`}
      >
        <span style={{ width: `${percent}%` }} />
        <span style={{ width: `${100 - percent}%` }} />
      </div>
      <p className={styles.legend}>
        CPU used {percent}% of its budget ({used.toLocaleString()} of{" "}
        {budget.toLocaleString()} instructions).
      </p>
    </>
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
    complete && total > 0n && fees.total.meaning === "estimate"
      ? Number((BigInt(resource) * 10000n) / total) / 100
      : null;
  return (
    <>
      <div className={styles.total}>
        <span>
          {fees.total.meaning === "consumed"
            ? "Total fee · charged by the network"
            : `Total fee · ${fees.total.meaning}`}
        </span>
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
    ? "Not available · the transaction did not complete. Soroban stops at the failing call, so it returns no footprint or resource usage. Fix the failure shown in the call trace and simulate again."
    : null;
}
function Card({
  title,
  report,
  children,
  failed = false,
}: {
  title: string;
  report: DebugReport | null;
  children: ReactNode;
  failed?: boolean;
}) {
  return (
    <section
      className={`panel ${styles.card} ${failed ? styles.cardFailed : ""}`}
    >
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
      <Card
        title="Observed calls · Call trace"
        report={report}
        failed={report?.outcome === "failed"}
      >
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
            {report.outcome === "failed" && (
              <FailurePoint
                report={report}
                node={report.calls.nodes.find(
                  (node) => node.id === failingCallId(report),
                )}
              />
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
                    failingId={failingCallId(report)}
                  />
                ))}
            </ul>
          </>
        ) : (
          empty
        )}
      </Card>
      <Card title="Footprint" report={report}>
        {report && notComputed(report) ? (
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
        {report && notComputed(report) ? (
          <p className={styles.notComputed}>{notComputed(report)}</p>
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
            <CpuUsage report={report} />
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
  const [input, setInput] = usePersistedState<"xdr" | "hash">(
    "pulse.debugger.input",
    "xdr",
  );
  const [values, setValues] = usePersistedState("pulse.debugger.values", {
    xdr: "",
    hash: "",
  });
  const [authMode, setAuthMode] = usePersistedState<DebugAuthMode>(
    "pulse.debugger.authMode",
    "enforce",
  );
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
    const xdr =
      q.get("example") === "auth"
        ? debugExamples[exampleNetwork].failure
        : q.get("xdr");
    const hash = q.get("hash");
    // Links with explicit inputs win; otherwise keep what this tab saved.
    if (xdr || hash) {
      setValues({ xdr: xdr ?? "", hash: hash ?? "" });
      setInput(hash ? "hash" : "xdr");
    }
  }, [setNetwork, setValues, setInput]);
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
                ? "Enforce runs the transaction as the network would: every require_auth must be satisfied by the auth entries already attached, or the call fails at that point. Use it to check a transaction before signing or submitting."
                : authMode === "record"
                  ? "Record runs the transaction as if every signer approved and lists which addresses must authorize which calls. It never fails on missing auth and validates no signature. Use it to build auth entries; the transaction must not carry auth yet."
                  : "Record non-root is Record, but also lets a contract that is not the top-level call request auth from the source account. Use it for wallet or account-contract flows; it validates no signature."}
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
          <div className="examples" aria-label="Success example">
            <button
              onClick={() => {
                invalidate();
                setInput("hash");
                setValues({ ...values, hash: successHash.testnet });
                void inspect("history", successHash.testnet);
              }}
            >
              Successful transaction · recorded
            </button>
          </div>
        )}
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
        <section
          className={`panel ${styles.diagnosis} ${report.outcome === "failed" ? styles.diagnosisFailed : ""}`}
          role="status"
        >
          <div className={styles.diagnosisTitle}>
            <h2>
              {report.outcome === "success"
                ? "Execution succeeded"
                : "Transaction failed"}
            </h2>
            <span
              className={`${styles.status} ${report.outcome === "success" ? styles.signed : styles.missing_signature}`}
            >
              {report.diagnostic.category}
            </span>
          </div>
          <Provenance report={report} />
          {report.outcome === "failed" ? (
            <div className={styles.whyFailed}>
              <p className={styles.failureStep}>
                <span className={styles.failurePill}>✕ Failed</span>
                Why did it fail?
              </p>
              <p className={styles.failureHeadline}>
                Failed because: {failureTitle(report)}
              </p>
              <p>{report.diagnostic.explanation}</p>
              <p>
                <strong>How to fix:</strong> {report.diagnostic.action}
              </p>
              <p className={styles.legend}>
                The call trace below marks the exact call where it stopped.
              </p>
            </div>
          ) : (
            <>
              <p>{report.diagnostic.explanation}</p>
              <p>
                <strong>Next step:</strong> {report.diagnostic.action}
              </p>
            </>
          )}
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
