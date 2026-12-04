export default function Page() {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SCOPE OF WORK</div>
          <h1>Auto-Renew Relayer</h1>
          <p>
            Renew TTL automatically under an explicit spending and sponsorship
            policy.
          </p>
        </div>
        <span className="badge">Soon</span>
      </div>
      <section className="panel">
        <h2>Planned capability</h2>
        <p>
          This module is not active yet. No subscriptions, notifications or
          automatic transactions are created.
        </p>
        <a
          className="card-link"
          href="https://github.com/ceshez/soroban-pulse/blob/main/specs/future-roadmap.md"
        >
          Read the scope of work ↗
        </a>
      </section>
    </>
  );
}
