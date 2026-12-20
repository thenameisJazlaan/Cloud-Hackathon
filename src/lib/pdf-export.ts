"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { EstimateResult } from "./types";

const inrPlain = (n: number): string =>
  `Rs. ${Math.round(n).toLocaleString("en-IN")}`;

/**
 * Exports a crisp multi-section CloudWise Advisory PDF Report (Bonus feature).
 */
export function exportScenarioPdf(estimate: EstimateResult, title?: string): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const reportTitle = title || estimate.workload.name || "CloudWise Scenario";
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("CloudWise Advisory Report", 14, 12);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(
    `ABES Cloud (Simulated)  |  Scenario: ${reportTitle}  |  Generated: ${new Date(
      estimate.generatedAt
    ).toLocaleString("en-IN")}`,
    14,
    20
  );

  // Recommendation summary box
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("1. Recommended Architecture", 14, 38);

  doc.setFillColor(239, 246, 255);
  doc.roundedRect(14, 42, pageWidth - 28, 28, 2, 2, "F");
  doc.setFontSize(12);
  doc.setTextColor(30, 64, 175);
  doc.text(
    `${estimate.recommendation.serviceModel}  +  ${estimate.recommendation.deploymentModel} Cloud   (Rules: ${estimate.recommendation.serviceRuleId}, ${estimate.recommendation.deploymentRuleId})`,
    18,
    50
  );
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.setFont("helvetica", "normal");
  const wrappedReason = doc.splitTextToSize(
    `${estimate.recommendation.serviceReason} ${estimate.recommendation.deploymentReason}`,
    pageWidth - 36
  );
  doc.text(wrappedReason.slice(0, 3), 18, 56);

  // Workload & system parameters
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("2. Workload Inputs & System Parameters", 14, 80);

  autoTable(doc, {
    startY: 84,
    theme: "grid",
    headStyles: { fillColor: [30, 41, 59], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
    head: [["Workload Input", "Value", "System Parameter", "Value"]],
    body: [
      [
        "Users",
        String(estimate.workload.users),
        "Target Utilisation",
        `${Math.round(estimate.parameters.targetUtilisation * 100)}% per instance`,
      ],
      [
        "Peak / Avg Traffic",
        `${estimate.trafficSummary.maxRps} / ${estimate.trafficSummary.avgRps} req/s`,
        "Minimum Instances",
        `${estimate.parameters.minInstances} per hour`,
      ],
      [
        "Storage / Data Out",
        `${estimate.workload.storageGb} GB / ${estimate.workload.dataOutGb} GB`,
        "Scale-up Delay",
        `${estimate.parameters.scaleUpDelayHours} hour`,
      ],
      [
        "OS Control / On-Campus",
        `${estimate.workload.osControlNeeded ? "Yes" : "No"} / ${estimate.workload.dataOnCampus ? "Yes" : "No"}`,
        "Billing Month",
        `${estimate.parameters.daysPerMonth} days (${estimate.parameters.hoursPerMonth} hrs)`,
      ],
    ],
  });

  // Monthly cost comparison table
  const afterInputsY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("3. Monthly Cost Comparison (30 Days)", 14, afterInputsY);

  autoTable(doc, {
    startY: afterInputsY + 4,
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
    head: [["Option", "Units", "Compute", "Storage", "Transfer", "Total / mo"]],
    body: estimate.monthlyCosts.map((c) => [
      c.label + (c.id === estimate.cheapestOptionId ? " ★" : ""),
      c.unitsLabel,
      inrPlain(c.computeInr),
      inrPlain(c.storageInr),
      inrPlain(c.transferInr),
      inrPlain(c.totalInr),
    ]),
  });

  // Elasticity & Bonus Highlights
  const afterCostY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("4. Elasticity Simulation & Bonus Optimizations", 14, afterCostY);

  autoTable(doc, {
    startY: afterCostY + 4,
    theme: "grid",
    headStyles: { fillColor: [30, 64, 175], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
    head: [["Metric", "Value", "Details"]],
    body: [
      [
        "Over-Provisioning Waste",
        `${estimate.elasticity.overProvisioningWastePct}%`,
        `Fixed peak: ${estimate.elasticity.fixedInstanceHoursPerDay} inst-hr/day vs Elastic: ${estimate.elasticity.elasticInstanceHoursPerDay} inst-hr/day`,
      ],
      [
        "Money Saved by Scaling",
        `${inrPlain(estimate.elasticity.monthlySavingsInr)}/mo`,
        `Comparing elastic vs fixed peak provisioning on ${estimate.elasticity.vmOrTier}`,
      ],
      [
        "SLA Breach Hours",
        `${estimate.elasticity.slaBreachHours.length} hour(s)`,
        estimate.elasticity.slaBreaches.length > 0
          ? estimate.elasticity.slaBreaches.map((b) => b.label).join(", ")
          : "No breaches detected under 1-hour scale-up delay",
      ],
      [
        "Optimal Mixed Plan",
        `${inrPlain(estimate.mixedPlan.totalMonthlyInr)}/mo`,
        `${estimate.mixedPlan.reservedInstances} reserved + up to ${estimate.mixedPlan.maxOnDemandInstances} on-demand (${estimate.mixedPlan.vmLabel})`,
      ],
      [
        "On-Premise Break-Even",
        estimate.breakEven.breakEvenMonth
          ? `Month ${estimate.breakEven.breakEvenMonth}`
          : "Beyond 72 months",
        `Compared against ${estimate.breakEven.comparisonCloudLabel} (${inrPlain(estimate.breakEven.comparisonCloudMonthlyInr)}/mo)`,
      ],
    ],
  });

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "CloudWise · Fundamental Cloud Computing (25VA302) · All costs are simulated from the fictional ABES Cloud rate card.",
      14,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  const slug = reportTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`cloudwise-${slug || "report"}.pdf`);
}
