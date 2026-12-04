"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { PulseNetwork } from "@pulse/core";
import WalletControls from "./wallet-controls";
const Context = createContext<{
  network: PulseNetwork;
  setNetwork: (n: PulseNetwork) => void;
}>({ network: "testnet", setNetwork: () => {} });
export const useNetwork = () => useContext(Context);
const nav = [
  ["/", "Overview", "⌂"],
  ["/ttl", "TTL & Rent Guard", "◷"],
  ["/debugger", "Simulation Debugger", "⌘"],
  ["/xdr", "XDR Tools", "⇄"],
  ["/watchlist", "Watchlist & Alerts", "◎"],
  ["/events", "Event Explorer", "≋"],
] as const;
export default function Workspace({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [network, setNetwork] = useState<PulseNetwork>("testnet");
  const [collapsed, setCollapsed] = useState(false);
  return (
    <Context.Provider value={{ network, setNetwork }}>
      <div className={collapsed ? "workspace collapsed" : "workspace"}>
        <a className="skip-link" href="#workspace-main">
          Skip to workspace
        </a>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="brand-symbol">∿</span>Soroban{" "}
            <strong>Pulse</strong>
            <span className="badge">v0.1 beta</span>
          </Link>
          <div className="topbar-actions">
            <label className="network-label">
              <span className="network-dot">●</span>
              <select
                aria-label="Network"
                value={network}
                onChange={(e) => setNetwork(e.target.value as PulseNetwork)}
              >
                <option value="testnet">Testnet</option>
                <option value="mainnet">Mainnet</option>
              </select>
            </label>
            <WalletControls key={network} network={network} />
          </div>
        </header>
        <aside className="sidebar">
          <div className="sidebar-label">
            <span>WORKSPACE</span>
            <button
              aria-label={
                collapsed ? "Expand navigation" : "Collapse navigation"
              }
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              ☰
            </button>
          </div>
          <nav aria-label="Tools">
            {nav.map(([href, label, icon]) => (
              <Link
                key={href}
                href={href}
                title={label}
                aria-current={pathname === href ? "page" : undefined}
              >
                <span className="nav-icon" aria-hidden="true">
                  {icon}
                </span>
                <span className="nav-label">{label}</span>
                {["/watchlist", "/events"].includes(href) && (
                  <span className="soon">Soon</span>
                )}
              </Link>
            ))}
          </nav>
          <div className="sidebar-footer">
            <Link href="/mcp" aria-label="MCP Server Setup">
              ↗ <span>MCP Server Setup</span>
            </Link>
            <a
              aria-label="Documentation"
              href="https://github.com/ceshez/soroban-pulse/tree/main/specs"
              target="_blank"
              rel="noreferrer"
            >
              ↗ <span>Documentation</span>
            </a>
            <a
              aria-label="GitHub"
              href="https://github.com/ceshez/soroban-pulse"
              target="_blank"
              rel="noreferrer"
            >
              ↗ <span>GitHub</span>
            </a>
            <p>Built for Stellar developers</p>
          </div>
        </aside>
        <main className="main-content" id="workspace-main">
          {children}
        </main>
      </div>
    </Context.Provider>
  );
}
