"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useNetwork } from "./workspace";
import { McpServerIcon, WorkspaceIcon } from "./icons";
const tools = [
  [
    "/ttl",
    <WorkspaceIcon name="ttl" />,
    "TTL & Rent Guard",
    "Inspect instance and WASM expiration. Keep contract storage alive.",
    "Inspect a contract",
  ],
  [
    "/debugger",
    <WorkspaceIcon name="debugger" />,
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
    <WorkspaceIcon name="xdr" />,
    "XDR Inspector",
    "Read, convert and compare transaction envelopes.",
    "Inspect XDR",
  ],
] as const;
export default function Overview() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [motionPaused, setMotionPaused] = useState(false);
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
    <div className="nexar-overview">
      <div className="page-heading overview-heading" data-motion-paused={motionPaused}>
        <svg
          className="nexar-paths"
          viewBox="0 0 480 150"
          preserveAspectRatio="xMaxYMid slice"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          {Array.from({ length: 5 }, (_, index) => {
            const d = `M-20 ${142 + index * 11} C100 ${135 + index * 5} 144 ${20 + index * 9} 248 ${46 + index * 8} S394 ${104 + index * 5} 500 ${-12 + index * 9}`;
            return (
              <g key={index} className="nexar-path-lane">
                <path className="nexar-path-track" d={d} />
                <path className="nexar-path-beam" pathLength="100" d={d} />
              </g>
            );
          })}
        </svg>
        <div>
          <div className="eyebrow">STELLAR DEVELOPER WORKSPACE</div>
          <h1>
            <span className="overview-word">Inspect,</span>{" "}
            <span className="overview-word">understand,</span> and{" "}
            <span className="overview-word">build.</span>
          </h1>
          <p>Your contracts and transactions, with the context you need.</p>
        </div>
        <button
          type="button"
          className="beam-motion-control"
          aria-label={motionPaused ? "Resume background animation" : "Pause background animation"}
          onClick={() => setMotionPaused((paused) => !paused)}
          title={motionPaused ? "Resume background animation" : "Pause background animation"}
        >
          {motionPaused ? (
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m7 4 9 6-9 6V4Z" /></svg>
          ) : (
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M7 5v10m6-10v10" /></svg>
          )}
        </button>
      </div>
      <section className="panel search-panel">
        <label className="field-label" htmlFor="universal">
          What would you like to inspect?
        </label>
        <form className="quick-search" onSubmit={inspect}>
          <span className="overview-search-icon"><WorkspaceIcon name="search" /></span>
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
              <WorkspaceIcon name="arrow" />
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
            <span className="ink-underline">Expired contract · recorded</span>
          </Link>
          <Link href="/ttl?contractId=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC&network=testnet">
            <span className="ink-underline">Healthy contract · live check</span>
          </Link>
          <Link href="/debugger?example=auth&network=testnet">
            <span className="ink-underline">Failed auth transaction</span>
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
            <h3>{title}{href === "/mcp" && <span className="ai-tag"><WorkspaceIcon name="sparkle" /> IA</span>}</h3>
            <p>{body}</p>
            <span className="card-link">
              <span className="ink-underline">{cta}</span>
              <WorkspaceIcon name="arrow" />
            </span>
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
            <span className="future-icon" aria-hidden="true"><WorkspaceIcon name={href === "/watchlist" ? "watchlist" : href === "/events" ? "events" : "renew"} /></span>
            <div className="future-content">
            <h3>
              {title}
              <span className="soon">Scope of Work / Soon</span>
            </h3>
            <p>{body}</p>
            <span className="card-link">
              <span className="ink-underline">View planned scope</span>
              <WorkspaceIcon name="arrow" />
            </span>
            </div>
          </Link>
        ))}
      </div>
      <div className="workspace-note">
        <span>◎ Read-only tools work without an account.</span>
        <span>Nothing is signed or submitted.</span>
      </div>
    </div>
  );
}
