import type { Metadata } from "next";
import "./globals.css";
import Workspace from "./workspace";

const description =
  "Inspect Stellar/Soroban contract TTL, debug failed transactions and query both from your IDE over MCP.";

export const metadata: Metadata = {
  metadataBase: new URL("https://soroban-pulse.vercel.app"),
  title: "Soroban Pulse",
  description,
  openGraph: {
    title: "Soroban Pulse",
    description,
    images: [{ url: "/soroban-pulse-logo.png", width: 1254, height: 1254 }],
  },
  twitter: { card: "summary", title: "Soroban Pulse", description },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Workspace>{children}</Workspace>
      </body>
    </html>
  );
}
