import Link from "next/link";

export default function EventsPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">PHASE 2 · PLANNED</div>
          <h1>Event Explorer</h1>
          <p>Read contract events with the context behind their data.</p>
        </div>
        <span className="badge">Scope of Work / Soon</span>
      </div>
      <section className="panel" aria-labelledby="events-scope">
        <h2 id="events-scope">Planned after the PoC</h2>
        <p>
          Explore events from Testnet and Mainnet contracts in a readable
          interface, or query the same data through an open API without a
          paywall.
        </p>
        <p>
          This page describes upcoming work. Event indexing, queries and the
          public events API are not active yet.
        </p>
      </section>
      <div className="tool-grid future-grid">
        <article className="tool-card">
          <h2>Contract event history</h2>
          <p>
            Collect events with Stellar RPC getEvents. Filter by contract,
            topics and ledger range, with pagination and visible coverage gaps.
          </p>
        </article>
        <article className="tool-card">
          <h2>ScVal to readable JSON</h2>
          <p>
            Use the matching WASM Spec for event names and types. Keep original
            XDR and exact large integers, with clear fallbacks when a spec is
            unavailable.
          </p>
        </article>
        <article className="tool-card">
          <h2>An open events API</h2>
          <p>
            The planned API will share the explorer&apos;s events, cursors and
            coverage without requiring a payment, wallet or login. Usage limits
            will be documented publicly.
          </p>
        </article>
      </div>
      <div className="workspace-note scope-note">
        <Link className="card-link" href="/debugger">
          Inspect a transaction now ↗
        </Link>
        <a
          className="card-link"
          href="https://github.com/ceshez/soroban-pulse/blob/main/specs/future-roadmap.md#m2--soroban-event-indexer--decoder"
        >
          Read the planned scope ↗
        </a>
      </div>
    </>
  );
}
