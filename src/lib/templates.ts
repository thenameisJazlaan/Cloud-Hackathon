import type { WorkloadInput } from "./types";

export interface WorkloadTemplate {
  id: string;
  name: string;
  badge: string;
  description: string;
  workload: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "food-delivery",
    name: "Food Delivery App",
    badge: "Spiky · SLA demo",
    description: "Campus & Ghaziabad food delivery startup with sharp lunch (12–14h) and dinner (19–22h) traffic spikes.",
    workload: {
      name: "Food Delivery Startup",
      users: 1200,
      trafficCurve: [
        25, 18, 12, 10, 10, 15,
        28, 45, 70, 85, 110, 180,
        360, 410, 220, 120, 95, 140,
        290, 480, 520, 390, 190, 75,
      ],
      storageGb: 250,
      dataOutGb: 600,
      osControlNeeded: false,
      dataOnCampus: false,
      sharedWithInstitutions: false,
      preferredVmSize: "auto",
    },
  },
  {
    id: "college-erp",
    name: "College ERP",
    badge: "On-Campus · Hybrid/Private",
    description: "ABES student attendance, fees, and internal exam portal where sensitive student records must stay on campus.",
    workload: {
      name: "ABES College ERP",
      users: 800,
      trafficCurve: [
        8, 6, 5, 5, 6, 10,
        22, 65, 140, 210, 240, 220,
        160, 230, 250, 215, 175, 95,
        60, 45, 35, 25, 18, 12,
      ],
      storageGb: 600,
      dataOutGb: 180,
      osControlNeeded: true,
      dataOnCampus: true,
      sharedWithInstitutions: false,
      preferredVmSize: "auto",
    },
  },
  {
    id: "edtech-exam",
    name: "EdTech Live Exam",
    badge: "Extreme Burst",
    description: "Quiz & coding assessment platform with sudden traffic surge at 10 AM and 3 PM exams.",
    workload: {
      name: "EdTech Live Exam Portal",
      users: 2500,
      trafficCurve: [
        10, 8, 8, 8, 10, 15,
        25, 40, 60, 110, 540, 480,
        120, 70, 130, 490, 420, 95,
        55, 45, 40, 30, 20, 14,
      ],
      storageGb: 150,
      dataOutGb: 350,
      osControlNeeded: false,
      dataOnCampus: false,
      sharedWithInstitutions: false,
      preferredVmSize: "auto",
    },
  },
  {
    id: "team-crm",
    name: "Startup Internal CRM",
    badge: "SaaS Fit",
    description: "Small 20-person ABES incubation startup needing a ready-to-use customer tracker with zero ops overhead.",
    workload: {
      name: "Incubation CRM Tool",
      users: 20,
      trafficCurve: [
        2, 1, 1, 1, 1, 2,
        4, 8, 15, 22, 26, 24,
        18, 25, 28, 26, 20, 12,
        8, 5, 4, 3, 2, 2,
      ],
      storageGb: 40,
      dataOutGb: 30,
      osControlNeeded: false,
      dataOnCampus: false,
      sharedWithInstitutions: false,
      preferredVmSize: "auto",
    },
  },
  {
    id: "steady-api",
    name: "Steady Logistics API",
    badge: "Reserved / Mixed Fit",
    description: "24/7 fleet telemetry API with consistent baseline traffic and predictable daytime peaks.",
    workload: {
      name: "Steady Logistics API",
      users: 500,
      trafficCurve: [
        180, 175, 170, 172, 178, 190,
        210, 235, 260, 290, 310, 320,
        305, 315, 310, 295, 275, 250,
        235, 225, 215, 205, 195, 185,
      ],
      storageGb: 400,
      dataOutGb: 450,
      osControlNeeded: true,
      dataOnCampus: false,
      sharedWithInstitutions: false,
      preferredVmSize: "auto",
    },
  },
  {
    id: "research-portal",
    name: "Shared Campus Portal",
    badge: "Community Fit",
    description: "Multi-college academic research & library portal sharing data and compliance across AKTU institutions.",
    workload: {
      name: "AKTU Research Portal",
      users: 600,
      trafficCurve: [
        12, 10, 8, 8, 10, 15,
        28, 55, 95, 130, 155, 140,
        115, 145, 160, 150, 110, 80,
        60, 50, 40, 30, 20, 15,
      ],
      storageGb: 800,
      dataOutGb: 250,
      osControlNeeded: false,
      dataOnCampus: true,
      sharedWithInstitutions: true,
      preferredVmSize: "auto",
    },
  },
];

export const DEFAULT_TEMPLATE = WORKLOAD_TEMPLATES[0];
