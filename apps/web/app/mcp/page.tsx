"use client";
import { useState } from "react";
export default function Page() {
  const [copied, setCopied] = useState(false);
  const config = JSON.stringify(
    {
      mcpServers: {
        "soroban-pulse": {
          command: "node",
          args: ["C:/path/to/soroban-pulse/apps/mcp-server/dist/index.js"],
          env: {
            STELLAR_TESTNET_RPC_URL: "https://soroban-testnet.stellar.org",
          },
        },
      },
    },
    null,
    2,
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">AI / IDE</div>
          <h1>MCP Server Setup</h1>
          <p>Connect your editor to the same contract context.</p>
        </div>
      </div>
      <section className="panel">
        <h2>1. Build the local server</h2>
        <pre>npm install{"\n"}npm run build</pre>
        <h2>2. Add the server configuration</h2>
        <p>
          Use Claude Desktop’s developer configuration or Cursor’s MCP settings.
          Replace the example path with the absolute path of your clone.
        </p>
        <pre>{config}</pre>
        <button
          onClick={() =>
            void navigator.clipboard
              .writeText(config)
              .then(() => setCopied(true))
          }
        >
          {copied ? "Copied" : "Copy configuration"}
        </button>
        <h2 style={{ marginTop: 24 }}>3. Restart and verify tools</h2>
        <p>
          The local MCP implementation is still in progress. Check the server’s
          tool list before relying on check_contract_ttl or debug_soroban_xdr.
          The server must log only protocol messages to stdout.
        </p>
        <a
          className="card-link"
          href="https://github.com/ceshez/soroban-pulse/blob/main/specs/mcp-server.md"
        >
          Read the MCP contract ↗
        </a>
      </section>
    </>
  );
}
