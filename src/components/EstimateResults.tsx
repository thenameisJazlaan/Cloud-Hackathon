"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Cpu,
  Download,
  Layers,
  ShieldCheck,
  TrendingDown,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EstimateResult } from "@/lib/types";
import { exportScenarioPdf } from "@/lib/pdf-export";

const formatInr = (value: number) =>
  `₹${Math.round(value).toLocaleString("en-IN")}`;

const formatInrShort = (value: number) => {
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (Math.abs(value) >= 1000) return `₹${(value / 1000).toFixed(0)}k`;
  return `₹${Math.round(value)}`;
};

interface EstimateResultsProps {
  estimate: EstimateResult;
  scenarioTitle?: string;
}

export function EstimateResults({
  estimate,
  scenarioTitle,
}: EstimateResultsProps) {
  const [elasticityView, setElasticityView] = useState<"iaas" | "paas">("iaas");
  const sim =
    elasticityView === "iaas" ? estimate.elasticity : estimate.paasElasticity;

  const costChartData = estimate.monthlyCosts.map((c) => ({
    name: c.shortLabel,
    Compute: Math.round(c.computeInr),
    Storage: Math.round(c.storageInr),
    Transfer: Math.round(c.transferInr),
    total: Math.round(c.totalInr),
    isCheapest: c.id === estimate.cheapestOptionId,
  }));

  const breakEvenPoints = estimate.breakEven.points.filter(
    (p) => p.month % 3 === 0 || p.month === estimate.breakEven.breakEvenMonth
  );

  const mixedSweepData = estimate.mixedPlan.sweep.map((s) => ({
    reserved: `${s.reservedInstances}R`,
    Reserved: Math.round(s.reservedCostInr),
    "On-Demand": Math.round(s.onDemandCostInr),
    total: Math.round(s.totalComputeInr),
    isBest: s.reservedInstances === estimate.mixedPlan.reservedInstances,
  }));

  return (
    <div className="space-y-6">
      {/* 1. Recommendation Hero Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-900 px-5 py-4 text-white sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-300">
                <ShieldCheck className="h-4 w-4" />
                CloudWise Recommendation
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500/20 px-3 py-1 text-xl font-bold text-white ring-1 ring-inset ring-blue-300/40">
                  <Cpu className="h-5 w-5 text-blue-300" />
                  {estimate.recommendation.serviceModel}
                </span>
                <span className="text-slate-400">+</span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-1 text-xl font-bold text-white ring-1 ring-inset ring-emerald-300/40">
                  <Layers className="h-5 w-5 text-emerald-300" />
                  {estimate.recommendation.deploymentModel} Cloud
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                  Rules: {estimate.recommendation.serviceRuleId},{" "}
                  {estimate.recommendation.deploymentRuleId}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => exportScenarioPdf(estimate, scenarioTitle)}
              className="no-print inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-blue-50"
            >
              <Download className="h-4 w-4 text-blue-600" />
              Export PDF
            </button>
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/80">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Why {estimate.recommendation.serviceModel}? (
              {estimate.recommendation.serviceRuleId})
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {estimate.recommendation.serviceReason}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/80">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Why {estimate.recommendation.deploymentModel} Cloud? (
              {estimate.recommendation.deploymentRuleId})
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {estimate.recommendation.deploymentReason}
            </p>
          </div>
        </div>

        {/* KPI Ribbon */}
        <div className="grid grid-cols-2 gap-px border-t border-slate-200 bg-slate-200 lg:grid-cols-4">
          <div className="bg-white px-4 py-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Cheapest Option
            </div>
            <div className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">
              {formatInr(
                estimate.monthlyCosts.find(
                  (c) => c.id === estimate.cheapestOptionId
                )?.totalInr ?? 0
              )}
              <span className="text-xs font-normal text-slate-500">/mo</span>
            </div>
            <div className="truncate text-xs text-slate-600">
              {estimate.cheapestOptionLabel}
            </div>
          </div>

          <div className="bg-white px-4 py-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Over-Provisioning Waste
            </div>
            <div className="mt-1 text-lg font-bold text-indigo-700 tabular-nums">
              {estimate.elasticity.overProvisioningWastePct}%
            </div>
            <div className="text-xs text-slate-600 tabular-nums">
              Saves {formatInr(estimate.elasticity.monthlySavingsInr)}/mo
            </div>
          </div>

          <div className="bg-white px-4 py-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              SLA Breach Hours
            </div>
            <div
              className={`mt-1 text-lg font-bold tabular-nums ${
                estimate.elasticity.slaBreachHours.length > 0
                  ? "text-rose-600"
                  : "text-emerald-600"
              }`}
            >
              {estimate.elasticity.slaBreachHours.length} hr
              {estimate.elasticity.slaBreachHours.length === 1 ? "" : "s"}
            </div>
            <div className="text-xs text-slate-600">
              Due to {estimate.parameters.scaleUpDelayHours}-hr scale-up delay
            </div>
          </div>

          <div className="bg-white px-4 py-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              On-Prem Break-Even
            </div>
            <div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
              {estimate.breakEven.breakEvenMonth
                ? `Month ${estimate.breakEven.breakEvenMonth}`
                : "> 72 mo"}
            </div>
            <div className="text-xs text-slate-600">
              vs {estimate.breakEven.comparisonCloudLabel}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Monthly Cost Comparison */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Monthly Cost Comparison (30 Days / 720 Hours)
            </h2>
            <p className="text-sm text-slate-500">
              Compute, storage (₹2/GB-mo), and data transfer out (₹5/GB) shown
              separately using the ABES Cloud rate card.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            Active IaaS tier: {estimate.selectedIaasVm.toUpperCase()}
          </span>
        </div>

        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={costChartData}
              margin={{ top: 10, right: 16, left: 4, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                tick={{ fill: "#334155", fontSize: 12 }}
                axisLine={{ stroke: "#cbd5e1" }}
              />
              <YAxis
                tickFormatter={formatInrShort}
                tick={{ fill: "#475569", fontSize: 12 }}
                axisLine={{ stroke: "#cbd5e1" }}
              />
              <Tooltip
                formatter={(value: number) => formatInr(value)}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Compute" stackId="cost" fill="#2563eb" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Storage" stackId="cost" fill="#14b8a6" />
              <Bar dataKey="Transfer" stackId="cost" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3">Option</th>
                <th className="px-3 py-2.5">Sizing</th>
                <th className="px-3 py-2.5 text-right">Compute</th>
                <th className="px-3 py-2.5 text-right">Storage</th>
                <th className="px-3 py-2.5 text-right">Transfer</th>
                <th className="py-2.5 pl-3 text-right">Total / Month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {estimate.monthlyCosts.map((c) => {
                const isCheapest = c.id === estimate.cheapestOptionId;
                return (
                  <tr
                    key={c.id}
                    className={isCheapest ? "bg-emerald-50/70" : "hover:bg-slate-50"}
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2 font-semibold text-slate-900">
                        {c.label}
                        {isCheapest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                            <Award className="h-3 w-3" /> Cheapest
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {c.notes}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      {c.unitsLabel}
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-slate-800 tabular-nums">
                      {formatInr(c.computeInr)}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-600 tabular-nums">
                      {formatInr(c.storageInr)}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-600 tabular-nums">
                      {formatInr(c.transferInr)}
                    </td>
                    <td className="py-3 pl-3 text-right text-base font-bold text-slate-900 tabular-nums">
                      {formatInr(c.totalInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* IaaS VM Size Strip */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {estimate.iaasSizeComparison.map((vm) => {
            const active = vm.vmSize === estimate.selectedIaasVm;
            return (
              <div
                key={vm.vmSize}
                className={`rounded-xl border p-3 text-xs ${
                  active
                    ? "border-blue-400 bg-blue-50/70"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>{vm.label}</span>
                  {active && (
                    <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] text-white">
                      Selected
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex justify-between text-slate-600 tabular-nums">
                  <span>On-demand: {formatInr(vm.onDemandComputeInr)}</span>
                  <span>Reserved: {formatInr(vm.reservedComputeInr)}</span>
                </div>
                <div className="mt-0.5 text-slate-500">
                  Effective cap: {vm.effectiveCapacityRps} req/s @ 70% · Peak{" "}
                  {vm.peakInstances} VM(s)
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Elasticity Simulator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-900">
                24-Hour Elasticity Simulator
              </h2>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              Formula:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
                max({estimate.parameters.minInstances}, ceil(req/s ÷ (capacity ×{" "}
                {Math.round(estimate.parameters.targetUtilisation * 100)}%)))
              </code>{" "}
              · Scale-up delay:{" "}
              <strong>{estimate.parameters.scaleUpDelayHours} hour</strong>.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setElasticityView("iaas")}
              className={`rounded-md px-3 py-1.5 transition ${
                elasticityView === "iaas"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              IaaS ({estimate.selectedIaasVm.toUpperCase()})
            </button>
            <button
              type="button"
              onClick={() => setElasticityView("paas")}
              className={`rounded-md px-3 py-1.5 transition ${
                elasticityView === "paas"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              PaaS (150 req/s)
            </button>
          </div>
        </div>

        {/* Summary pills */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              Over-Provisioning Waste
            </div>
            <div className="mt-1 text-2xl font-bold text-indigo-950 tabular-nums">
              {sim.overProvisioningWastePct}%
            </div>
            <div className="text-xs text-indigo-800/80 tabular-nums">
              Fixed: {sim.fixedInstanceHoursPerDay} inst-hrs/day vs Elastic:{" "}
              {sim.elasticInstanceHoursPerDay} inst-hrs/day
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Money Saved by Scaling
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-950 tabular-nums">
              {formatInr(sim.monthlySavingsInr)}
              <span className="text-sm font-medium text-emerald-700">/mo</span>
            </div>
            <div className="text-xs text-emerald-800/80 tabular-nums">
              Fixed {formatInr(sim.fixedMonthlyComputeInr)} → Elastic{" "}
              {formatInr(sim.elasticMonthlyComputeInr)}
            </div>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              sim.slaBreaches.length > 0
                ? "border-rose-200 bg-rose-50/80"
                : "border-emerald-200 bg-emerald-50/60"
            }`}
          >
            <div
              className={`text-xs font-semibold uppercase tracking-wide ${
                sim.slaBreaches.length > 0 ? "text-rose-700" : "text-emerald-700"
              }`}
            >
              SLA Breach Hours
            </div>
            <div
              className={`mt-1 text-2xl font-bold tabular-nums ${
                sim.slaBreaches.length > 0 ? "text-rose-900" : "text-emerald-900"
              }`}
            >
              {sim.slaBreaches.length}{" "}
              <span className="text-sm font-medium">
                / 24 hrs
              </span>
            </div>
            <div
              className={`text-xs ${
                sim.slaBreaches.length > 0 ? "text-rose-700" : "text-emerald-800"
              }`}
            >
              {sim.slaBreaches.length > 0
                ? sim.slaBreaches.map((b) => b.label).join(", ")
                : "Zero breaches — ramp-ups stay within capacity"}
            </div>
          </div>
        </div>

        {/* Elasticity Chart */}
        <div className="mt-5 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={sim.hourly}
              margin={{ top: 14, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="label"
                tick={{ fill: "#475569", fontSize: 11 }}
                interval={1}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#475569", fontSize: 12 }}
                label={{
                  value: "Instances",
                  angle: -90,
                  position: "insideLeft",
                  style: { fill: "#64748b", fontSize: 11 },
                }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
                  fontSize: 12,
                }}
                formatter={(value: number, name: string) => [
                  `${value} instance(s)`,
                  name,
                ]}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload;
                  if (!row) return label;
                  return `${label}  ·  ${row.rps} req/s${
                    row.slaBreach ? "  ·  ⚠ SLA BREACH" : ""
                  }`;
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="stepAfter"
                dataKey="fixedInstances"
                name="Fixed Peak Provisioned"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
              />
              <Bar
                dataKey="neededInstances"
                name="Needed (Instant Ideal)"
                fill="#bfdbfe"
                radius={[4, 4, 0, 0]}
              >
                {sim.hourly.map((entry) => (
                  <Cell
                    key={`cell-${entry.hour}`}
                    fill={entry.slaBreach ? "#fda4af" : "#93c5fd"}
                  />
                ))}
              </Bar>
              <Line
                type="stepAfter"
                dataKey="activeInstances"
                name="Active Serving (1-hr Delay)"
                stroke="#1d4ed8"
                strokeWidth={2.5}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (!payload?.slaBreach) {
                    return <g key={`dot-ok-${payload?.hour}`} />;
                  }
                  return (
                    <circle
                      key={`dot-breach-${payload.hour}`}
                      cx={cx}
                      cy={cy}
                      r={5.5}
                      fill="#e11d48"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  );
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Explicit SLA Breach Table */}
        <div className="mt-5">
          {sim.slaBreaches.length > 0 ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-rose-800">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                SLA Breach Details ({sim.slaBreaches.length} hour
                {sim.slaBreaches.length === 1 ? "" : "s"} caused by 1-hour
                scale-up delay)
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-rose-200 text-rose-700">
                      <th className="py-1.5 pr-2">Hour</th>
                      <th className="px-2 py-1.5">Traffic</th>
                      <th className="px-2 py-1.5">Needed vs Serving</th>
                      <th className="px-2 py-1.5">Shortfall</th>
                      <th className="py-1.5 pl-2">Utilisation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose-100 text-rose-950">
                    {sim.slaBreaches.map((b) => (
                      <tr key={b.hour}>
                        <td className="py-2 pr-2 font-bold">{b.label}</td>
                        <td className="px-2 py-2 tabular-nums">{b.rps} req/s</td>
                        <td className="px-2 py-2 tabular-nums">
                          {b.neededInstances} needed /{" "}
                          <span className="font-bold text-rose-700">
                            {b.activeInstances} active
                          </span>
                        </td>
                        <td className="px-2 py-2 tabular-nums font-medium">
                          -{b.shortfallRps} req/s
                        </td>
                        <td className="py-2 pl-2 tabular-nums font-semibold">
                          {b.utilisationPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              No SLA breach hours detected under the 1-hour scale-up delay for{" "}
              <strong>{sim.vmOrTier}</strong>.
            </div>
          )}
        </div>
      </section>

      {/* 4. Bonus Features Grid: Mixed Plan + Break-Even Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Bonus: Optimal Mixed Plan */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                Bonus · Optimizer
              </span>
              <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                Optimal Mixed Plan
              </h2>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-xl font-bold text-slate-900">
                {formatInr(estimate.mixedPlan.totalMonthlyInr)}
                <span className="text-xs font-normal text-slate-500">/mo</span>
              </div>
              <div className="text-xs font-medium text-emerald-700">
                {estimate.mixedPlan.savingsVsBestSinglePct > 0
                  ? `${estimate.mixedPlan.savingsVsBestSinglePct}% cheaper than best single IaaS`
                  : "Matches best single IaaS plan"}
              </div>
            </div>
          </div>

          <p className="mt-2 text-sm text-slate-600">
            {estimate.mixedPlan.explanation}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2.5 text-center text-xs">
            <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="text-slate-500">Reserved Base</div>
              <div className="mt-0.5 text-base font-bold text-indigo-700 tabular-nums">
                {estimate.mixedPlan.reservedInstances} VM(s)
              </div>
              <div className="text-slate-500 tabular-nums">
                {formatInr(estimate.mixedPlan.reservedMonthlyInr)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="text-slate-500">Peak On-Demand</div>
              <div className="mt-0.5 text-base font-bold text-blue-700 tabular-nums">
                +{estimate.mixedPlan.maxOnDemandInstances} VM(s)
              </div>
              <div className="text-slate-500 tabular-nums">
                {formatInr(estimate.mixedPlan.onDemandMonthlyInr)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="text-slate-500">Compute Total</div>
              <div className="mt-0.5 text-base font-bold text-slate-900 tabular-nums">
                {formatInr(estimate.mixedPlan.totalComputeInr)}
              </div>
              <div className="text-slate-500">
                {estimate.mixedPlan.vmSize.toUpperCase()} tier
              </div>
            </div>
          </div>

          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={mixedSweepData}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="reserved"
                  tick={{ fill: "#475569", fontSize: 11 }}
                />
                <YAxis
                  tickFormatter={formatInrShort}
                  tick={{ fill: "#475569", fontSize: 11 }}
                />
                <Tooltip
                  formatter={(v: number) => formatInr(v)}
                  contentStyle={{ borderRadius: "10px", fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Reserved" stackId="mix" fill="#4f46e5" />
                <Bar
                  dataKey="On-Demand"
                  stackId="mix"
                  fill="#60a5fa"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Bonus: Break-even Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                Bonus · Economics
              </span>
              <h2 className="mt-1.5 flex items-center gap-1.5 text-lg font-bold text-slate-900">
                <TrendingDown className="h-5 w-5 text-blue-600" />
                On-Premise Break-Even
              </h2>
            </div>
            <div className="text-right">
              <div className="text-xl font-bold text-blue-700 tabular-nums">
                {estimate.breakEven.breakEvenMonth
                  ? `Month ${estimate.breakEven.breakEvenMonth}`
                  : "Never (>72m)"}
              </div>
              <div className="text-xs text-slate-500">
                {estimate.breakEven.onPremServers} server(s) upfront
              </div>
            </div>
          </div>

          <p className="mt-2 text-sm text-slate-600">
            {estimate.breakEven.summary}
          </p>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={breakEvenPoints}
                margin={{ top: 10, right: 14, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="month"
                  tickFormatter={(m) => `M${m}`}
                  tick={{ fill: "#475569", fontSize: 11 }}
                />
                <YAxis
                  tickFormatter={formatInrShort}
                  tick={{ fill: "#475569", fontSize: 11 }}
                />
                <Tooltip
                  labelFormatter={(m) => `Month ${m}`}
                  formatter={(v: number) => formatInr(v)}
                  contentStyle={{ borderRadius: "10px", fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {estimate.breakEven.breakEvenMonth !== null && (
                  <ReferenceLine
                    x={estimate.breakEven.breakEvenMonth}
                    stroke="#16a34a"
                    strokeDasharray="4 4"
                    label={{
                      value: `Break-even M${estimate.breakEven.breakEvenMonth}`,
                      fill: "#15803d",
                      fontSize: 10,
                      position: "top",
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="onPremCumulativeInr"
                  name="On-Premise Cumulative"
                  stroke="#dc2626"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="cloudCumulativeInr"
                  name={`${estimate.breakEven.comparisonCloudLabel} Cumulative`}
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={false}
                />
                {estimate.breakEven.breakEvenMonth !== null && (
                  <ReferenceDot
                    x={estimate.breakEven.breakEvenMonth}
                    y={
                      estimate.breakEven.points.find(
                        (p) => p.month === estimate.breakEven.breakEvenMonth
                      )?.cloudCumulativeInr ?? 0
                    }
                    r={5}
                    fill="#16a34a"
                    stroke="#fff"
                    strokeWidth={2}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
