"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { PulseNetwork } from "@pulse/core";
import WalletControls from "./wallet-controls";
import { McpServerIcon, WorkspaceIcon } from "./icons";
const Context = createContext<{
  network: PulseNetwork;
  setNetwork: (n: PulseNetwork) => void;
}>({ network: "testnet", setNetwork: () => {} });
export const useNetwork = () => useContext(Context);
const nav = [
  ["/", "Overview", "overview"],
  ["/ttl", "TTL & Rent Guard", "ttl"],
  ["/debugger", "Simulation Debugger", "debugger"],
  ["/xdr", "XDR Tools", "xdr"],
  ["/watchlist", "Watchlist & Alerts", "watchlist"],
  ["/events", "Event Explorer", "events"],
] as const;

function NetworkSelect({
  network,
  onChange,
}: {
  network: PulseNetwork;
  onChange: (network: PulseNetwork) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const options: Array<{ value: PulseNetwork; label: string }> = [
    { value: "testnet", label: "Testnet" },
    { value: "mainnet", label: "Mainnet" },
  ];
  const selectedLabel = options.find(
    (option) => option.value === network,
  )?.label;

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    setOpen(true);
    const selectedIndex = options.findIndex(
      (option) => option.value === network,
    );
    window.requestAnimationFrame(() =>
      optionRefs.current[selectedIndex]?.focus(),
    );
  };

  const handleOptionKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = (index + delta + options.length) % options.length;
      optionRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      className={`network-picker ${network}${open ? " open" : ""}`}
    >
      <button
        ref={triggerRef}
        type="button"
        className="network-trigger"
        aria-label={`Network: ${selectedLabel}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="network-options"
        onClick={() => setOpen(!open)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="network-dot" aria-hidden="true" />
        <span className="network-value">{selectedLabel}</span>
        <span className="network-chevron" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </span>
      </button>
      {open && (
        <div
          className="network-options"
          id="network-options"
          role="listbox"
          aria-label="Network"
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              type="button"
              role="option"
              aria-selected={network === option.value}
              className="network-option"
              onClick={() => {
                onChange(option.value);
                setOpen(false);
                triggerRef.current?.focus();
              }}
              onKeyDown={(event) => handleOptionKeyDown(event, index)}
            >
              <span className="network-option-dot" aria-hidden="true" />
              <span>{option.label}</span>
              {network === option.value && (
                <svg
                  className="network-option-check"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Workspace({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [network, setNetwork] = useState<PulseNetwork>("testnet");
  const [collapsed, setCollapsed] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);

  // The moving highlight is decorative; the route remains the source of truth.
  useEffect(() => {
    const sidebar = sidebarRef.current;
    const indicator = indicatorRef.current;
    if (!sidebar || !indicator) return;

    const active = sidebar.querySelector<HTMLAnchorElement>(
      'a[aria-current="page"]',
    );
    if (!active) {
      delete sidebar.dataset.indicatorReady;
      return;
    }

    const measure = () => {
      const parent = sidebar.getBoundingClientRect();
      const rect = active.getBoundingClientRect();
      indicator.style.width = `${rect.width}px`;
      indicator.style.height = `${rect.height}px`;
      indicator.style.transform = `translate3d(${rect.left - parent.left - sidebar.clientLeft + sidebar.scrollLeft}px, ${rect.top - parent.top - sidebar.clientTop + sidebar.scrollTop}px, 0)`;
      sidebar.dataset.indicatorReady = "true";
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sidebar);
    observer.observe(active);
    const nav = sidebar.querySelector("nav");
    const footer = sidebar.querySelector(".sidebar-footer");
    if (nav) observer.observe(nav);
    if (footer) observer.observe(footer);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pathname, collapsed]);

  return (
    <Context.Provider value={{ network, setNetwork }}>
      <div className={collapsed ? "workspace collapsed" : "workspace"}>
        <a className="skip-link" href="#workspace-main">
          Skip to workspace
        </a>
        <header className="topbar">
          <Link href="/" className="brand">
            <Image
              className="brand-logo"
              src="/nexar-logo.svg"
              alt="Nexar"
              width={142}
              height={39}
              priority
            />
            <span className="badge">v0.1 beta</span>
          </Link>
          <div className="topbar-actions">
            <NetworkSelect network={network} onChange={setNetwork} />
            <WalletControls key={network} network={network} />
          </div>
        </header>
        <aside className="sidebar" id="workspace-sidebar" ref={sidebarRef}>
          <div className="sidebar-indicator" ref={indicatorRef} aria-hidden="true" />
          <div className="sidebar-label">
            <span>WORKSPACE</span>
            <button
              aria-label={collapsed ? "Open sidebar" : "Close sidebar"}
              data-tooltip={collapsed ? "Open sidebar" : "Close sidebar"}
              aria-expanded={!collapsed}
              aria-controls="workspace-sidebar"
              onClick={() => setCollapsed(!collapsed)}
            >
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <rect x="2.5" y="3" width="15" height="14" rx="2" />
                <path d="M7 3v14" />
                {collapsed ? (
                  <path d="m11 7 3 3-3 3" />
                ) : (
                  <path d="m13 7-3 3 3 3" />
                )}
              </svg>
            </button>
          </div>
          <nav aria-label="Tools">
            {nav.map(([href, label, icon]) => (
              <Link
                key={href}
                href={href}
                aria-label={
                  ["/watchlist", "/events"].includes(href)
                    ? `${label} · Scope of Work / Soon`
                    : label
                }
                data-tooltip={
                  ["/watchlist", "/events"].includes(href)
                    ? `${label} · Scope of Work / Soon`
                    : label
                }
                aria-current={pathname === href ? "page" : undefined}
              >
                <span
                  className={
                    href === "/" ? "nav-icon nav-icon-overview" : "nav-icon"
                  }
                  aria-hidden="true"
                >
                  <WorkspaceIcon name={icon} />
                </span>
                <span className="nav-label">
                  {label}
                  {["/watchlist", "/events"].includes(href) && (
                    <span className="soon nav-soon">Scope of Work / Soon</span>
                  )}
                </span>
              </Link>
            ))}
          </nav>
          <div className="sidebar-footer">
            <Link
              href="/mcp"
              aria-label="MCP Server Setup"
              data-tooltip="MCP Server Setup"
              aria-current={pathname === "/mcp" ? "page" : undefined}
            >
              <span className="footer-icon server-icon" aria-hidden="true">
                <McpServerIcon />
              </span>
              <span>MCP Server Setup</span>
            </Link>
            <Link
              aria-label="Documentation"
              data-tooltip="Documentation"
              href="/mcp"
            >
              <span className="footer-icon book-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path d="M4 3.5h8.5A2.5 2.5 0 0 1 15 6v10.5H6.5A2.5 2.5 0 0 1 4 14V3.5Z" />
                  <path d="M4 14a2.5 2.5 0 0 1 2.5-2.5H15M7 7h5M7 9.5h5" />
                </svg>
              </span>
              <span>Documentation</span>
            </Link>
            <a
              aria-label="GitHub"
              data-tooltip="GitHub"
              href="https://github.com/ceshez/soroban-pulse"
              target="_blank"
              rel="noreferrer"
            >
              <span className="footer-icon github-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 1.5a8.5 8.5 0 0 0-2.69 16.56c.43.08.58-.19.58-.42v-1.5c-2.36.51-2.86-1-2.86-1-.39-.98-.95-1.24-.95-1.24-.77-.53.06-.52.06-.52.85.06 1.3.88 1.3.88.76 1.3 1.98.93 2.46.71.08-.55.3-.93.54-1.14-1.88-.21-3.86-.94-3.86-4.2 0-.93.33-1.69.88-2.28-.09-.22-.38-1.08.08-2.25 0 0 .72-.23 2.34.87a8.1 8.1 0 0 1 4.26 0c1.62-1.1 2.34-.87 2.34-.87.46 1.17.17 2.03.08 2.25.55.59.88 1.35.88 2.28 0 3.27-1.98 3.99-3.87 4.2.31.27.58.78.58 1.57v2.04c0 .23.15.5.58.42A8.5 8.5 0 0 0 10 1.5Z" />
                </svg>
              </span>
              <span>GitHub</span>
            </a>
            <p>Built for Stellar developers</p>
          </div>
        </aside>
        <main className="main-content" id="workspace-main" data-workspace-page={pathname}>
          {children}
        </main>
      </div>
    </Context.Provider>
  );
}
