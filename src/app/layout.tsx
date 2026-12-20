import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "CloudWise — ABES Cloud Service-Model & Cost Advisor",
  description:
    "Recommend IaaS, PaaS, or SaaS and deployment model, compare monthly ABES Cloud costs, and simulate 24-hour elastic auto-scaling with 1-hour scale-up delay.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased text-slate-900">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="mt-12 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 no-print">
          <div className="mx-auto max-w-7xl px-4">
            <strong className="text-slate-700">CloudWise</strong> · Cloud Hackathon 2026 (Problem 2) · Fundamental Cloud Computing (25VA302) · All prices are simulated from the fictional{" "}
            <span className="font-medium text-slate-700">ABES Cloud</span> rate card. Nothing is actually billed.
          </div>
        </footer>
      </body>
    </html>
  );
}
