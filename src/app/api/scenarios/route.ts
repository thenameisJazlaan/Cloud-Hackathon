import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  createScenario,
  DatabaseNotConfiguredError,
  listScenarios,
} from "@/lib/db";
import { saveScenarioSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: "Database not configured", message: err.message },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios error:", err);
    return NextResponse.json(
      {
        error: "Database error",
        message: "Failed to load saved scenarios from the cloud database.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body", message: "Expected a valid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = saveScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        message: "Please fix the highlighted scenario fields.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { name, ...workload } = parsed.data;
  const id = crypto.randomBytes(5).toString("hex");

  try {
    const scenario = await createScenario(id, name, { ...workload, name });
    return NextResponse.json(
      {
        id: scenario.id,
        url: `/scenario/${scenario.id}`,
        scenario,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: "Database not configured", message: err.message },
        { status: 503 }
      );
    }
    console.error("POST /api/scenarios error:", err);
    return NextResponse.json(
      {
        error: "Database error",
        message: "Could not save scenario to the cloud database.",
      },
      { status: 500 }
    );
  }
}
