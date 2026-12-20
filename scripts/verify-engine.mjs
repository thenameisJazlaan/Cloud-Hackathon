import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";

const root = process.cwd();
const moduleCache = new Map();
const nodeRequire = createRequire(import.meta.url);

function loadTsModule(relPath) {
  const fullPath = path.resolve(root, relPath);
  const resolved = fs.existsSync(fullPath)
    ? fullPath
    : fs.existsSync(`${fullPath}.ts`)
      ? `${fullPath}.ts`
      : fullPath;

  if (moduleCache.has(resolved)) {
    return moduleCache.get(resolved).exports;
  }

  const source = fs.readFileSync(resolved, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: resolved,
  });

  const mod = { exports: {} };
  moduleCache.set(resolved, mod);

  const localRequire = (spec) => {
    if (spec.startsWith("@/")) {
      return loadTsModule(path.join("src", spec.slice(2)));
    }
    if (spec.startsWith(".")) {
      return loadTsModule(path.relative(root, path.resolve(path.dirname(resolved), spec)));
    }
    return nodeRequire(spec);
  };

  const fn = vm.runInThisContext(
    `(function(exports, require, module, __filename, __dirname) { ${outputText}\n})`,
    { filename: resolved }
  );
  fn(mod.exports, localRequire, mod, resolved, path.dirname(resolved));
  return mod.exports;
}

const { calculateInstancesNeeded, estimateWorkload, simulateElasticity } =
  loadTsModule("src/lib/engine.ts");
const { WORKLOAD_TEMPLATES } = loadTsModule("src/lib/templates.ts");

// 1. Exact Page 1 formula checks: ceil(rps / (capacity * 0.7)), min 1
assert.equal(calculateInstancesNeeded(0, 100), 1, "Zero traffic must keep min 1 instance");
assert.equal(calculateInstancesNeeded(70, 100), 1, "70 req/s on 100 req/s VM @ 70% = 1");
assert.equal(calculateInstancesNeeded(71, 100), 2, "71 req/s on 100 req/s VM @ 70% = 2");
assert.equal(calculateInstancesNeeded(280, 400), 1, "280 req/s on Large (400) @ 70% = 1");
assert.equal(calculateInstancesNeeded(281, 400), 2, "281 req/s on Large (400) @ 70% = 2");
assert.equal(calculateInstancesNeeded(105, 150), 1, "105 req/s on PaaS (150) @ 70% = 1");
assert.equal(calculateInstancesNeeded(106, 150), 2, "106 req/s on PaaS (150) @ 70% = 2");

// 2. Scale-up delay (1 hour) must cause SLA breach on sudden spike
const spikeCurve = [
  10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 280, 280,
  10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10,
];
const sim = simulateElasticity(spikeCurve, "Test", "Small", 100, 4);
assert.equal(sim.peakInstances, 4, "280 / (100 * 0.7) = 4 instances");
assert.deepEqual(sim.slaBreachHours, [10], "Hour 10 spike must breach SLA due to 1-hr delay");
assert.equal(sim.hourly[10].activeInstances, 1, "Only 1 instance active during boot hour 10");
assert.equal(sim.hourly[11].activeInstances, 4, "All 4 instances ready by hour 11");
assert.equal(sim.hourly[12].activeInstances, 1, "Immediate scale-down at hour 12");

// 3. Verify Reserved IaaS math: 40% off * 720 hrs
const flatCurve = new Array(24).fill(70); // 1 Small VM every hour
const flatRes = estimateWorkload({
  name: "Flat Test",
  users: 100,
  trafficCurve: flatCurve,
  storageGb: 100,
  dataOutGb: 50,
  osControlNeeded: true,
  dataOnCampus: false,
  preferredVmSize: "small",
});
const onDemand = flatRes.monthlyCosts.find((c) => c.id === "iaas_on_demand");
const reserved = flatRes.monthlyCosts.find((c) => c.id === "iaas_reserved");
const saas = flatRes.monthlyCosts.find((c) => c.id === "saas");
const onPrem = flatRes.monthlyCosts.find((c) => c.id === "on_premise");

assert.equal(onDemand.computeInr, 4 * 24 * 30, "On-demand Small 1 inst = Rs 2880");
assert.equal(reserved.computeInr, 4 * 0.6 * 720, "Reserved Small 1 inst = Rs 1728");
assert.equal(onDemand.storageInr, 200, "Storage 100 GB * Rs 2 = Rs 200");
assert.equal(onDemand.transferInr, 250, "Transfer 50 GB * Rs 5 = Rs 250");
assert.equal(saas.computeInr, 100 * 150, "SaaS 100 users * Rs 150 = Rs 15000");
assert.equal(
  Math.round(onPrem.computeInr * 100) / 100,
  Math.round((240000 / 36 + 3000) * 100) / 100,
  "On-prem 1 server = 240000/36 + 3000"
);
assert.equal(flatRes.recommendation.serviceModel, "IaaS");
assert.equal(flatRes.recommendation.deploymentModel, "Public");

// 4. Verify all built-in templates produce valid results & mixed plan <= best single IaaS
for (const tpl of WORKLOAD_TEMPLATES) {
  const res = estimateWorkload(tpl.workload);
  const bestSingleIaasCompute = Math.min(
    ...res.iaasSizeComparison.flatMap((s) => [s.onDemandComputeInr, s.reservedComputeInr])
  );
  assert.ok(
    res.mixedPlan.totalComputeInr <= bestSingleIaasCompute + 0.01,
    `${tpl.name}: mixed plan (${res.mixedPlan.totalComputeInr}) must be <= best single IaaS (${bestSingleIaasCompute})`
  );
  assert.equal(res.monthlyCosts.length, 5);
  assert.equal(res.elasticity.hourly.length, 24);
  console.log(
    `[OK] ${tpl.name}: ${res.recommendation.serviceModel} / ${res.recommendation.deploymentModel} | Cheapest: ${res.cheapestOptionLabel} | Breaches: ${res.elasticity.slaBreachHours.length} | Break-even: ${res.breakEven.breakEvenMonth ?? "N/A"}`
  );
}

console.log("\nALL CloudWise engine assertions PASSED!");
