"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ttlExamples } from "../ttl/ttl-examples";
import styles from "./mcp.module.css";

const localConfig = JSON.stringify(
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
    note: "Read instance and WASM expiry, observed ledger and available time estimates.",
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
    note: "The report includes diagnosis, call trace, authorization evidence, footprint and resources.",
  },
  {
    name: "Read a recorded transaction",
    tool: "debug_soroban_xdr",
    args: {
      network: "testnet",
      kind: "hash",
      value: "db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe",
    },
    note: "History is read without resimulation. To simulate current state, make a separate XDR call.",
  },
] as const;

function CopyButton({
  value,
  label,
  onState,
}: {
  value: string;
  label: string;
  onState: (state: "success" | "error") => void;
}) {
  return (
    <button
      type="button"
      className="primary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          onState("success");
        } catch {
          onState("error");
        }
      }}
    >
      {label}
    </button>
  );
}

export default function Page() {
  const [remoteUrl, setRemoteUrl] = useState("");
  useEffect(() => {
    setRemoteUrl(`${window.location.origin}/api/mcp`);
  }, []);
  const remoteConfig = JSON.stringify(
    { mcpServers: { "soroban-pulse": { url: remoteUrl } } },
    null,
    2,
  );
  const [copyState, setCopyState] = useState<"idle" | "success" | "error">(
    "idle",
  );
  const [configState, setConfigState] = useState<"idle" | "success" | "error">(
    "idle",
  );

  return (
    <div className={styles.workspace}>
      <div className="page-heading">
        <div>
          <div className="eyebrow">AI / IDE</div>
          <h1>MCP Server</h1>
          <p>
            Give your AI coding client the same Soroban diagnostics as the
            dashboard.
          </p>
        </div>
        <span className="badge">Remote + Local · Read-only</span>
      </div>
      <p className={styles.acceptance}>
        Recommended: connect by URL. No repository clone, build or RPC key is
        required. Local stdio remains available for offline or private setups.
      </p>

      <div className={styles.setup}>
        <section className="panel" aria-labelledby="mcp-remote">
          <h2 id="mcp-remote">1. Connect by URL</h2>
          <p>
            Add this remote MCP endpoint in a client that supports Streamable
            HTTP. The server is read-only and exposes the same two tools as the
            local integration.
          </p>
          <div className={styles.urlRow}>
            <code>{remoteUrl || "Loading endpoint…"}</code>
            <CopyButton
              value={remoteUrl}
              label={copyState === "success" ? "Copied URL" : "Copy URL"}
              onState={setCopyState}
            />
          </div>
          <p
            role="status"
            className={
              copyState === "error" ? styles.copyError : styles.copyStatus
            }
          >
            {copyState === "error"
              ? "Clipboard access failed. Select the URL and copy it manually."
              : "Use the URL in the remote MCP/server section of your client."}
          </p>
          <dl className={styles.clients}>
            <div>
              <dt>Claude Desktop</dt>
              <dd>
                Open Settings → Connectors or MCP servers, choose a remote
                server, and paste the URL. If your version only accepts local
                servers, use the local option below.
              </dd>
            </div>
            <div>
              <dt>Cursor</dt>
              <dd>
                Open Settings → MCP, add a new remote server, paste the URL and
                reload the connection. Confirm that both tools appear.
              </dd>
            </div>
          </dl>
          <p className={styles.note}>
            A deployment may require a Bearer token. In that case, add the token
            through the client&apos;s secure headers/authentication field; never
            put it in a shared URL or prompt.
          </p>
        </section>

        <section className="panel" aria-labelledby="mcp-remote-config">
          <div className={styles.configHeading}>
            <h2 id="mcp-remote-config">Remote configuration example</h2>
            <CopyButton
              value={remoteConfig}
              label={
                configState === "success"
                  ? "Copied configuration"
                  : "Copy configuration"
              }
              onState={setConfigState}
            />
          </div>
          <pre tabIndex={0} aria-label="Remote MCP configuration">
            {remoteConfig}
          </pre>
          <p
            role="status"
            className={
              configState === "error" ? styles.copyError : styles.copyStatus
            }
          >
            {configState === "error"
              ? "Clipboard access failed. Select and copy the JSON manually."
              : "Some clients use a visual form instead of this JSON shape; the endpoint is the same."}
          </p>
          <p>
            After connecting, list tools and confirm{" "}
            <code>check_contract_ttl</code> and <code>debug_soroban_xdr</code>.
            Every call must include
            <code> network</code> as <code>testnet</code> or{" "}
            <code>mainnet</code>.
          </p>
        </section>
      </div>

      <section className="panel" aria-labelledby="mcp-local">
        <h2 id="mcp-local">2. Optional local mode</h2>
        <p>
          Use this when you want the MCP process to run on your own machine. You
          do not need the entire project in the client, but you do need the
          built MCP server and its Node runtime.
        </p>
        <pre tabIndex={0} aria-label="Local MCP build commands">
          {
            "npm install\nnpm run build -w @pulse/core\nnpm run build -w @pulse/mcp-server"
          }
        </pre>
        <p>
          Then configure the client with <code>command: node</code> and the
          generated MCP server path. The local process reads the two public RPC
          endpoint variables from its environment and writes protocol messages
          only to stdout.
        </p>
        <details>
          <summary>Show local configuration example</summary>
          <pre tabIndex={0} aria-label="Local MCP configuration">
            {localConfig}
          </pre>
        </details>
      </section>

      <section className="panel" aria-labelledby="mcp-tools">
        <h2 id="mcp-tools">3. Use the tools in your work</h2>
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
          Ask your AI client to inspect the result, then open the dashboard when
          you want the visual report: diagnosis banner, nested call trace,
          authorization statuses, footprint and resource evidence. A failed
          simulation is still a valid report; malformed input, missing history
          and RPC failures remain separate errors.
        </p>
        <div className={styles.links}>
          <Link className="card-link" href="/debugger">
            Open Simulation Debugger ↗
          </Link>
          <a href="https://modelcontextprotocol.io/docs" className="card-link">
            MCP protocol documentation ↗
          </a>
        </div>
      </section>
    </div>
  );
}
