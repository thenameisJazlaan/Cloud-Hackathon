import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  type IaasVmKey,
} from "@/config/cloudwise.config";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostOptionBreakdown,
  DecisionRule,
  DeploymentModel,
  ElasticityHourPoint,
  ElasticitySimulation,
  EstimateResult,
  IaasSizeComparison,
  MixedPlanResult,
  RecommendationResult,
  ServiceModel,
  SlaBreachEvent,
  TrafficSummary,
  WorkloadInput,
} from "./types";

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
const formatHour = (h: number): string => `${String(h).padStart(2, "0")}:00`;

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 0,
  }).format(Math.round(amount));
}

/**
 * Exact Page 1 formula:
 * instances needed in an hour = ceiling(requests per second ÷ (instance capacity × target utilisation)),
 * never below the minimum.
 */
export function calculateInstancesNeeded(
  rps: number,
  instanceCapacityRps: number,
  targetUtilisation: number = SYSTEM_PARAMETERS.targetUtilisation,
  minInstances: number = SYSTEM_PARAMETERS.minInstances
): number {
  if (!Number.isFinite(rps) || rps <= 0) {
    return minInstances;
  }
  const effectiveCapacity = instanceCapacityRps * targetUtilisation;
  return Math.max(minInstances, Math.ceil(rps / effectiveCapacity));
}

/**
 * Transparent rule catalog shown on the "How we decide" (/rules) page.
 * Evaluated in priority order: first matching rule in each category wins.
 */
export const DECISION_RULES: DecisionRule[] = [
  {
    id: "SVC-1",
    category: "Service Model",
    outcome: "IaaS",
    priority: 1,
    condition: "osControlNeeded === true",
    rationale:
      "When a workload needs OS-level control (custom kernel, firewall rules, specific runtime packages, or root access), PaaS and SaaS lock down the host OS. IaaS provides virtual machines with full administrative control.",
    concepts: ["IaaS", "Shared responsibility", "Virtualization"],
  },
  {
    id: "SVC-2",
    category: "Service Model",
    outcome: "SaaS",
    priority: 2,
    condition:
      "osControlNeeded === false AND dataOnCampus === false AND peakRps <= 80 AND SaaS monthly cost <= 1.25 × PaaS monthly cost",
    rationale:
      "For small teams with modest traffic and no custom OS requirement, turnkey SaaS removes infrastructure and deployment maintenance while staying cost-competitive per user.",
    concepts: ["SaaS", "Pay-as-you-go", "Total cost of ownership"],
  },
  {
    id: "SVC-3",
    category: "Service Model",
    outcome: "PaaS",
    priority: 3,
    condition:
      "osControlNeeded === false AND (traffic is bursty OR peakRps > 80 OR SaaS is > 1.25 × PaaS cost)",
    rationale:
      "When OS access is not required, PaaS delivers managed runtimes, automatic single-instance scaling, and lower operational overhead than managing VMs manually, while avoiding steep per-user SaaS pricing at scale.",
    concepts: ["PaaS", "Elasticity", "Measured service"],
  },
  {
    id: "DEP-1",
    category: "Deployment Model",
    outcome: "Community",
    priority: 1,
    condition: "sharedWithInstitutions === true",
    rationale:
      "A Community Cloud pools infrastructure and governance across partner institutions (e.g. AKTU / ABES consortium colleges) with shared compliance, research, or academic policies.",
    concepts: ["Community deployment", "Shared governance"],
  },
  {
    id: "DEP-2",
    category: "Deployment Model",
    outcome: "Hybrid",
    priority: 2,
    condition: "dataOnCampus === true AND (peakToAvgRatio >= 1.8 OR dataOutGb >= 300)",
    rationale:
      "Sensitive data stays on campus (private infrastructure) for sovereignty and compliance, while bursty peaks or high outbound traffic spill elastically into the public cloud without over-buying local hardware.",
    concepts: ["Hybrid deployment", "Cloud bursting", "Elasticity"],
  },
  {
    id: "DEP-3",
    category: "Deployment Model",
    outcome: "Private",
    priority: 3,
    condition: "dataOnCampus === true AND peakToAvgRatio < 1.8 AND dataOutGb < 300",
    rationale:
      "When records must remain strictly on campus and demand is steady without extreme spikes, a dedicated Private Cloud keeps full physical/logical control inside the campus network.",
    concepts: ["Private deployment", "Data sovereignty"],
  },
  {
    id: "DEP-4",
    category: "Deployment Model",
    outcome: "Public",
    priority: 4,
    condition: "dataOnCampus === false AND sharedWithInstitutions === false",
    rationale:
      "With no on-campus residency mandate or multi-institution consortium requirement, Public Cloud maximizes on-demand elasticity, lowest upfront CapEx, and pay-as-you-go economics.",
    concepts: ["Public deployment", "On-demand self-service", "Pay-as-you-go"],
  },
];

export function summarizeTraffic(trafficCurve: number[]): TrafficSummary {
  const minRps = Math.min(...trafficCurve);
  const maxRps = Math.max(...trafficCurve);
  const sumRps = trafficCurve.reduce((acc, v) => acc + v, 0);
  const avgRps = sumRps / trafficCurve.length;
  const peakHour = trafficCurve.indexOf(maxRps);
  const peakToAvgRatio = avgRps > 0 ? maxRps / avgRps : 1;

  let trafficProfile: TrafficSummary["trafficProfile"] = "Flat / Steady";
  if (peakToAvgRatio >= 2.2) {
    trafficProfile = "Spiky / Bursty";
  } else if (peakToAvgRatio >= 1.45) {
    trafficProfile = "Moderate Variation";
  }

  return {
    minRps: round2(minRps),
    maxRps: round2(maxRps),
    avgRps: round2(avgRps),
    peakHour,
    peakHourLabel: formatHour(peakHour),
    peakToAvgRatio: round2(peakToAvgRatio),
    trafficProfile,
  };
}

/**
 * Simulates 24-hour elastic scaling with the configured 1-hour scale-up delay.
 * A newly requested instance during hour h serves traffic only from hour h + delay.
 */
export function simulateElasticity(
  trafficCurve: number[],
  optionLabel: string,
  vmOrTier: string,
  instanceCapacityRps: number,
  hourlyRateInr: number
): ElasticitySimulation {
  const {
    targetUtilisation,
    minInstances,
    scaleUpDelayHours,
    daysPerMonth,
  } = SYSTEM_PARAMETERS;
  const effectiveCapacityRps = round2(instanceCapacityRps * targetUtilisation);

  const needed = trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, instanceCapacityRps, targetUtilisation, minInstances)
  );
  const peakInstances = Math.max(...needed);
  const minInstancesUsed = Math.min(...needed);

  // Queue of scale-up boot completions indexed by hour index they become ready.
  const hourly: ElasticityHourPoint[] = [];
  const slaBreaches: SlaBreachEvent[] = [];
  let active = needed[0];
  let scheduledReady = needed[0];
  const readyAtHour = new Array<number>(24).fill(0);
  readyAtHour[0] = needed[0];

  for (let h = 0; h < 24; h++) {
    const rps = trafficCurve[h];
    const req = needed[h];

    if (h === 0) {
      active = needed[0];
      scheduledReady = needed[0];
    } else {
      // Any instances whose boot completed by hour h are now available to serve.
      const bootedNow = Math.max(active, readyAtHour[h]);
      if (req <= bootedNow) {
        // Scale-down happens immediately; never below minimum.
        active = Math.max(minInstances, req);
        scheduledReady = active;
      } else {
        // Scale-up requested now, but serves only from h + scaleUpDelayHours.
        active = bootedNow;
        if (req > scheduledReady) {
          scheduledReady = req;
          const readyIdx = h + scaleUpDelayHours;
          if (readyIdx < 24) {
            readyAtHour[readyIdx] = Math.max(readyAtHour[readyIdx], req);
          }
        }
      }
    }

    const availableEffectiveRps = active * instanceCapacityRps * targetUtilisation;
    const slaBreach = active < req;
    const shortfallRps = slaBreach ? round2(Math.max(0, rps - availableEffectiveRps)) : 0;
    const utilisationPct =
      active * instanceCapacityRps > 0
        ? round2((rps / (active * instanceCapacityRps)) * 100)
        : 0;

    hourly.push({
      hour: h,
      label: formatHour(h),
      rps: round2(rps),
      neededInstances: req,
      activeInstances: active,
      fixedInstances: peakInstances,
      capacityNeededOk: !slaBreach,
      slaBreach,
      shortfallRps,
      utilisationPct,
      hourlyElasticCostInr: round2(req * hourlyRateInr),
      hourlyFixedCostInr: round2(peakInstances * hourlyRateInr),
    });

    if (slaBreach) {
      slaBreaches.push({
        hour: h,
        label: formatHour(h),
        rps: round2(rps),
        neededInstances: req,
        activeInstances: active,
        availableEffectiveRps: round2(availableEffectiveRps),
        shortfallRps,
        utilisationPct,
        reason: `Traffic jumped to ${round2(rps)} req/s requiring ${req} instance(s), but only ${active} were serving during the ${scaleUpDelayHours}-hour scale-up delay (shortfall: ${shortfallRps} req/s at ${Math.round(targetUtilisation * 100)}% target utilisation).`,
      });
    }
  }

  const fixedInstanceHoursPerDay = peakInstances * 24;
  const elasticInstanceHoursPerDay = needed.reduce((acc, v) => acc + v, 0);
  const overProvisioningWastePct =
    fixedInstanceHoursPerDay > 0
      ? round2(
          ((fixedInstanceHoursPerDay - elasticInstanceHoursPerDay) /
            fixedInstanceHoursPerDay) *
            100
        )
      : 0;

  const fixedMonthlyComputeInr = round2(
    fixedInstanceHoursPerDay * hourlyRateInr * daysPerMonth
  );
  const elasticMonthlyComputeInr = round2(
    elasticInstanceHoursPerDay * hourlyRateInr * daysPerMonth
  );
  const monthlySavingsInr = round2(fixedMonthlyComputeInr - elasticMonthlyComputeInr);

  return {
    optionLabel,
    vmOrTier,
    hourlyRateInr,
    instanceCapacityRps,
    effectiveCapacityRps,
    peakInstances,
    minInstancesUsed,
    fixedInstanceHoursPerDay,
    elasticInstanceHoursPerDay,
    overProvisioningWastePct,
    fixedMonthlyComputeInr,
    elasticMonthlyComputeInr,
    monthlySavingsInr,
    slaBreachHours: slaBreaches.map((b) => b.hour),
    slaBreaches,
    hourly,
  };
}

function compareIaasSizes(trafficCurve: number[]): IaasSizeComparison[] {
  const keys: IaasVmKey[] = ["small", "medium", "large"];
  return keys.map((vmSize) => {
    const spec = ABES_RATE_CARD.iaasVms[vmSize];
    const needed = trafficCurve.map((rps) =>
      calculateInstancesNeeded(rps, spec.capacityRps)
    );
    const instanceHoursPerDay = needed.reduce((sum, n) => sum + n, 0);
    const peakInstances = Math.max(...needed);

    const onDemandComputeInr = round2(
      instanceHoursPerDay * spec.hourlyRateInr * SYSTEM_PARAMETERS.daysPerMonth
    );
    const reservedComputeInr = round2(
      peakInstances *
        spec.hourlyRateInr *
        (1 - ABES_RATE_CARD.reservedIaas.discountRate) *
        ABES_RATE_CARD.reservedIaas.billedHoursPerMonth
    );

    return {
      vmSize,
      label: spec.label,
      hourlyRateInr: spec.hourlyRateInr,
      effectiveCapacityRps: round2(spec.capacityRps * SYSTEM_PARAMETERS.targetUtilisation),
      onDemandComputeInr,
      reservedComputeInr,
      peakInstances,
      instanceHoursPerDay,
    };
  });
}

function computeOptimalMixedPlan(
  trafficCurve: number[],
  storageInr: number,
  transferInr: number,
  cheapestOnDemandInr: number,
  cheapestReservedInr: number
): MixedPlanResult {
  const keys: IaasVmKey[] = ["small", "medium", "large"];
  let best: MixedPlanResult | null = null;

  for (const vmSize of keys) {
    const spec = ABES_RATE_CARD.iaasVms[vmSize];
    const needed = trafficCurve.map((rps) =>
      calculateInstancesNeeded(rps, spec.capacityRps)
    );
    const peak = Math.max(...needed);
    const reservedUnitMonthly =
      spec.hourlyRateInr *
      (1 - ABES_RATE_CARD.reservedIaas.discountRate) *
      ABES_RATE_CARD.reservedIaas.billedHoursPerMonth;

    const sweep: MixedPlanResult["sweep"] = [];
    let bestForVm: {
      reservedInstances: number;
      reservedCostInr: number;
      onDemandCostInr: number;
      totalComputeInr: number;
      maxOnDemand: number;
    } | null = null;

    for (let r = 0; r <= peak; r++) {
      const reservedCost = r * reservedUnitMonthly;
      let onDemandHoursPerDay = 0;
      let maxOd = 0;
      for (const hNeeded of needed) {
        const od = Math.max(0, hNeeded - r);
        onDemandHoursPerDay += od;
        if (od > maxOd) maxOd = od;
      }
      const onDemandCost =
        onDemandHoursPerDay * spec.hourlyRateInr * SYSTEM_PARAMETERS.daysPerMonth;
      const totalCompute = reservedCost + onDemandCost;

      sweep.push({
        reservedInstances: r,
        reservedCostInr: round2(reservedCost),
        onDemandCostInr: round2(onDemandCost),
        totalComputeInr: round2(totalCompute),
      });

      if (!bestForVm || totalCompute < bestForVm.totalComputeInr) {
        bestForVm = {
          reservedInstances: r,
          reservedCostInr: reservedCost,
          onDemandCostInr: onDemandCost,
          totalComputeInr: totalCompute,
          maxOnDemand: maxOd,
        };
      }
    }

    if (bestForVm && (!best || bestForVm.totalComputeInr < best.totalComputeInr)) {
      const totalMonthly = bestForVm.totalComputeInr + storageInr + transferInr;
      const bestSingle = Math.min(cheapestOnDemandInr, cheapestReservedInr);
      const savingsPct =
        bestSingle > 0
          ? round2(((bestSingle - bestForVm.totalComputeInr) / bestSingle) * 100)
          : 0;

      best = {
        vmSize,
        vmLabel: spec.label,
        reservedInstances: bestForVm.reservedInstances,
        maxOnDemandInstances: bestForVm.maxOnDemand,
        peakInstances: peak,
        reservedMonthlyInr: round2(bestForVm.reservedCostInr),
        onDemandMonthlyInr: round2(bestForVm.onDemandCostInr),
        storageInr: round2(storageInr),
        transferInr: round2(transferInr),
        totalComputeInr: round2(bestForVm.totalComputeInr),
        totalMonthlyInr: round2(totalMonthly),
        savingsVsOnDemandInr: round2(cheapestOnDemandInr - bestForVm.totalComputeInr),
        savingsVsReservedInr: round2(cheapestReservedInr - bestForVm.totalComputeInr),
        savingsVsBestSinglePct: Math.max(0, savingsPct),
        explanation:
          bestForVm.reservedInstances === 0
            ? `Traffic is too spiky for reserved capacity to pay off — running 100% on-demand on ${spec.label} is cheapest.`
            : bestForVm.maxOnDemand === 0
              ? `Traffic is steady enough that reserving all ${bestForVm.reservedInstances} ${spec.label} instance(s) beats every mixed split.`
              : `Reserve ${bestForVm.reservedInstances} base ${spec.label} instance(s) (40% off for 720h) and burst up to ${bestForVm.maxOnDemand} on-demand instance(s) during peaks.`,
        sweep,
      };
    }
  }

  return best!;
}

function computeBreakEven(
  onPremServers: number,
  cloudLabel: string,
  cloudMonthlyTotalInr: number,
  storageInr: number,
  transferInr: number
): BreakEvenAnalysis {
  const { oneTimeCostInr, monthlyPowerAndUpkeepInr, amortizationMonths } =
    ABES_RATE_CARD.onPremise;
  const horizon = SYSTEM_PARAMETERS.breakEvenHorizonMonths;

  const onPremUpfrontTotalInr = onPremServers * oneTimeCostInr;
  const onPremPowerMonthlyInr = onPremServers * monthlyPowerAndUpkeepInr;
  const onPremMonthlyOngoingInr = onPremPowerMonthlyInr + storageInr + transferInr;
  const onPremAmortizedMonthlyInr =
    onPremServers * (oneTimeCostInr / amortizationMonths) + onPremMonthlyOngoingInr;

  const points: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let m = 0; m <= horizon; m++) {
    const onPremCum = onPremUpfrontTotalInr + onPremMonthlyOngoingInr * m;
    const cloudCum = cloudMonthlyTotalInr * m;
    if (m >= 1 && breakEvenMonth === null && onPremCum <= cloudCum) {
      breakEvenMonth = m;
    }
    points.push({
      month: m,
      onPremCumulativeInr: round2(onPremCum),
      cloudCumulativeInr: round2(cloudCum),
      differenceInr: round2(cloudCum - onPremCum),
    });
  }

  const summary =
    breakEvenMonth !== null
      ? `On-premise (${onPremServers} server${onPremServers > 1 ? "s" : ""}) overtakes ${cloudLabel} in Month ${breakEvenMonth} (${(breakEvenMonth / 12).toFixed(1)} years), after paying ${formatInr(onPremUpfrontTotalInr)} upfront.`
      : cloudMonthlyTotalInr <= onPremMonthlyOngoingInr
        ? `${cloudLabel} (${formatInr(cloudMonthlyTotalInr)}/mo) stays cheaper than on-premise ongoing costs (${formatInr(onPremMonthlyOngoingInr)}/mo) indefinitely — on-premise never breaks even.`
        : `On-premise does not break even within ${horizon} months (${horizon / 12} years) compared to ${cloudLabel}; cloud preserves capital over the planning horizon.`;

  return {
    comparisonCloudLabel: cloudLabel,
    comparisonCloudMonthlyInr: round2(cloudMonthlyTotalInr),
    onPremServers,
    onPremUpfrontTotalInr: round2(onPremUpfrontTotalInr),
    onPremMonthlyOngoingInr: round2(onPremMonthlyOngoingInr),
    onPremAmortizedMonthlyInr: round2(onPremAmortizedMonthlyInr),
    breakEvenMonth,
    summary,
    points,
  };
}

function buildRecommendation(
  workload: WorkloadInput,
  trafficSummary: TrafficSummary,
  monthlyCosts: CostOptionBreakdown[]
): RecommendationResult {
  const paas = monthlyCosts.find((c) => c.id === "paas")!;
  const saas = monthlyCosts.find((c) => c.id === "saas")!;
  const onDemand = monthlyCosts.find((c) => c.id === "iaas_on_demand")!;

  let serviceModel: ServiceModel;
  let serviceRuleId: string;
  let serviceReason: string;

  if (workload.osControlNeeded) {
    serviceModel = "IaaS";
    serviceRuleId = "SVC-1";
    serviceReason = `You requested OS-level control, which requires root/admin access to the virtual machine stack. Neither PaaS nor SaaS exposes the underlying OS, so IaaS (${onDemand.unitsLabel}) is recommended.`;
  } else if (
    !workload.dataOnCampus &&
    trafficSummary.maxRps <= 80 &&
    saas.totalInr <= paas.totalInr * 1.25
  ) {
    serviceModel = "SaaS";
    serviceRuleId = "SVC-2";
    serviceReason = `With ${workload.users} user(s), modest peak traffic (${trafficSummary.maxRps} req/s), no OS-level control needed, and SaaS costing ${formatInr(saas.totalInr)}/mo (within 25% of PaaS at ${formatInr(paas.totalInr)}/mo), turnkey SaaS eliminates operations overhead.`;
  } else {
    serviceModel = "PaaS";
    serviceRuleId = "SVC-3";
    const extraReason =
      saas.totalInr > paas.totalInr * 1.25
        ? `SaaS (${formatInr(saas.totalInr)}/mo) is significantly pricier than PaaS (${formatInr(paas.totalInr)}/mo) for ${workload.users} users`
        : workload.dataOnCampus
          ? "keeping sensitive data isolated fits managed application hosting better than multi-tenant SaaS"
          : `your traffic reaches ${trafficSummary.maxRps} req/s (${trafficSummary.trafficProfile.toLowerCase()})`;
    serviceReason = `No OS-level control is required and ${extraReason}. PaaS scales automatically one instance at a time (${ABES_RATE_CARD.paas.capacityRps} req/s each) without VM patching.`;
  }

  let deploymentModel: DeploymentModel;
  let deploymentRuleId: string;
  let deploymentReason: string;

  if (workload.sharedWithInstitutions) {
    deploymentModel = "Community";
    deploymentRuleId = "DEP-1";
    deploymentReason =
      "This workload is shared across partner institutions with common academic or compliance policies, which maps directly to a Community Cloud.";
  } else if (workload.dataOnCampus) {
    if (trafficSummary.peakToAvgRatio >= 1.8 || workload.dataOutGb >= 300) {
      deploymentModel = "Hybrid";
      deploymentRuleId = "DEP-2";
      deploymentReason = `Data must stay on campus, yet traffic varies ${trafficSummary.peakToAvgRatio}x (peak ${trafficSummary.maxRps} vs avg ${trafficSummary.avgRps} req/s) with ${workload.dataOutGb} GB egress. Keep databases on-campus (Private) and burst stateless compute to Public Cloud.`;
    } else {
      deploymentModel = "Private";
      deploymentRuleId = "DEP-3";
      deploymentReason = `Data must stay on campus and traffic is relatively steady (${trafficSummary.peakToAvgRatio}x peak-to-average, ${workload.dataOutGb} GB egress), making a dedicated Private Cloud clean and compliant.`;
    }
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "DEP-4";
    deploymentReason =
      "There is no on-campus data residency constraint or multi-institution consortium requirement, so Public Cloud delivers instant elasticity and pure pay-as-you-go economics.";
  }

  const matchedRules = DECISION_RULES.filter(
    (r) => r.id === serviceRuleId || r.id === deploymentRuleId
  );

  const keyCharacteristics = [
    trafficSummary.peakToAvgRatio >= 1.8
      ? "Rapid Elasticity (auto-scale handles spikes)"
      : "Measured Service (pay strictly for consumed capacity)",
    "On-Demand Self-Service",
    "Resource Pooling",
  ];

  const tradeoffs: string[] = [];
  if (serviceModel === "IaaS") {
    tradeoffs.push("More patching, monitoring, and OS security effort than PaaS/SaaS.");
  } else if (serviceModel === "PaaS") {
    tradeoffs.push("Less kernel/OS customization than IaaS, balanced by lower ops effort.");
  } else {
    tradeoffs.push("Minimal customization and potential vendor lock-in at very large user counts.");
  }
  if (deploymentModel === "Hybrid") {
    tradeoffs.push("Requires secure VPN/tunnel linking campus data store to public compute.");
  } else if (deploymentModel === "Private") {
    tradeoffs.push("Higher upfront hardware CapEx and slower peak expansion than public cloud.");
  } else if (deploymentModel === "Public") {
    tradeoffs.push("Data leaves campus; verify encryption and regional compliance controls.");
  }

  return {
    serviceModel,
    deploymentModel,
    serviceRuleId,
    deploymentRuleId,
    serviceReason,
    deploymentReason,
    summary: `Recommended: ${serviceModel} on ${deploymentModel} Cloud`,
    keyCharacteristics,
    tradeoffs,
    matchedRules,
  };
}

/**
 * Main entry point: calculates the complete CloudWise advisory report for a workload.
 */
export function estimateWorkload(rawWorkload: WorkloadInput): EstimateResult {
  const workload: WorkloadInput = {
    ...rawWorkload,
    sharedWithInstitutions: Boolean(rawWorkload.sharedWithInstitutions),
    preferredVmSize: rawWorkload.preferredVmSize ?? "auto",
  };

  const trafficSummary = summarizeTraffic(workload.trafficCurve);
  const storageInr = round2(workload.storageGb * ABES_RATE_CARD.storage.perGbMonthInr);
  const transferInr = round2(
    workload.dataOutGb * ABES_RATE_CARD.dataTransferOut.perGbInr
  );

  const iaasSizeComparison = compareIaasSizes(workload.trafficCurve);

  // Pick requested VM size, or cheapest IaaS VM for on-demand when set to "auto".
  const selectedIaasVm: IaasVmKey =
    workload.preferredVmSize && workload.preferredVmSize !== "auto"
      ? workload.preferredVmSize
      : [...iaasSizeComparison].sort(
          (a, b) => a.onDemandComputeInr - b.onDemandComputeInr
        )[0].vmSize;

  const selectedVmSpec = ABES_RATE_CARD.iaasVms[selectedIaasVm];
  const selectedVmStats = iaasSizeComparison.find((s) => s.vmSize === selectedIaasVm)!;

  // Elasticity simulations for selected IaaS VM and for PaaS.
  const elasticity = simulateElasticity(
    workload.trafficCurve,
    "On-Demand IaaS",
    selectedVmSpec.label,
    selectedVmSpec.capacityRps,
    selectedVmSpec.hourlyRateInr
  );
  const paasElasticity = simulateElasticity(
    workload.trafficCurve,
    "PaaS Auto-Scale",
    ABES_RATE_CARD.paas.label,
    ABES_RATE_CARD.paas.capacityRps,
    ABES_RATE_CARD.paas.hourlyRateInr
  );

  // On-demand IaaS (selected VM)
  const iaasOnDemand: CostOptionBreakdown = {
    id: "iaas_on_demand",
    label: `On-Demand IaaS (${selectedVmSpec.key.toUpperCase()})`,
    shortLabel: "On-Demand IaaS",
    serviceModel: "IaaS",
    vmSize: selectedIaasVm,
    computeInr: selectedVmStats.onDemandComputeInr,
    storageInr,
    transferInr,
    totalInr: round2(selectedVmStats.onDemandComputeInr + storageInr + transferInr),
    unitsLabel: `${selectedVmStats.peakInstances} peak × ${selectedVmSpec.label}`,
    peakInstances: selectedVmStats.peakInstances,
    avgInstances: round2(selectedVmStats.instanceHoursPerDay / 24),
    instanceHoursPerDay: selectedVmStats.instanceHoursPerDay,
    effectiveCapacityRps: selectedVmStats.effectiveCapacityRps,
    notes: `₹${selectedVmSpec.hourlyRateInr}/hr × ${selectedVmStats.instanceHoursPerDay} instance-hrs/day × 30 days.`,
  };

  // Reserved IaaS (40% off, charged for all 720 hours of the month for peak instances)
  const iaasReserved: CostOptionBreakdown = {
    id: "iaas_reserved",
    label: `Reserved IaaS (${selectedVmSpec.key.toUpperCase()})`,
    shortLabel: "Reserved IaaS",
    serviceModel: "IaaS",
    vmSize: selectedIaasVm,
    computeInr: selectedVmStats.reservedComputeInr,
    storageInr,
    transferInr,
    totalInr: round2(selectedVmStats.reservedComputeInr + storageInr + transferInr),
    unitsLabel: `${selectedVmStats.peakInstances} reserved × 720 hrs`,
    peakInstances: selectedVmStats.peakInstances,
    avgInstances: selectedVmStats.peakInstances,
    instanceHoursPerDay: selectedVmStats.peakInstances * 24,
    effectiveCapacityRps: selectedVmStats.effectiveCapacityRps,
    notes: `40% off ₹${selectedVmSpec.hourlyRateInr}/hr (₹${round2(selectedVmSpec.hourlyRateInr * 0.6)}/hr) for all 720 hrs × ${selectedVmStats.peakInstances} peak VM(s).`,
  };

  // PaaS
  const paasCost: CostOptionBreakdown = {
    id: "paas",
    label: "PaaS App Instances",
    shortLabel: "PaaS",
    serviceModel: "PaaS",
    computeInr: paasElasticity.elasticMonthlyComputeInr,
    storageInr,
    transferInr,
    totalInr: round2(paasElasticity.elasticMonthlyComputeInr + storageInr + transferInr),
    unitsLabel: `${paasElasticity.peakInstances} peak PaaS instance(s)`,
    peakInstances: paasElasticity.peakInstances,
    avgInstances: round2(paasElasticity.elasticInstanceHoursPerDay / 24),
    instanceHoursPerDay: paasElasticity.elasticInstanceHoursPerDay,
    effectiveCapacityRps: paasElasticity.effectiveCapacityRps,
    notes: `₹${ABES_RATE_CARD.paas.hourlyRateInr}/hr × ${paasElasticity.elasticInstanceHoursPerDay} instance-hrs/day × 30 days (scales 1 instance at a time).`,
  };

  // SaaS
  const saasComputeInr = round2(
    workload.users * ABES_RATE_CARD.saas.monthlyPerUserInr
  );
  const saasCost: CostOptionBreakdown = {
    id: "saas",
    label: "SaaS Subscription",
    shortLabel: "SaaS",
    serviceModel: "SaaS",
    computeInr: saasComputeInr,
    storageInr,
    transferInr,
    totalInr: round2(saasComputeInr + storageInr + transferInr),
    unitsLabel: `${workload.users} user seat(s)`,
    peakInstances: 1,
    avgInstances: 1,
    instanceHoursPerDay: SYSTEM_PARAMETERS.hoursPerMonth / SYSTEM_PARAMETERS.daysPerMonth,
    effectiveCapacityRps: "Unlimited",
    notes: `₹${ABES_RATE_CARD.saas.monthlyPerUserInr}/user/mo × ${workload.users} user(s); unlimited req/s capacity.`,
  };

  // On-Premise (= VM Large capacity: 400 req/s, ₹2,40,000 over 36 months + ₹3,000/mo power & upkeep)
  const onPremServers = calculateInstancesNeeded(
    trafficSummary.maxRps,
    ABES_RATE_CARD.onPremise.capacityRps
  );
  const onPremComputeMonthly = round2(
    onPremServers *
      (ABES_RATE_CARD.onPremise.oneTimeCostInr /
        ABES_RATE_CARD.onPremise.amortizationMonths +
        ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr)
  );
  const onPremCost: CostOptionBreakdown = {
    id: "on_premise",
    label: "On-Premise Server",
    shortLabel: "On-Premise",
    serviceModel: "On-Premise",
    computeInr: onPremComputeMonthly,
    storageInr,
    transferInr,
    totalInr: round2(onPremComputeMonthly + storageInr + transferInr),
    unitsLabel: `${onPremServers} server(s) (= VM Large)`,
    peakInstances: onPremServers,
    avgInstances: onPremServers,
    instanceHoursPerDay: onPremServers * 24,
    effectiveCapacityRps: round2(
      ABES_RATE_CARD.onPremise.capacityRps * SYSTEM_PARAMETERS.targetUtilisation
    ),
    notes: `${onPremServers} × (₹2,40,000 ÷ 36 mo + ₹3,000/mo power & upkeep). Storage & transfer shown separately for apples-to-apples comparison.`,
  };

  const monthlyCosts: CostOptionBreakdown[] = [
    iaasOnDemand,
    iaasReserved,
    paasCost,
    saasCost,
    onPremCost,
  ];

  const cheapestOption = [...monthlyCosts].sort((a, b) => a.totalInr - b.totalInr)[0];

  // Recommendation engine
  const recommendation = buildRecommendation(workload, trafficSummary, monthlyCosts);

  // Bonus: Optimal Mixed Plan (reserved base + on-demand peak across all VM sizes)
  const cheapestOnDemandCompute = Math.min(
    ...iaasSizeComparison.map((s) => s.onDemandComputeInr)
  );
  const cheapestReservedCompute = Math.min(
    ...iaasSizeComparison.map((s) => s.reservedComputeInr)
  );
  const mixedPlan = computeOptimalMixedPlan(
    workload.trafficCurve,
    storageInr,
    transferInr,
    cheapestOnDemandCompute,
    cheapestReservedCompute
  );

  // Bonus: Break-even chart comparing on-premise against the cheapest cloud option (excluding on-prem)
  const cheapestCloudOption = [...monthlyCosts]
    .filter((c) => c.id !== "on_premise")
    .sort((a, b) => a.totalInr - b.totalInr)[0];
  const breakEven = computeBreakEven(
    onPremServers,
    cheapestCloudOption.shortLabel,
    cheapestCloudOption.totalInr,
    storageInr,
    transferInr
  );

  return {
    parameters: {
      targetUtilisation: SYSTEM_PARAMETERS.targetUtilisation,
      minInstances: SYSTEM_PARAMETERS.minInstances,
      scaleUpDelayHours: SYSTEM_PARAMETERS.scaleUpDelayHours,
      daysPerMonth: SYSTEM_PARAMETERS.daysPerMonth,
      hoursPerMonth: SYSTEM_PARAMETERS.hoursPerMonth,
      onPremAmortizationMonths: SYSTEM_PARAMETERS.onPremAmortizationMonths,
    },
    workload,
    trafficSummary,
    selectedIaasVm,
    iaasSizeComparison,
    monthlyCosts,
    cheapestOptionId: cheapestOption.id,
    cheapestOptionLabel: cheapestOption.label,
    recommendation,
    elasticity,
    paasElasticity,
    mixedPlan,
    breakEven,
    generatedAt: new Date().toISOString(),
  };
}
