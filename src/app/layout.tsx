import type { Metadata } from "next";
import "./globals.css";
import Nav from "./Nav";

export const metadata: Metadata = { title: "PaperTrail orders" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="brand">
          <span>PaperTrail</span>
          <Nav />
        </header>
        {children}
      </body>
    </html>
  );
}
