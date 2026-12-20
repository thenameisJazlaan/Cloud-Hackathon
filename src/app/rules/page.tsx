import { BookOpen, FileCode2, IndianRupee, Sliders } from "lucide-react";
import { ABES_RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudwise.config";
import { DECISION_RULES } from "@/lib/engine";

export default function RulesPage() {
  const serviceRules = DECISION_RULES.filter(
    (r) => r.category === "Service Model"
  );
  const deploymentRules = DECISION_RULES.filter(
    (r) => r.category === "Deployment Model"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <BookOpen className="h-6 w-6 text-blue-600" />
          How We Decide
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Every CloudWise recommendation is deterministic and fully auditable.
          Rules are evaluated in priority order; the first matching rule in each
          category selects the recommended Service Model and Deployment Model.
        </p>
      </div>

      {/* Config file callout */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
        <FileCode2 className="h-4 w-4 shrink-0 text-blue-600" />
        <span>
          Single source of truth for parameters &amp; rate card:{" "}
          <code className="rounded bg-white px-1.5 py-0.5 font-semibold text-blue-800 ring-1 ring-blue-200">
            src/config/cloudwise.config.ts
          </code>
          . Editing this file updates the UI, API, elasticity simulator, and
          PDF report instantly.
        </span>
      </div>

      {/* Service Model Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          1. Service Model Rules (IaaS / PaaS / SaaS)
        </h2>
        <div className="mt-4 space-y-3">
          {serviceRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                    {rule.id}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    Priority {rule.priority} →{" "}
                    <span className="text-blue-700">{rule.outcome}</span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {rule.concepts.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-2 rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-800 ring-1 ring-slate-200">
                IF {rule.condition}
              </div>
              <p className="mt-2 text-sm text-slate-600">{rule.rationale}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          2. Deployment Model Rules (Public / Private / Hybrid / Community)
        </h2>
        <div className="mt-4 space-y-3">
          {deploymentRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-700 px-2 py-0.5 text-xs font-bold text-white">
                    {rule.id}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    Priority {rule.priority} →{" "}
                    <span className="text-emerald-700">{rule.outcome}</span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {rule.concepts.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-2 rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-800 ring-1 ring-slate-200">
                IF {rule.condition}
              </div>
              <p className="mt-2 text-sm text-slate-600">{rule.rationale}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Live System Parameters & Rate Card */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Sliders className="h-5 w-5 text-indigo-600" />
            System Parameters (Live from Config)
          </h2>
          <table className="mt-4 w-full text-left text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 text-slate-600">Target utilisation</td>
                <td className="py-2.5 text-right font-bold tabular-nums">
                  {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% per instance
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600">Minimum instances</td>
                <td className="py-2.5 text-right font-bold tabular-nums">
                  {SYSTEM_PARAMETERS.minInstances}, at every hour
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600">Scale-up delay</td>
                <td className="py-2.5 text-right font-bold tabular-nums">
                  {SYSTEM_PARAMETERS.scaleUpDelayHours} hour
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600">Billing month</td>
                <td className="py-2.5 text-right font-bold tabular-nums">
                  {SYSTEM_PARAMETERS.daysPerMonth} days ({SYSTEM_PARAMETERS.hoursPerMonth} hrs)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 text-slate-600">On-premise amortization</td>
                <td className="py-2.5 text-right font-bold tabular-nums">
                  {SYSTEM_PARAMETERS.onPremAmortizationMonths} months
                </td>
              </tr>
            </tbody>
          </table>
          <div className="mt-4 rounded-xl bg-slate-900 px-4 py-3 font-mono text-xs text-blue-200">
            instances = max(minInstances, ceil(rps / (capacity * targetUtilisation)))
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <IndianRupee className="h-5 w-5 text-emerald-600" />
            ABES Cloud Rate Card (Fictional)
          </h2>
          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2">Option</th>
                <th className="py-2">Price</th>
                <th className="py-2 text-right">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {Object.values(ABES_RATE_CARD.iaasVms).map((vm) => (
                <tr key={vm.key}>
                  <td className="py-2 font-medium">{vm.label}</td>
                  <td className="py-2">₹{vm.hourlyRateInr}/hr</td>
                  <td className="py-2 text-right">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="py-2 font-medium">Reserved IaaS (any size)</td>
                <td className="py-2">40% off × 720 hrs/mo</td>
                <td className="py-2 text-right">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2 font-medium">{ABES_RATE_CARD.paas.label}</td>
                <td className="py-2">₹{ABES_RATE_CARD.paas.hourlyRateInr}/hr</td>
                <td className="py-2 text-right">{ABES_RATE_CARD.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2 font-medium">{ABES_RATE_CARD.saas.label}</td>
                <td className="py-2">₹{ABES_RATE_CARD.saas.monthlyPerUserInr}/user/mo</td>
                <td className="py-2 text-right">Unlimited</td>
              </tr>
              <tr>
                <td className="py-2 font-medium">On-premise (= VM Large)</td>
                <td className="py-2">₹2,40,000 / 36 mo + ₹3,000/mo</td>
                <td className="py-2 text-right">400 req/s</td>
              </tr>
              <tr>
                <td className="py-2 font-medium">Storage</td>
                <td className="py-2">₹{ABES_RATE_CARD.storage.perGbMonthInr}/GB-month</td>
                <td className="py-2 text-right">—</td>
              </tr>
              <tr>
                <td className="py-2 font-medium">Data transfer out</td>
                <td className="py-2">₹{ABES_RATE_CARD.dataTransferOut.perGbInr}/GB</td>
                <td className="py-2 text-right">—</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
