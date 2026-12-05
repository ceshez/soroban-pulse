"use client";

import Link from "next/link";
import { useState } from "react";
import { ttlExamples } from "../ttl/ttl-examples";
import styles from "./mcp.module.css";

const config = JSON.stringify(
  {
    mcpServers: {
      "soroban-pulse": {
        command: "node",
        args: ["C:/path/to/soroban-pulse/apps/mcp-server/dist/index.js"],
        env: {
          STELLAR_TESTNET_RPC_URL: "https://soroban-testnet.stellar.org",
          STELLAR_MAINNET_RPC_URL: "https://stellar.api.onfinality.io/public",
        },
      },
    },
  },
  null,
  2,
);
const examples = [
  {
    name: "Check contract TTL",
    tool: "check_contract_ttl",
    args: { network: "testnet", contractId: ttlExamples.healthyTestnet },
    note: "Read instance and WASM expiry, with the network, observed ledger and available time estimates.",
  },
  {
    name: "Simulate an envelope",
    tool: "debug_soroban_xdr",
    args: {
      network: "mainnet",
      kind: "xdr",
      value: "<paste transaction envelope XDR>",
      authMode: "enforce",
    },
    note: "Replace the XDR placeholder. Enforce is the default; record and record_allow_nonroot discover authorization without validating signatures.",
  },
  {
    name: "Read a recorded transaction",
    tool: "debug_soroban_xdr",
    args: {
      network: "testnet",
      kind: "hash",
      value: "db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe",
    },
    note: "History depends on RPC retention. Omit authMode for hash. To simulate current state, make a separate XDR call with the recovered envelope.",
  },
] as const;

export default function Page() {
  const [copyState, setCopyState] = useState<
    "idle" | "pending" | "success" | "error"
  >("idle");

  async function copyConfiguration() {
    setCopyState("pending");
    try {
      await navigator.clipboard.writeText(config);
      setCopyState("success");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <div className={styles.workspace}>
      <div className="page-heading">
        <div>
          <div className="eyebrow">AI / IDE</div>
          <h1>MCP Server Setup</h1>
          <p>
            Read contract TTL and debug Soroban transactions from your editor.
          </p>
        </div>
        <span className="badge">Local · Read-only</span>
      </div>
      <p className={styles.acceptance}>
        Both tools are verified with the official MCP protocol client. Real
        Claude Desktop and Cursor acceptance is still pending (G9).
      </p>
      <div className={styles.setup}>
        <section className="panel" aria-labelledby="mcp-build">
          <h2 id="mcp-build">1. Build the local server</h2>
          <p>In your clone, install dependencies and build core and MCP.</p>
          <pre tabIndex={0} aria-label="Build commands">
            {
              "npm install\nnpm run build -w @pulse/core\nnpm run build -w @pulse/mcp-server"
            }
          </pre>
          <h2>2. Configure your client</h2>
          <dl className={styles.clients}>
            <div>
              <dt>Claude Desktop</dt>
              <dd>
                Open app Settings → Developer → Edit Config. Add the server
                entry under mcpServers in claude_desktop_config.json. Save,
                fully quit and restart the client, then check its connected
                tools.{" "}
                <a href="https://modelcontextprotocol.io/docs/develop/connect-local-servers">
                  Official setup guide ↗
                </a>
              </dd>
            </div>
            <div>
              <dt>Cursor</dt>
              <dd>
                Add the configuration to .cursor/mcp.json in your project, or
                ~/.cursor/mcp.json for all projects. Reload the MCP connection
                and check its tool list in MCP settings.{" "}
                <a href="https://cursor.com/guides/coding-agent-mcp">
                  Official MCP guide ↗
                </a>
              </dd>
            </div>
          </dl>
          <p>
            Merge this entry with existing servers. Replace the example path
            with your clone&apos;s absolute path. If Node is not on the
            client&apos;s PATH, use its absolute executable path too.
          </p>
          <p>
            Both networks are configured. Each call still requires an explicit
            <code> network</code>. The server reads RPC variables from its
            process environment, without loading .env.local.
          </p>
        </section>
        <section className="panel" aria-labelledby="mcp-config">
          <div className={styles.configHeading}>
            <h2 id="mcp-config">Client configuration</h2>
            <button
              type="button"
              className="primary"
              disabled={copyState === "pending"}
              onClick={() => void copyConfiguration()}
            >
              {copyState === "pending"
                ? "Copying…"
                : copyState === "success"
                  ? "Copied configuration"
                  : copyState === "error"
                    ? "Retry copy"
                    : "Copy configuration"}
            </button>
          </div>
          <pre tabIndex={0} aria-label="MCP client configuration">
            {config}
          </pre>
          <p
            role="status"
            className={
              copyState === "error" ? styles.copyError : styles.copyStatus
            }
          >
            {copyState === "success"
              ? "Configuration copied. Replace the example path before saving."
              : copyState === "error"
                ? "Clipboard access failed. Retry or select and copy the configuration above manually."
                : "Use the same server entry for Claude Desktop and Cursor."}
          </p>
        </section>
      </div>
      <section className="panel" aria-labelledby="mcp-verify">
        <h2 id="mcp-verify">3. Verify the two tools</h2>
        <p>
          List tools and confirm <code>check_contract_ttl</code> and{" "}
          <code>debug_soroban_xdr</code>. Use these JSON arguments in a tool
          call, selecting Testnet or Mainnet explicitly for each request.
        </p>
        <div className={styles.examples}>
          {examples.map((example) => (
            <article key={example.name}>
              <h3>{example.name}</h3>
              <code className={styles.toolName}>{example.tool}</code>
              <pre tabIndex={0} aria-label={`${example.name} arguments`}>
                {JSON.stringify(example.args, null, 2)}
              </pre>
              <p>{example.note}</p>
            </article>
          ))}
        </div>
        <p>
          Results preserve the core report, origin and observed ledger. A failed
          simulation is a valid report; malformed input, unavailable history and
          RPC failures are separate tool errors. Reads and simulations do not
          require a wallet, login or transaction submission.
        </p>
        <div className={styles.links}>
          <Link className="card-link" href="/debugger">
            Open Simulation Debugger ↗
          </Link>
          <a
            className="card-link"
            href="https://github.com/ceshez/soroban-pulse/blob/main/apps/mcp-server/README.md"
          >
            Read server setup and troubleshooting ↗
          </a>
        </div>
      </section>
    </div>
  );
}
