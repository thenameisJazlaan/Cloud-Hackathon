import { NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  deleteScenarioById,
  getScenarioById,
} from "@/lib/db";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[a-zA-Z0-9_-]{3,40}$/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!ID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Invalid ID", message: "Scenario ID format is invalid." },
      { status: 400 }
    );
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Not found", message: `No scenario found with ID '${id}'.` },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: "Database not configured", message: err.message },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios/[id] error:", err);
    return NextResponse.json(
      { error: "Database error", message: "Failed to retrieve scenario." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!ID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Invalid ID", message: "Scenario ID format is invalid." },
      { status: 400 }
    );
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Not found", message: `No scenario found with ID '${id}'.` },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: "Database not configured", message: err.message },
        { status: 503 }
      );
    }
    console.error("DELETE /api/scenarios/[id] error:", err);
    return NextResponse.json(
      { error: "Database error", message: "Failed to delete scenario." },
      { status: 500 }
    );
  }
}
