"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  Cloud,
  GitCompare,
  Network,
  SlidersHorizontal,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Advisor", icon: SlidersHorizontal },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/rules", label: "How we decide", icon: BookOpen },
  { href: "/architecture", label: "Architecture", icon: Network },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5 text-base font-bold tracking-tight text-slate-900">
              CloudWise
              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                ABES Cloud
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Service-Model &amp; Cost Advisor
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
          <a
            href="/health"
            target="_blank"
            rel="noreferrer"
            className="ml-1 hidden items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 md:flex"
            title="Inspect live GET /health endpoint"
          >
            <Activity className="h-3.5 w-3.5" />
            /health
          </a>
        </nav>
      </div>
    </header>
  );
}
