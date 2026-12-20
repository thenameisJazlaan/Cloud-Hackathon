"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Database,
  ExternalLink,
  GitCompare,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SavedScenarioRecord } from "@/lib/types";

const formatInr = (value: number) =>
  `₹${Math.round(value).toLocaleString("en-IN")}`;

export function CompareClient({
  initialA,
  initialB,
}: {
  initialA?: string;
  initialB?: string;
}) {
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [idA, setIdA] = useState(initialA || "");
  const [idB, setIdB] = useState(initialB || "");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchScenarios = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Could not load saved scenarios.");
        setScenarios([]);
        return;
      }
      const list = (data.scenarios || []) as SavedScenarioRecord[];
      setScenarios(list);
      if (list.length >= 1 && !idA) {
        setIdA(initialA && list.some((s) => s.id === initialA) ? initialA : list[0].id);
      }
      if (list.length >= 2 && !idB) {
        const defaultB = list.find((s) => s.id !== (initialA || list[0].id));
        setIdB(
          initialB && list.some((s) => s.id === initialB)
            ? initialB
            : defaultB?.id || list[1].id
        );
      }
    } catch {
      setError("Network error while fetching saved scenarios.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchScenarios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
        if (idA === id) setIdA("");
        if (idB === id) setIdB("");
      }
    } finally {
      setDeletingId(null);
    }
  };

  const scenarioA = scenarios.find((s) => s.id === idA) || null;
  const scenarioB = scenarios.find((s) => s.id === idB) || null;

  const costCompareData =
    scenarioA && scenarioB
      ? scenarioA.estimate.monthlyCosts.map((c, idx) => ({
          option: c.shortLabel,
          [scenarioA.name]: Math.round(c.totalInr),
          [scenarioB.name]: Math.round(
            scenarioB.estimate.monthlyCosts[idx]?.totalInr ?? 0
          ),
        }))
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <GitCompare className="h-6 w-6 text-blue-600" />
            Side-by-Side Scenario Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pick any two saved scenarios from the cloud Postgres database to
            compare recommendations, monthly costs, elasticity waste, and SLA
            breaches.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          + Create new scenario
        </Link>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          Loading saved scenarios from cloud database...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          <div className="flex items-center gap-2 font-bold">
            <Database className="h-5 w-5" />
            Database unavailable
          </div>
          <p className="mt-1.5">{error}</p>
        </div>
      )}

      {!loading && !error && scenarios.length < 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Save at least two scenarios to compare
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Currently saved: <strong>{scenarios.length}</strong> scenario(s).
            Head to the Advisor, pick two templates (like Food Delivery and
            College ERP), and click Save.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Go to Advisor
          </Link>
        </div>
      )}

      {!loading && !error && scenarios.length >= 2 && (
        <>
          {/* Pickers */}
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-blue-700">
                Scenario A
              </label>
              <select
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Select Scenario A...</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.estimate.recommendation.serviceModel} /{" "}
                    {s.estimate.recommendation.deploymentModel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                Scenario B
              </label>
              <select
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select Scenario B...</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.estimate.recommendation.serviceModel} /{" "}
                    {s.estimate.recommendation.deploymentModel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {scenarioA && scenarioB && (
            <>
              {/* Comparison Chart */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">
                  Monthly Total Cost Comparison (₹/month)
                </h2>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costCompareData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="option" tick={{ fontSize: 12 }} />
                      <YAxis
                        tickFormatter={(v) =>
                          v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`
                        }
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip
                        formatter={(v: number) => formatInr(v)}
                        contentStyle={{ borderRadius: 10, fontSize: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey={scenarioA.name}
                        fill="#2563eb"
                        radius={[5, 5, 0, 0]}
                      />
                      <Bar
                        dataKey={scenarioB.name}
                        fill="#7c3aed"
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Structured Diff Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-600">
                      <th className="px-5 py-3">Metric</th>
                      <th className="px-5 py-3 text-blue-700">
                        {scenarioA.name}
                      </th>
                      <th className="px-5 py-3 text-indigo-700">
                        {scenarioB.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[
                      [
                        "Recommended Service / Deployment",
                        `${scenarioA.estimate.recommendation.serviceModel} · ${scenarioA.estimate.recommendation.deploymentModel}`,
                        `${scenarioB.estimate.recommendation.serviceModel} · ${scenarioB.estimate.recommendation.deploymentModel}`,
                      ],
                      [
                        "Users / Peak req/s",
                        `${scenarioA.workload.users} users · ${scenarioA.estimate.trafficSummary.maxRps} req/s`,
                        `${scenarioB.workload.users} users · ${scenarioB.estimate.trafficSummary.maxRps} req/s`,
                      ],
                      [
                        "Storage / Data Out",
                        `${scenarioA.workload.storageGb} GB / ${scenarioA.workload.dataOutGb} GB`,
                        `${scenarioB.workload.storageGb} GB / ${scenarioB.workload.dataOutGb} GB`,
                      ],
                      [
                        "OS Control / On-Campus",
                        `${scenarioA.workload.osControlNeeded ? "Yes" : "No"} / ${scenarioA.workload.dataOnCampus ? "Yes" : "No"}`,
                        `${scenarioB.workload.osControlNeeded ? "Yes" : "No"} / ${scenarioB.workload.dataOnCampus ? "Yes" : "No"}`,
                      ],
                      [
                        "Cheapest Option",
                        `${scenarioA.estimate.cheapestOptionLabel} (${formatInr(
                          scenarioA.estimate.monthlyCosts.find(
                            (c) => c.id === scenarioA.estimate.cheapestOptionId
                          )?.totalInr ?? 0
                        )}/mo)`,
                        `${scenarioB.estimate.cheapestOptionLabel} (${formatInr(
                          scenarioB.estimate.monthlyCosts.find(
                            (c) => c.id === scenarioB.estimate.cheapestOptionId
                          )?.totalInr ?? 0
                        )}/mo)`,
                      ],
                      [
                        "Optimal Mixed Plan",
                        `${formatInr(scenarioA.estimate.mixedPlan.totalMonthlyInr)}/mo (${scenarioA.estimate.mixedPlan.reservedInstances}R + ${scenarioA.estimate.mixedPlan.maxOnDemandInstances}OD)`,
                        `${formatInr(scenarioB.estimate.mixedPlan.totalMonthlyInr)}/mo (${scenarioB.estimate.mixedPlan.reservedInstances}R + ${scenarioB.estimate.mixedPlan.maxOnDemandInstances}OD)`,
                      ],
                      [
                        "Over-Provisioning Waste",
                        `${scenarioA.estimate.elasticity.overProvisioningWastePct}% (saves ${formatInr(scenarioA.estimate.elasticity.monthlySavingsInr)}/mo)`,
                        `${scenarioB.estimate.elasticity.overProvisioningWastePct}% (saves ${formatInr(scenarioB.estimate.elasticity.monthlySavingsInr)}/mo)`,
                      ],
                      [
                        "SLA Breach Hours (1-hr delay)",
                        `${scenarioA.estimate.elasticity.slaBreachHours.length} hr(s)`,
                        `${scenarioB.estimate.elasticity.slaBreachHours.length} hr(s)`,
                      ],
                      [
                        "On-Premise Break-Even",
                        scenarioA.estimate.breakEven.breakEvenMonth
                          ? `Month ${scenarioA.estimate.breakEven.breakEvenMonth}`
                          : "Beyond 72 months",
                        scenarioB.estimate.breakEven.breakEvenMonth
                          ? `Month ${scenarioB.estimate.breakEven.breakEvenMonth}`
                          : "Beyond 72 months",
                      ],
                    ].map(([metric, valA, valB]) => (
                      <tr key={metric} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          {metric}
                        </td>
                        <td className="px-5 py-3 text-slate-900 tabular-nums">
                          {valA}
                        </td>
                        <td className="px-5 py-3 text-slate-900 tabular-nums">
                          {valB}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* Saved Scenario List */}
      {!loading && scenarios.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            All Saved Scenarios ({scenarios.length})
          </h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {scenarios.map((s) => (
              <div
                key={s.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <div className="min-w-0">
                  <Link
                    href={`/scenario/${s.id}`}
                    className="inline-flex items-center gap-1 truncate text-sm font-semibold text-blue-700 hover:underline"
                  >
                    {s.name}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </Link>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {s.estimate.recommendation.serviceModel} ·{" "}
                    {s.estimate.recommendation.deploymentModel} ·{" "}
                    {s.workload.users} users
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    ID: {s.id} ·{" "}
                    {new Date(s.createdAt).toLocaleDateString("en-IN")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  disabled={deletingId === s.id}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete scenario"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
