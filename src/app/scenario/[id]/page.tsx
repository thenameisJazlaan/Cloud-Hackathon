import { notFound } from "next/navigation";
import { Calendar, Database, Users } from "lucide-react";
import {
  DatabaseNotConfiguredError,
  getScenarioById,
} from "@/lib/db";
import { EstimateResults } from "@/components/EstimateResults";
import { ShareScenarioActions } from "@/components/ShareScenarioActions";

export const dynamic = "force-dynamic";

export default async function ScenarioPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  let scenario = null;
  let dbError: string | null = null;

  try {
    scenario = await getScenarioById(id);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      dbError = err.message;
    } else {
      dbError = "Unable to connect to the cloud database right now.";
    }
  }

  if (dbError) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <div className="flex items-center gap-2 font-bold">
          <Database className="h-5 w-5" />
          Database connection required
        </div>
        <p className="mt-2 text-sm leading-relaxed">{dbError}</p>
        <div className="mt-4">
          <ShareScenarioActions id={id} />
        </div>
      </div>
    );
  }

  if (!scenario) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700">
            Saved Scenario · ID: <code className="rounded bg-blue-50 px-1.5 py-0.5">{scenario.id}</code>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            {scenario.name}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {scenario.workload.users} users
            </span>
            <span>Peak {scenario.estimate.trafficSummary.maxRps} req/s</span>
            <span>{scenario.workload.storageGb} GB storage</span>
            <span>{scenario.workload.dataOutGb} GB data-out</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(scenario.createdAt).toLocaleString("en-IN")}
            </span>
          </div>
        </div>
        <ShareScenarioActions id={scenario.id} />
      </div>

      <EstimateResults
        estimate={scenario.estimate}
        scenarioTitle={scenario.name}
      />
    </div>
  );
}
