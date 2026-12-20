import { NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/engine";
import { workloadSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * POST /api/estimate
 * Accepts workload JSON and returns the full CloudWise cost breakdown,
 * recommendation, 24-hour elasticity simulation, optimal mixed plan,
 * and break-even analysis as JSON.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON body",
        message: "Please send a valid JSON object matching the workload schema.",
      },
      { status: 400 }
    );
  }

  const parsed = workloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        message: "One or more workload fields are invalid.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const estimate = estimateWorkload(parsed.data);
  return NextResponse.json(estimate, { status: 200 });
}
