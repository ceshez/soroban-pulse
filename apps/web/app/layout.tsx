import type { Metadata } from "next";
import "./globals.css";
import Workspace from "./workspace";

const description =
  "Inspect Stellar/Soroban contract TTL, debug failed transactions and query both from your IDE over MCP.";

export const metadata: Metadata = {
  metadataBase: new URL("https://soroban-pulse.vercel.app"),
  title: "Nexar",
  description,
  openGraph: {
    title: "Nexar",
    description,
  },
  twitter: { card: "summary", title: "Nexar", description },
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
