"use client";
import { useEffect, useRef, useState } from "react";
import { useNetwork } from "../workspace";
import { usePersistedState } from "../persisted-state";
export default function Page() {
  const { network } = useNetwork();
  const [value, setValue] = usePersistedState("pulse.xdr.value", "");
  const [other, setOther] = usePersistedState("pulse.xdr.other", "");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  function invalidate() {
    controller.current?.abort();
    setBusy(false);
    setOutput("");
    setError("");
  }
  useEffect(() => {
    invalidate();
    return () => controller.current?.abort();
  }, [network]);
  async function run(action: string) {
    invalidate();
    const c = new AbortController();
    controller.current = c;
    setBusy(true);
    setError("");
    try {
      async function request(v: string, a: string) {
        const r = await fetch("/api/inspect", {
          method: "POST",
          signal: c.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ value: v, action: a, network }),
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.message);
        return d.result;
      }
      const first = await request(value, action === "diff" ? "decode" : action);
      if (action === "diff") {
        const second = await request(other, "decode");
        const left = JSON.stringify(first, null, 2).split("\n"),
          right = JSON.stringify(second, null, 2).split("\n");
        if (c.signal.aborted) return;
        setOutput(
          left.join("\n") === right.join("\n")
            ? "Envelopes are identical."
            : Array.from(
                { length: Math.max(left.length, right.length) },
                (_, i) =>
                  left[i] === right[i]
                    ? "  " + (left[i] ?? "")
                    : "- " + (left[i] ?? "") + "\n+ " + (right[i] ?? ""),
              ).join("\n"),
        );
      } else if (!c.signal.aborted)
        setOutput(
          typeof first === "string" ? first : JSON.stringify(first, null, 2),
        );
    } catch (e) {
      if (!c.signal.aborted)
        setError(e instanceof Error ? e.message : "Inspection failed.");
    } finally {
      if (!c.signal.aborted) setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">TRANSACTION UTILITIES</div>
          <h1>XDR Tools</h1>
          <p>
            Decode envelopes, encode schema JSON and compare their contents.
          </p>
        </div>
      </div>
      <div className="result-grid">
        <section className="panel">
          <label className="field-label" htmlFor="xdr">
            Envelope XDR or schema JSON
          </label>
          <textarea
            id="xdr"
            rows={8}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              invalidate();
            }}
          />
          <div className="actions">
            <button
              className="primary"
              disabled={busy}
              onClick={() => void run("decode")}
            >
              XDR → JSON
            </button>
            <button disabled={busy} onClick={() => void run("encode")}>
              JSON → XDR
            </button>
          </div>
        </section>
        <section className="panel">
          <label className="field-label" htmlFor="other">
            Second XDR for comparison
          </label>
          <textarea
            id="other"
            rows={8}
            value={other}
            onChange={(e) => {
              setOther(e.target.value);
              invalidate();
            }}
          />
          <div className="actions">
            <button disabled={busy} onClick={() => void run("diff")}>
              Compare XDRs
            </button>
          </div>
        </section>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {output && (
        <section className="panel">
          <h2>Result</h2>
          <pre>{output}</pre>
        </section>
      )}
    </>
  );
}
