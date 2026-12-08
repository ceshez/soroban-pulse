"use client";
import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import type { PulseNetwork } from "@pulse/core";
const CavosConnection = dynamic(() => import("./cavos-connection"), {
  ssr: false,
  loading: () => <button disabled>Loading Cavos…</button>,
});
// Cavos sponsorship was not granted for ExtendFootprintTTL; keep the
// integration available behind an explicit opt-in flag only.
const cavosEnabled = process.env.NEXT_PUBLIC_ENABLE_CAVOS === "true";
let initialized = false;
async function kit() {
  const [
    { StellarWalletsKit },
    { VarialModule },
    { LobstrModule },
    { xBullModule },
    { AlbedoModule },
  ] = await Promise.all([
    import("@creit.tech/stellar-wallets-kit/sdk"),
    import("@creit.tech/stellar-wallets-kit/modules/freighter"),
    import("@creit.tech/stellar-wallets-kit/modules/lobstr"),
    import("@creit.tech/stellar-wallets-kit/modules/xbull"),
    import("@creit.tech/stellar-wallets-kit/modules/albedo"),
  ]);
  if (!initialized) {
    StellarWalletsKit.init({
      modules: [
        new VarialModule(),
        new LobstrModule(),
        new xBullModule(),
        new AlbedoModule(),
      ],
    });
    initialized = true;
  }
  return StellarWalletsKit;
}
export default function WalletControls({ network }: { network: PulseNetwork }) {
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setAddress("");
  }, [network]);
  async function connect() {
    setBusy(true);
    setMessage("");
    try {
      const k = await kit();
      const { Networks } = await import("@stellar/stellar-sdk");
      k.setNetwork(network === "testnet" ? Networks.TESTNET : Networks.PUBLIC);
      if (address) {
        await k.disconnect();
        setAddress("");
      } else {
        setAddress((await k.authModal()).address);
      }
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : "Wallet connection was cancelled or unavailable.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {cavosEnabled && <CavosConnection key={network} network={network} />}
      <button
        onClick={() => void connect()}
        disabled={busy}
        title={
          address || "Stellar Wallets Kit: Freighter, LOBSTR, xBull, Albedo"
        }
      >
        {busy
          ? "Connecting…"
          : address
            ? address.slice(0, 5) + "…" + address.slice(-4) + " · Disconnect"
            : "Connect wallet"}
      </button>
      {message && (
        <div className="notice wallet-notice" role="status">
          <button onClick={() => setMessage("")} aria-label="Dismiss">
            ×
          </button>
          {message}
        </div>
      )}
    </>
  );
}
