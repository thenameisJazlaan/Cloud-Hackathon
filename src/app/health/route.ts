import { NextResponse } from "next/server";
import { APP_META } from "@/config/cloudwise.config";

export const dynamic = "force-dynamic";

/**
 * Mandatory GET /health endpoint (Page 2 deployment rules).
 * Evaluators use this to verify the app is live and matches the submitted repo commit.
 */
export async function GET() {
  const rollNo = process.env.ROLL_NO || APP_META.defaultRollNo;
  const commitRaw =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.APP_COMMIT ||
    APP_META.defaultCommit;
  const commit = commitRaw.slice(0, 7);

  return NextResponse.json(
    {
      roll_no: rollNo,
      problem: APP_META.problemNumber,
      commit,
    },
    { status: 200 }
  );
}
