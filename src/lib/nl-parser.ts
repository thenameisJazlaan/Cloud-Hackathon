import type { WorkloadInput } from "./types";
import { workloadSchema } from "./validation";

export interface ParseWorkloadResult {
  workload: WorkloadInput;
  provider: "huggingface" | "heuristic";
  notes: string;
}

/**
 * Deterministic natural-language parser fallback.
 * Guarantees the plain-English form filler works zero-cost even when HF_API_TOKEN is unset.
 */
function parseWithHeuristics(prompt: string): ParseWorkloadResult {
  const lower = prompt.toLowerCase();

  // Users
  let users = 250;
  const userMatch = lower.match(/(\d[\d,]*)\s*(?:users?|students?|employees?|seats?|customers?|people|staff)/);
  if (userMatch) {
    users = Math.max(1, Math.min(1_000_000, parseInt(userMatch[1].replace(/,/g, ""), 10)));
  }

  // Storage GB (supports TB)
  let storageGb = 200;
  const storageTb = lower.match(/(\d+(?:\.\d+)?)\s*tb\s*(?:of\s*)?(?:storage|disk|data|database|db)?/);
  const storageGbMatch = lower.match(/(\d+(?:\.\d+)?)\s*gb\s*(?:of\s*)?(?:storage|disk|database|db|files|videos?)/);
  if (storageTb) {
    storageGb = Math.round(parseFloat(storageTb[1]) * 1000);
  } else if (storageGbMatch) {
    storageGb = Math.round(parseFloat(storageGbMatch[1]));
  }

  // Data transfer out GB
  let dataOutGb = 150;
  const egressMatch = lower.match(
    /(\d+(?:\.\d+)?)\s*(gb|tb)\s*(?:of\s*)?(?:egress|transfer|bandwidth|data[- ]?out|outbound|traffic)/
  );
  if (egressMatch) {
    const val = parseFloat(egressMatch[1]);
    dataOutGb = Math.round(egressMatch[2] === "tb" ? val * 1000 : val);
  }

  // Peak RPS
  let peakRps = 180;
  const rpsMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:req(?:uests?)?(?:\s*\/\s*|\s*per\s*)s(?:ec(?:ond)?)?|rps)/);
  if (rpsMatch) {
    peakRps = Math.max(1, Math.min(50_000, Math.round(parseFloat(rpsMatch[1]))));
  } else if (lower.includes("exam") || lower.includes("flash sale")) {
    peakRps = 450;
  } else if (lower.includes("food") || lower.includes("delivery") || lower.includes("zomato") || lower.includes("swiggy")) {
    peakRps = 420;
  } else if (lower.includes("small") || lower.includes("crm") || lower.includes("internal tool") || users <= 40) {
    peakRps = 30;
  }

  // Flags
  const osControlNeeded =
    /\b(os[- ]level|root access|kernel|custom linux|vm control|ssh|docker host|gpu driver|low[- ]level|full control)\b/.test(
      lower
    ) && !/\b(no os|without os|don'?t need os|managed)\b/.test(lower);

  const dataOnCampus =
    /\b(on[- ]campus|on[- ]prem|stay local|local server|sensitive student|compliance|private data|inside college|abes server|campus only)\b/.test(
      lower
    ) && !/\b(not on campus|no on[- ]campus|public cloud ok)\b/.test(lower);

  const sharedWithInstitutions =
    /\b(other colleges?|universit(?:y|ies)|consortium|shared institution|aktu|community cloud|partner colleges?)\b/.test(
      lower
    );

  // Build a realistic 24-hour curve matching the described pattern
  let shape: number[];
  if (lower.includes("food") || lower.includes("delivery") || lower.includes("lunch") || lower.includes("dinner")) {
    shape = [
      0.06, 0.04, 0.03, 0.02, 0.02, 0.03,
      0.06, 0.1, 0.15, 0.2, 0.28, 0.45,
      0.85, 0.92, 0.48, 0.26, 0.2, 0.3,
      0.62, 0.95, 1.0, 0.78, 0.38, 0.15,
    ];
  } else if (lower.includes("exam") || lower.includes("burst") || lower.includes("spike") || lower.includes("flash")) {
    shape = [
      0.03, 0.02, 0.02, 0.02, 0.03, 0.04,
      0.06, 0.1, 0.15, 0.25, 1.0, 0.88,
      0.24, 0.15, 0.28, 0.92, 0.78, 0.2,
      0.12, 0.1, 0.08, 0.06, 0.05, 0.04,
    ];
  } else if (lower.includes("steady") || lower.includes("24/7") || lower.includes("24x7") || lower.includes("flat") || lower.includes("constant")) {
    shape = [
      0.72, 0.7, 0.68, 0.7, 0.72, 0.76,
      0.82, 0.88, 0.92, 0.96, 1.0, 0.98,
      0.95, 0.97, 0.95, 0.92, 0.88, 0.85,
      0.82, 0.8, 0.78, 0.76, 0.74, 0.72,
    ];
  } else {
    // Standard daytime college / SaaS traffic shape
    shape = [
      0.05, 0.04, 0.03, 0.03, 0.04, 0.06,
      0.12, 0.25, 0.55, 0.82, 0.95, 0.9,
      0.68, 0.92, 1.0, 0.86, 0.7, 0.4,
      0.28, 0.2, 0.16, 0.12, 0.08, 0.06,
    ];
  }

  const trafficCurve = shape.map((f) => Math.max(1, Math.round(f * peakRps)));

  const nameSnippet = prompt
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 42)
    .replace(/[.!?]+$/, "");

  return {
    workload: {
      name: nameSnippet || "AI Parsed Workload",
      users,
      trafficCurve,
      storageGb,
      dataOutGb,
      osControlNeeded,
      dataOnCampus,
      sharedWithInstitutions,
      preferredVmSize: "auto",
    },
    provider: "heuristic",
    notes:
      "Parsed using built-in smart rule extractor (no API key needed). Add HF_API_TOKEN in environment variables to enable Hugging Face LLM parsing.",
  };
}

export async function parseWorkloadFromEnglish(
  prompt: string
): Promise<ParseWorkloadResult> {
  const token = process.env.HF_API_TOKEN;
  const model = process.env.HF_MODEL_ID || "mistralai/Mistral-7B-Instruct-v0.3";

  if (!token) {
    return parseWithHeuristics(prompt);
  }

  try {
    const systemInstruction = `Extract a cloud workload JSON object strictly matching:
{"name": string, "users": integer, "trafficCurve": array of 24 non-negative integers (hourly req/s for 00:00..23:00), "storageGb": number, "dataOutGb": number, "osControlNeeded": boolean, "dataOnCampus": boolean, "sharedWithInstitutions": boolean}
Respond with ONLY valid JSON, no markdown or explanation.

Description: ${prompt}`;

    const res = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: systemInstruction,
        parameters: {
          max_new_tokens: 400,
          temperature: 0.1,
          return_full_text: false,
        },
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!res.ok) {
      return parseWithHeuristics(prompt);
    }

    const payload = (await res.json()) as Array<{ generated_text?: string }>;
    const text = payload?.[0]?.generated_text ?? "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return parseWithHeuristics(prompt);
    }

    const parsedJson = JSON.parse(jsonMatch[0]);
    const validated = workloadSchema.safeParse(parsedJson);
    if (!validated.success) {
      return parseWithHeuristics(prompt);
    }

    return {
      workload: validated.data,
      provider: "huggingface",
      notes: `Parsed via free Hugging Face Inference API (${model}).`,
    };
  } catch {
    return parseWithHeuristics(prompt);
  }
}
