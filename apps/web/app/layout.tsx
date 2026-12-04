import type { Metadata } from "next";
import "./globals.css";
import Workspace from "./workspace";

export const metadata: Metadata = {
  title: "Soroban Pulse",
  description: "Inspect Stellar/Soroban contract state and transactions.",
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
