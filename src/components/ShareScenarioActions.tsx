"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, GitCompare } from "lucide-react";

export function ShareScenarioActions({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Advisor
      </Link>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
        {copied ? "Link copied!" : "Copy shareable URL"}
      </button>
      <Link
        href={`/compare?a=${encodeURIComponent(id)}`}
        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
      >
        <GitCompare className="h-3.5 w-3.5" />
        Compare with another
      </Link>
    </div>
  );
}
