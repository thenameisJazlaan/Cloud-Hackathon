import type { IaasVmKey } from "@/config/cloudwise.config";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";
export type VmSelection = "auto" | IaasVmKey;

export interface WorkloadInput {
  name?: string;
  users: number;
  /** Exactly 24 hourly request-per-second (req/s) values for hours 00:00..23:00 */
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  /** Optional shared-institution / university consortium flag for Community deployment */
  sharedWithInstitutions?: boolean;
  /** Optional VM size override; defaults to "auto" (cheapest IaaS size) */
  preferredVmSize?: VmSelection;
}

export interface CostOptionBreakdown {
  id: "iaas_on_demand" | "iaas_reserved" | "paas" | "saas" | "on_premise";
  label: string;
  shortLabel: string;
  serviceModel: ServiceModel | "On-Premise";
  vmSize?: IaasVmKey;
  computeInr: number;
  storageInr: number;
  transferInr: number;
  totalInr: number;
  /** Unit count: peak instances, server count, or user seats */
  unitsLabel: string;
  peakInstances: number;
  avgInstances: number;
  instanceHoursPerDay: number;
  effectiveCapacityRps: number | "Unlimited";
  notes: string;
}

export interface IaasSizeComparison {
  vmSize: IaasVmKey;
  label: string;
  hourlyRateInr: number;
  effectiveCapacityRps: number;
  onDemandComputeInr: number;
  reservedComputeInr: number;
  peakInstances: number;
  instanceHoursPerDay: number;
}

export interface ElasticityHourPoint {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  fixedInstances: number;
  capacityNeededOk: boolean;
  slaBreach: boolean;
  shortfallRps: number;
  utilisationPct: number;
  hourlyElasticCostInr: number;
  hourlyFixedCostInr: number;
}

export interface SlaBreachEvent {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  availableEffectiveRps: number;
  shortfallRps: number;
  utilisationPct: number;
  reason: string;
}

export interface ElasticitySimulation {
  optionLabel: string;
  vmOrTier: string;
  hourlyRateInr: number;
  instanceCapacityRps: number;
  effectiveCapacityRps: number;
  peakInstances: number;
  minInstancesUsed: number;
  fixedInstanceHoursPerDay: number;
  elasticInstanceHoursPerDay: number;
  overProvisioningWastePct: number;
  fixedMonthlyComputeInr: number;
  elasticMonthlyComputeInr: number;
  monthlySavingsInr: number;
  slaBreachHours: number[];
  slaBreaches: SlaBreachEvent[];
  hourly: ElasticityHourPoint[];
}

export interface DecisionRule {
  id: string;
  category: "Service Model" | "Deployment Model";
  outcome: ServiceModel | DeploymentModel;
  priority: number;
  condition: string;
  rationale: string;
  concepts: string[];
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceRuleId: string;
  deploymentRuleId: string;
  serviceReason: string;
  deploymentReason: string;
  summary: string;
  keyCharacteristics: string[];
  tradeoffs: string[];
  matchedRules: DecisionRule[];
}

export interface MixedPlanResult {
  vmSize: IaasVmKey;
  vmLabel: string;
  reservedInstances: number;
  maxOnDemandInstances: number;
  peakInstances: number;
  reservedMonthlyInr: number;
  onDemandMonthlyInr: number;
  storageInr: number;
  transferInr: number;
  totalComputeInr: number;
  totalMonthlyInr: number;
  savingsVsOnDemandInr: number;
  savingsVsReservedInr: number;
  savingsVsBestSinglePct: number;
  explanation: string;
  /** Candidates evaluated across reserved counts for the winning VM size */
  sweep: Array<{
    reservedInstances: number;
    reservedCostInr: number;
    onDemandCostInr: number;
    totalComputeInr: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremCumulativeInr: number;
  cloudCumulativeInr: number;
  differenceInr: number;
}

export interface BreakEvenAnalysis {
  comparisonCloudLabel: string;
  comparisonCloudMonthlyInr: number;
  onPremServers: number;
  onPremUpfrontTotalInr: number;
  onPremMonthlyOngoingInr: number;
  onPremAmortizedMonthlyInr: number;
  breakEvenMonth: number | null;
  summary: string;
  points: BreakEvenPoint[];
}

export interface TrafficSummary {
  minRps: number;
  maxRps: number;
  avgRps: number;
  peakHour: number;
  peakHourLabel: string;
  peakToAvgRatio: number;
  trafficProfile: "Flat / Steady" | "Moderate Variation" | "Spiky / Bursty";
}

export interface EstimateResult {
  parameters: {
    targetUtilisation: number;
    minInstances: number;
    scaleUpDelayHours: number;
    daysPerMonth: number;
    hoursPerMonth: number;
    onPremAmortizationMonths: number;
  };
  workload: WorkloadInput;
  trafficSummary: TrafficSummary;
  selectedIaasVm: IaasVmKey;
  iaasSizeComparison: IaasSizeComparison[];
  monthlyCosts: CostOptionBreakdown[];
  cheapestOptionId: CostOptionBreakdown["id"];
  cheapestOptionLabel: string;
  recommendation: RecommendationResult;
  elasticity: ElasticitySimulation;
  paasElasticity: ElasticitySimulation;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenAnalysis;
  generatedAt: string;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  workload: WorkloadInput;
  estimate: EstimateResult;
  createdAt: string;
}
