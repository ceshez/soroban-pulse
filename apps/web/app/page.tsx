"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useNetwork } from "./workspace";
import { McpServerIcon } from "./icons";
const tools = [
  [
    "/ttl",
    "◷",
    "TTL & Rent Guard",
    "Inspect instance and WASM expiration. Keep contract storage alive.",
    "Inspect a contract",
  ],
  [
    "/debugger",
    "⌘",
    "Simulation Debugger",
    "Understand HostError, authorization and transaction resources.",
    "Debug a transaction",
  ],
  [
    "/mcp",
    <McpServerIcon />,
    "MCP Server · AI / IDE",
    "Bring contract context into Claude Desktop and Cursor.",
    "Connect your editor",
  ],
  [
    "/xdr",
    "⇄",
    "XDR Inspector",
    "Read, convert and compare transaction envelopes.",
    "Inspect XDR",
  ],
] as const;
export default function Overview() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const { network } = useNetwork();
  const router = useRouter();
  function inspect(e: FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (!v) {
      setError("Paste a contract ID or transaction XDR.");
      return;
    }
    router.push(
      (v.startsWith("C") && v.length === 56
        ? "/ttl?contractId="
        : "/debugger?xdr=") +
        encodeURIComponent(v) +
        "&network=" +
        network,
    );
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">STELLAR DEVELOPER WORKSPACE</div>
          <h1>Inspect, understand, and build.</h1>
          <p>Your contracts and transactions, with the context you need.</p>
        </div>
        <span className="badge">Public beta</span>
      </div>
      <section className="panel search-panel">
        <label className="field-label" htmlFor="universal">
          What would you like to inspect?
        </label>
        <form className="quick-search" onSubmit={inspect}>
          <input
            id="universal"
            placeholder="Paste a Contract ID (C…) or Transaction XDR…"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError("");
            }}
            spellCheck={false}
          />
          <button className="primary">
            Inspect{" "}
            <span className="button-arrow" aria-hidden="true">
              ↗
            </span>
          </button>
        </form>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="examples">
          <span>Try an example</span>
          <Link href="/ttl?example=recorded&network=testnet">
            Expired contract · recorded
          </Link>
          <Link href="/ttl?contractId=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC&network=testnet">
            Healthy contract · live check
          </Link>
          <Link href="/debugger?example=auth&network=testnet">
            Failed auth transaction
          </Link>
        </div>
      </section>
      <div className="section-heading">
        <h2>Main tools</h2>
        <span>INSPECT & DEVELOP</span>
      </div>
      <div className="tool-grid">
        {tools.map(([href, icon, title, body, cta]) => (
          <Link className="tool-card" key={href} href={href}>
            <span className="tool-icon" aria-hidden="true">
              {icon}
            </span>
            <h3>{title}</h3>
            <p>{body}</p>
            <span className="card-link">{cta} ↗</span>
          </Link>
        ))}
      </div>
      <div className="section-heading">
        <h2>Explore & monitor</h2>
        <span>SCOPE OF WORK</span>
      </div>
      <div className="tool-grid future-grid">
        {(
          [
            [
              "/watchlist",
              "Watchlist & Alerts",
              "Planned: saved contracts and wallets, TTL warnings and transaction failure alerts.",
            ],
            [
              "/events",
              "Event Explorer",
              "Planned: readable contract events and an open API without a paywall.",
            ],
            [
              "/roadmap",
              "Auto-Renew Relayer",
              "Policy-based TTL renewal and sponsorship.",
            ],
          ] as const
        ).map(([href, title, body]) => (
          <Link className="tool-card" key={href} href={href}>
            <h3>
              {title}
              <span className="soon">Scope of Work / Soon</span>
            </h3>
            <p>{body}</p>
            <span className="card-link">View planned scope ↗</span>
          </Link>
        ))}
      </div>
      <div className="workspace-note">
        <span>◎ Read-only tools work without an account.</span>
        <span>TTL renewal is awaiting verification.</span>
      </div>
    </>
  );
}
