import { NextResponse } from "next/server";
import { parseWorkloadFromEnglish } from "@/lib/nl-parser";
import { parseWorkloadPromptSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Optional AI Bonus: Plain-English workload parser.
 * Uses free Hugging Face Inference API when HF_API_TOKEN is set;
 * falls back to built-in deterministic NLP heuristics with zero cost.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body", message: "Please provide a JSON object with a 'prompt' field." },
      { status: 400 }
    );
  }

  const parsed = parseWorkloadPromptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        message: parsed.error.issues[0]?.message || "Invalid workload description.",
      },
      { status: 400 }
    );
  }

  const result = await parseWorkloadFromEnglish(parsed.data.prompt);
  return NextResponse.json(result, { status: 200 });
}
