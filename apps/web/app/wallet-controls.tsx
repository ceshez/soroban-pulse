"use client";
import { useState, useEffect, useSyncExternalStore } from "react";
import type { PulseNetwork } from "@pulse/core";
let initialized = false;
// Connected address shared with pages that ask the wallet to sign.
let connected: { address: string; network: PulseNetwork } | null = null;
const listeners = new Set<() => void>();
function setConnected(next: typeof connected) {
  connected = next;
  listeners.forEach((listener) => listener());
}
export function useWallet() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => connected,
    () => null,
  );
}
async function passphrase(network: PulseNetwork) {
  const { Networks } = await import("@stellar/stellar-sdk");
  return network === "testnet" ? Networks.TESTNET : Networks.PUBLIC;
}
export async function signWithWallet(
  xdr: string,
  network: PulseNetwork,
  address: string,
): Promise<string> {
  const k = await kit();
  const networkPassphrase = await passphrase(network);
  const { signedTxXdr } = await k.signTransaction(xdr, {
    networkPassphrase,
    address,
  });
  return signedTxXdr;
}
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
    setConnected(null);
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
        setConnected(null);
      } else {
        const next = (await k.authModal()).address;
        setAddress(next);
        setConnected({ address: next, network });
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
