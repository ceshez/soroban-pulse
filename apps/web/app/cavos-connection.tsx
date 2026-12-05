"use client";
import { CavosProvider, useCavos } from "@cavos/kit/react";
import { useState } from "react";
import type { PulseNetwork } from "@pulse/core";
function Connect() {
  const { openModal, address, logout, isLoading, authError } = useCavos();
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
      <Connect />
    </CavosProvider>
  );
}
