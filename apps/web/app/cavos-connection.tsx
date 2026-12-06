"use client";
import { CavosProvider, useCavos } from "@cavos/kit/react";
import { useState } from "react";
import type { PulseNetwork } from "@pulse/core";
import G2ProbePanel from "./g2-probe-panel";
function Connect({ network }: { network: PulseNetwork }) {
  const { openModal, address, logout, isLoading, authError, wallet } =
    useCavos();
  const [diagnostics, setDiagnostics] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const stellar = wallet?.chain === "stellar" ? wallet : null;
  async function activate() {
    if (
      !stellar ||
      stellar.network !== "stellar-testnet" ||
      network !== "testnet" ||
      busy
    )
      return;
    setBusy(true);
    setResult("");
    try {
      await stellar.create();
      setResult(
        `Account status: ${stellar.status}. TTL sponsorship remains unverified.`,
      );
    } catch (error) {
      setResult(
        error instanceof Error ? error.message : "Account activation failed.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="primary"
        disabled={isLoading}
        onClick={address ? logout : openModal}
      >
        {isLoading
          ? "Connecting…"
          : address
            ? address.slice(0, 5) + "…" + address.slice(-4) + " · Sign out"
            : "Continue without wallet"}{" "}
        <small>Cavos</small>
      </button>
      {address &&
        process.env.NEXT_PUBLIC_CAVOS_ENVIRONMENT === "development" && (
          <button
            onClick={() => {
              if (["localhost", "127.0.0.1"].includes(window.location.hostname))
                setDiagnostics(!diagnostics);
            }}
            aria-expanded={diagnostics}
          >
            Account status
          </button>
        )}
      {diagnostics && (
        <section
          className="notice wallet-notice"
          aria-label="Cavos account status"
          style={{
            width: "min(420px, calc(100vw - 32px))",
            maxHeight: "calc(100vh - 90px)",
            overflow: "auto",
          }}
        >
          <button
            onClick={() => setDiagnostics(false)}
            aria-label="Close account status"
          >
            ×
          </button>
          <h2>Cavos account status</h2>
          <p>Network: {network}</p>
          <p style={{ overflowWrap: "anywhere" }}>{address}</p>
          <p>SDK status: {stellar?.status ?? "Unavailable"}</p>
          <p>
            On-chain account:{" "}
            {stellar
              ? stellar.isDeployed
                ? "Created (SDK)"
                : "Not created (SDK)"
              : "Unavailable"}
          </p>
          <p>Signing and TTL sponsorship are not verified by signing in.</p>
          {stellar?.status === "undeployed" && network === "testnet" && (
            <>
              <p>
                Manual test: request account activation on Testnet through the
                Cavos sponsor. No payment or TTL extension. Expected user cost:
                0 XLM; sponsor acceptance is still required.
              </p>
              <button className="primary" disabled={busy} onClick={activate}>
                {busy ? "Activating…" : "Activate Testnet account"}
              </button>
            </>
          )}
          {stellar?.status === "needs-device-approval" && (
            <p>Approve this device through Cavos before signing.</p>
          )}
          {stellar?.status === "ready" && network === "testnet" && (
            <G2ProbePanel key={address} />
          )}
          <p role="status" style={{ overflowWrap: "anywhere", clear: "both" }}>
            {result}
          </p>
        </section>
      )}
      {authError && (
        <div className="notice wallet-notice" role="alert">
          {authError}
        </div>
      )}
    </>
  );
}
export default function CavosConnection({
  network,
}: {
  network: PulseNetwork;
}) {
  const [help, setHelp] = useState(false);
  const appId = process.env.NEXT_PUBLIC_CAVOS_APP_ID;
  const environment = process.env.NEXT_PUBLIC_CAVOS_ENVIRONMENT || "production";
  if (environment !== "development" && environment !== "production")
    return (
      <div className="notice wallet-notice" role="alert">
        Cavos configuration is invalid. Set NEXT_PUBLIC_CAVOS_ENVIRONMENT to
        development or production, then restart the app.
      </div>
    );
  if (!appId)
    return (
      <>
        <button className="primary" onClick={() => setHelp(!help)}>
          Continue without wallet <small>Cavos</small>
        </button>
        {help && (
          <div className="notice wallet-notice" role="status">
            <button onClick={() => setHelp(false)} aria-label="Dismiss">
              ×
            </button>
            Configure NEXT_PUBLIC_CAVOS_APP_ID in apps/web/.env.local and
            register your localhost origin in Cavos to enable email / Google
            sign-in.
          </div>
        )}
      </>
    );
  return (
    <CavosProvider
      config={{
        appId,
        environment,
        chains: ["stellar"],
        defaultChain: "stellar",
        network,
        appSalt: process.env.NEXT_PUBLIC_CAVOS_APP_SALT || "soroban-pulse",
        persistSession: false,
      }}
      modal={{ appName: "Soroban Pulse" }}
    >
      <Connect network={network} />
    </CavosProvider>
  );
}
