import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "BratPAD",
  description: "A simple task manager.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-line">
          <div className="frame flex h-16 items-center">
            <Link href="/" className="brand">
              <span aria-hidden="true" className="brand-mark" /> BratPAD
            </Link>
          </div>
        </header>
        <main className="frame py-10 sm:py-16">{children}</main>
      </body>
    </html>
  );
}