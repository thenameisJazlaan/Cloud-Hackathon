import { Download, Network, ShieldCheck } from "lucide-react";

const LAYERS = [
  {
    layer: "Frontend / UI",
    service: "Next.js App Router on Vercel (Hobby Free)",
    model: "PaaS",
    why: "Zero-config global edge CDN, HTTPS, preview deployments, and automatic scaling with no card required.",
  },
  {
    layer: "Backend / API",
    service: "Vercel Serverless API Routes (/api/*, /health)",
    model: "PaaS / FaaS",
    why: "Stateless functions scale automatically to zero when idle and burst horizontally under 800 concurrent students.",
  },
  {
    layer: "Database",
    service: "Neon Serverless Postgres (or Supabase Postgres Free)",
    model: "DBaaS (PaaS)",
    why: "Managed relational JSONB storage for saved scenarios so restarts or redeploys lose zero data.",
  },
  {
    layer: "Optional AI Parser",
    service: "Hugging Face Inference API (Free) + Heuristic Fallback",
    model: "SaaS / API",
    why: "Card-free LLM endpoint parses plain-English workloads; deterministic fallback ensures zero downtime.",
  },
  {
    layer: "Source Control & CI/CD",
    service: "GitHub Public Repository + Vercel Git Integration",
    model: "SaaS",
    why: "Tracks commits for evaluation and automatically triggers reproducible builds on push.",
  },
];

export default function ArchitecturePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <Network className="h-6 w-6 text-blue-600" />
            CloudWise Technical Architecture
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Stateless, serverless, zero-cost deployment architecture across
            frontend, API, database, and optional AI layers.
          </p>
        </div>
        <a
          href="/architecture.svg"
          download="cloudwise-architecture.svg"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Download className="h-4 w-4" />
          Download Diagram (SVG)
        </a>
      </div>

      {/* Rendered Architecture SVG */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/architecture.svg"
          alt="CloudWise Stateless Architecture Diagram"
          className="h-auto w-full rounded-xl"
        />
      </div>

      {/* Layer-by-Layer Breakdown */}
      <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-600">
              <th className="px-5 py-3">Layer</th>
              <th className="px-5 py-3">Platform / Service</th>
              <th className="px-5 py-3">Service Model</th>
              <th className="px-5 py-3">Why Chosen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {LAYERS.map((l) => (
              <tr key={l.layer} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5 font-semibold text-slate-900">
                  {l.layer}
                </td>
                <td className="px-5 py-3.5 text-slate-700">{l.service}</td>
                <td className="px-5 py-3.5">
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    {l.model}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-slate-600">{l.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <strong>Zero-cost &amp; stateless compliance:</strong> All services
          run strictly on card-free tiers. Secrets live solely in platform
          environment variables (see <code>.env.example</code>). No scenario
          state is stored in server memory or local disk.
        </div>
      </div>
    </div>
  );
}
