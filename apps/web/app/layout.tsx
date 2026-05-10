import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mini HyperCore",
  description: "Trading state machine chain demo"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
