/**
 * CloudWise — Single Source of Truth Configuration
 * ABES Engineering College · Cloud Hackathon 2026 · Problem 2
 *
 * Every system parameter and ABES Cloud rate card value from Page 1 lives here
 * so evaluators can inspect or change any value live during the viva.
 */

export const SYSTEM_PARAMETERS = {
  /** Target CPU/throughput utilisation per instance (70% = 0.70) */
  targetUtilisation: 0.7,
  /** Minimum number of running instances at every hour */
  minInstances: 1,
  /** Hours before a newly launched instance begins serving traffic */
  scaleUpDelayHours: 1,
  /** Days in a simulated billing month */
  daysPerMonth: 30,
  /** Total hours in a simulated 30-day billing month (30 × 24) */
  hoursPerMonth: 720,
  /** Months over which on-premise hardware capital cost is amortized */
  onPremAmortizationMonths: 36,
  /** Maximum months plotted on the break-even chart */
  breakEvenHorizonMonths: 72,
} as const;

export type IaasVmKey = "small" | "medium" | "large";

export interface IaasVmSpec {
  key: IaasVmKey;
  label: string;
  vcpu: number;
  ramGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

/**
 * ABES Cloud Fictional Rate Card (all prices in INR ₹)
 * Zero real cloud APIs are called; all pricing is simulated.
 */
export const ABES_RATE_CARD = {
  currency: "INR",
  currencySymbol: "₹",
  iaasVms: {
    small: {
      key: "small",
      label: "IaaS VM Small (2 vCPU, 4 GB)",
      vcpu: 2,
      ramGb: 4,
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      key: "medium",
      label: "IaaS VM Medium (4 vCPU, 8 GB)",
      vcpu: 4,
      ramGb: 8,
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      key: "large",
      label: "IaaS VM Large (8 vCPU, 16 GB)",
      vcpu: 8,
      ramGb: 16,
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  } satisfies Record<IaasVmKey, IaasVmSpec>,

  reservedIaas: {
    /** 40% discount off on-demand hourly rate */
    discountRate: 0.4,
    /** Charged for all 720 hours of the month regardless of traffic */
    billedHoursPerMonth: SYSTEM_PARAMETERS.hoursPerMonth,
  },

  paas: {
    label: "PaaS App Instance",
    hourlyRateInr: 6,
    capacityRps: 150,
  },

  saas: {
    label: "SaaS Subscription",
    monthlyPerUserInr: 150,
    capacityRps: Infinity,
  },

  onPremise: {
    label: "On-Premise Server (= VM Large)",
    oneTimeCostInr: 240000,
    amortizationMonths: SYSTEM_PARAMETERS.onPremAmortizationMonths,
    monthlyPowerAndUpkeepInr: 3000,
    capacityRps: 400,
  },

  storage: {
    label: "Block / Object Storage",
    perGbMonthInr: 2,
  },

  dataTransferOut: {
    label: "Data Transfer Out (Egress)",
    perGbInr: 5,
  },
} as const;

export const APP_META = {
  name: "CloudWise",
  tagline: "ABES Cloud Service-Model & Cost Advisor",
  problemNumber: 2,
  defaultRollNo: "2300320100000",
  defaultCommit: "local",
} as const;
