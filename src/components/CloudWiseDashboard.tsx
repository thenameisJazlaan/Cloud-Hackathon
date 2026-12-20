"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  Loader2,
  Save,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { estimateWorkload } from "@/lib/engine";
import { DEFAULT_TEMPLATE, WORKLOAD_TEMPLATES } from "@/lib/templates";
import type { VmSelection, WorkloadInput } from "@/lib/types";
import { EstimateResults } from "./EstimateResults";

export function CloudWiseDashboard() {
  const [workload, setWorkload] = useState<WorkloadInput>({
    ...DEFAULT_TEMPLATE.workload,
    trafficCurve: [...DEFAULT_TEMPLATE.workload.trafficCurve],
  });
  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    DEFAULT_TEMPLATE.id
  );
  const [showHourlyEditor, setShowHourlyEditor] = useState(false);

  // AI Plain-English Bonus State
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Save Scenario to Cloud DB State
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<{
    id: string;
    url: string;
    name: string;
  } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const estimate = useMemo(() => estimateWorkload(workload), [workload]);

  const trafficChartData = workload.trafficCurve.map((rps, hour) => ({
    hour: `${String(hour).padStart(2, "0")}:00`,
    rps,
  }));

  const applyTemplate = (templateId: string) => {
    const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setActiveTemplateId(tpl.id);
    setWorkload({
      ...tpl.workload,
      trafficCurve: [...tpl.workload.trafficCurve],
    });
    setSaveResult(null);
    setSaveError(null);
  };

  const updateHour = (index: number, raw: string) => {
    const value = Math.max(0, Math.min(100000, Number(raw) || 0));
    setActiveTemplateId("custom");
    setWorkload((prev) => {
      const next = [...prev.trafficCurve];
      next[index] = value;
      return { ...prev, trafficCurve: next };
    });
  };

  const scaleTraffic = (multiplier: number) => {
    setActiveTemplateId("custom");
    setWorkload((prev) => ({
      ...prev,
      trafficCurve: prev.trafficCurve.map((v) =>
        Math.max(0, Math.round(v * multiplier))
      ),
    }));
  };

  const handleAiParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiNotice(null);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiNotice({
          type: "error",
          text: data.message || "Could not parse your description.",
        });
        return;
      }
      setWorkload({
        ...data.workload,
        trafficCurve: [...data.workload.trafficCurve],
      });
      setActiveTemplateId("custom");
      setAiNotice({
        type: "success",
        text: `Form auto-filled (${
          data.provider === "huggingface" ? "Hugging Face LLM" : "built-in extractor"
        }). ${data.notes}`,
      });
    } catch {
      setAiNotice({
        type: "error",
        text: "Network error while parsing your workload description.",
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveScenario = async () => {
    setSaving(true);
    setSaveError(null);
    setSaveResult(null);

    const scenarioName = (workload.name || "Untitled Scenario").trim();
    if (scenarioName.length < 2) {
      setSaveError("Please enter a scenario name of at least 2 characters.");
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...workload,
          name: scenarioName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(
          data.message || "Failed to save scenario to cloud database."
        );
        return;
      }
      setSaveResult({
        id: data.id,
        url: data.url,
        name: scenarioName,
      });
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  };

  const copyShareUrl = async () => {
    if (!saveResult) return;
    const fullUrl = `${window.location.origin}${saveResult.url}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Compact Hero Intro */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Cloud Architecture &amp; Cost Advisor
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Model your startup workload, compare monthly costs on the fictional{" "}
            <strong className="text-slate-800">ABES Cloud</strong> rate card,
            simulate 24-hour auto-scaling delays, and save shareable scenarios.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium">
            Target Util: <strong>70%</strong>
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium">
            Min Instances: <strong>1</strong>
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium">
            Scale-Up Delay: <strong>1 hr</strong>
          </span>
        </div>
      </div>

      {/* Main Split Grid: Left Workload Form | Right Live Results */}
      <div className="grid gap-6 xl:grid-cols-[400px_1fr] xl:items-start">
        {/* LEFT: Workload Form */}
        <aside className="space-y-4 xl:sticky xl:top-20 no-print">
          {/* Optional AI Bonus: Plain-English Workload Filler */}
          <form
            onSubmit={handleAiParse}
            className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-4 shadow-sm"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Optional AI Bonus · Plain English
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Describe your startup workload and auto-fill the form below.
            </p>
            <textarea
              rows={2}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='e.g. "College exam portal for 800 students, spikes to 450 req/s, 500 GB storage, data must stay on campus"'
              className="mt-2.5 w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={aiLoading || aiPrompt.trim().length < 5}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {aiLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wand2 className="h-3.5 w-3.5" />
              )}
              {aiLoading ? "Parsing workload..." : "Auto-fill form from description"}
            </button>
            {aiNotice && (
              <div
                className={`mt-2 rounded-lg px-2.5 py-2 text-[11px] ${
                  aiNotice.type === "success"
                    ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                    : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                }`}
              >
                {aiNotice.text}
              </div>
            )}
          </form>

          {/* Main Workload Inputs Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              1. Workload Details
            </h2>

            {/* Templates */}
            <div className="mt-3">
              <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Quick Templates
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {WORKLOAD_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.id)}
                    className={`rounded-lg border px-2.5 py-2 text-left transition ${
                      activeTemplateId === tpl.id
                        ? "border-blue-500 bg-blue-50 text-blue-900 ring-1 ring-blue-200"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div className="truncate text-xs font-semibold">
                      {tpl.name}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {tpl.badge}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Scenario Name */}
            <div className="mt-4">
              <label
                htmlFor="scenario-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Scenario Name
              </label>
              <input
                id="scenario-name"
                type="text"
                value={workload.name || ""}
                onChange={(e) =>
                  setWorkload((p) => ({ ...p, name: e.target.value }))
                }
                placeholder="e.g. ABES Food Delivery v1"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Numeric Inputs */}
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="users-input"
                  className="block text-[11px] font-semibold text-slate-700"
                >
                  Users
                </label>
                <input
                  id="users-input"
                  type="number"
                  min={1}
                  max={1000000}
                  value={workload.users}
                  onChange={(e) =>
                    setWorkload((p) => ({
                      ...p,
                      users: Math.max(1, parseInt(e.target.value, 10) || 1),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label
                  htmlFor="storage-input"
                  className="block text-[11px] font-semibold text-slate-700"
                >
                  Storage (GB)
                </label>
                <input
                  id="storage-input"
                  type="number"
                  min={0}
                  max={1000000}
                  value={workload.storageGb}
                  onChange={(e) =>
                    setWorkload((p) => ({
                      ...p,
                      storageGb: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label
                  htmlFor="egress-input"
                  className="block text-[11px] font-semibold text-slate-700"
                >
                  Data Out (GB)
                </label>
                <input
                  id="egress-input"
                  type="number"
                  min={0}
                  max={1000000}
                  value={workload.dataOutGb}
                  onChange={(e) =>
                    setWorkload((p) => ({
                      ...p,
                      dataOutGb: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* IaaS VM Preference */}
            <div className="mt-3">
              <label
                htmlFor="vm-size"
                className="block text-xs font-semibold text-slate-700"
              >
                IaaS VM Size (for cost &amp; elasticity sim)
              </label>
              <select
                id="vm-size"
                value={workload.preferredVmSize || "auto"}
                onChange={(e) =>
                  setWorkload((p) => ({
                    ...p,
                    preferredVmSize: e.target.value as VmSelection,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="auto">Auto (Cheapest IaaS VM size)</option>
                <option value="small">Small — 2 vCPU, 4 GB (₹4/hr, 100 req/s)</option>
                <option value="medium">Medium — 4 vCPU, 8 GB (₹8/hr, 200 req/s)</option>
                <option value="large">Large — 8 vCPU, 16 GB (₹16/hr, 400 req/s)</option>
              </select>
            </div>

            {/* Checkboxes */}
            <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={workload.osControlNeeded}
                  onChange={(e) =>
                    setWorkload((p) => ({
                      ...p,
                      osControlNeeded: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs leading-snug text-slate-700">
                  <strong className="text-slate-900">OS-level control needed</strong>
                  <span className="block text-[11px] text-slate-500">
                    Root access, custom kernel, firewall, or VM packages
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={workload.dataOnCampus}
                  onChange={(e) =>
                    setWorkload((p) => ({
                      ...p,
                      dataOnCampus: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs leading-snug text-slate-700">
                  <strong className="text-slate-900">Data must stay on campus</strong>
                  <span className="block text-[11px] text-slate-500">
                    Triggers Private or Hybrid deployment rules
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={Boolean(workload.sharedWithInstitutions)}
                  onChange={(e) =>
                    setWorkload((p) => ({
                      ...p,
                      sharedWithInstitutions: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs leading-snug text-slate-700">
                  <strong className="text-slate-900">Shared with partner colleges</strong>
                  <span className="block text-[11px] text-slate-500">
                    Consortium / multi-campus workload → Community Cloud
                  </span>
                </span>
              </label>
            </div>

            {/* 24-Hour Traffic Curve Preview & Editor */}
            <div className="mt-4 border-t border-slate-100 pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    24-Hour Traffic Curve (req/s)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Peak {estimate.trafficSummary.maxRps} · Avg{" "}
                    {estimate.trafficSummary.avgRps} ·{" "}
                    {estimate.trafficSummary.trafficProfile}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => scaleTraffic(0.75)}
                    className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100"
                    title="Scale all hours by 0.75×"
                  >
                    −25%
                  </button>
                  <button
                    type="button"
                    onClick={() => scaleTraffic(1.25)}
                    className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100"
                    title="Scale all hours by 1.25×"
                  >
                    +25%
                  </button>
                </div>
              </div>

              <div className="mt-2 h-28 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trafficChartData}
                    margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="rpsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="hour"
                      tick={{ fontSize: 9, fill: "#64748b" }}
                      interval={5}
                    />
                    <YAxis tick={{ fontSize: 9, fill: "#64748b" }} />
                    <Tooltip
                      formatter={(v: number) => [`${v} req/s`, "Traffic"]}
                      contentStyle={{ fontSize: 11, borderRadius: 8 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="rps"
                      stroke="#2563eb"
                      strokeWidth={2}
                      fill="url(#rpsFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <button
                type="button"
                onClick={() => setShowHourlyEditor((v) => !v)}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {showHourlyEditor
                  ? "Hide 24-hour value grid"
                  : "Edit all 24 hourly req/s values"}
              </button>

              {showHourlyEditor && (
                <div className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  {workload.trafficCurve.map((val, idx) => (
                    <label key={idx} className="block text-[10px] text-slate-500">
                      <span className="font-medium">
                        {String(idx).padStart(2, "0")}h
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={100000}
                        value={val}
                        onChange={(e) => updateHour(idx, e.target.value)}
                        className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px] tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Save Scenario to Cloud Database */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleSaveScenario}
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving ? "Saving to cloud DB..." : "Save & Get Shareable URL"}
              </button>

              {saveError && (
                <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Database className="h-3.5 w-3.5" />
                    Could not save scenario
                  </div>
                  <p className="mt-1 leading-relaxed">{saveError}</p>
                </div>
              )}

              {saveResult && (
                <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <div className="font-semibold">
                    Saved “{saveResult.name}” to Postgres!
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Link
                      href={saveResult.url}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-800"
                    >
                      Open {saveResult.url}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={copyShareUrl}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT: Real-time Results & Simulations */}
        <div className="min-w-0">
          <EstimateResults
            estimate={estimate}
            scenarioTitle={workload.name || "CloudWise Scenario"}
          />
        </div>
      </div>
    </div>
  );
}
