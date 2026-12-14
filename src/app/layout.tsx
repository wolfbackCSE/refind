import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer, Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ReFind — Find What You Lost. Return What You Found.", template: "%s | ReFind" },
  description:
    "ReFind is a lost & found platform. Report lost belongings, post found items, and get smart matches by location, category and date.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
