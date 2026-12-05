import Link from "next/link";

export default function WatchlistPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">PHASE 2 · PLANNED</div>
          <h1>Watchlist & Alerts</h1>
          <p>Keep contract health and transaction failures in view.</p>
        </div>
        <span className="badge">Scope of Work / Soon</span>
      </div>
      <section className="panel" aria-labelledby="watchlist-scope">
        <h2 id="watchlist-scope">Planned after the PoC</h2>
        <p>
          Save Contract IDs and wallets to your watchlist on Testnet or Mainnet.
          Choose which addresses to monitor and where to receive alerts.
        </p>
        <p>
          This page describes upcoming work. Watchlists, background monitoring
          and notifications are not active yet.
        </p>
      </section>
      <div className="tool-grid future-grid">
        <article className="tool-card">
          <h2>Your saved addresses</h2>
          <p>
            Keep contracts and wallets by account and network. Saving an address
            and enabling alerts will be separate choices.
          </p>
        </article>
        <article className="tool-card">
          <h2>Background health checks</h2>
          <p>
            Monitor contract WASM and instance TTL, plus failed transactions and
            recognized wallet activity, even when the dashboard is closed.
          </p>
          <p>
            Wallets will be monitored for activity; TTL applies to contracts.
          </p>
        </article>
        <article className="tool-card">
          <h2>Alerts where you work</h2>
          <p>
            Choose Webhook, Telegram or Discord. Alerts will explain the TTL
            threshold or transaction failure, with retries for delivery
            failures.
          </p>
        </article>
      </div>
      <div className="workspace-note scope-note">
        <Link className="card-link" href="/ttl">
          Inspect contract TTL now ↗
        </Link>
        <a
          className="card-link"
          href="https://github.com/ceshez/soroban-pulse/blob/main/specs/future-roadmap.md#m3--wallet--transaction-watcher"
        >
          Read the planned scope ↗
        </a>
      </div>
    </>
  );
}
