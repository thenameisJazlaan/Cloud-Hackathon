# CloudWise — ABES Cloud Service-Model & Cost Advisor

## 1. Project Overview

- **Project Name:** CloudWise
- **Name & Roll Number:** `[YOUR FULL NAME]` · `[YOUR ROLL NUMBER]`
- **Problem Chosen:** Problem 2 — CloudWise, a service-model and cost advisor
- **Summary:** Recommends cloud service/deployment models, compares ABES Cloud costs, and simulates 24-hour auto-scaling.

## 2. System Parameters

All Page 1 system parameters and the entire fictional ABES Cloud rate card live in one file so they can be inspected or changed live in seconds:

- **Config file:** `src/config/cloudwise.config.ts`

| Parameter | Value | Config Key |
| --- | --- | --- |
| Target utilisation | `70%` per instance (`0.7`) | `SYSTEM_PARAMETERS.targetUtilisation` |
| Minimum instances | `1`, at every hour | `SYSTEM_PARAMETERS.minInstances` |
| Scale-up delay | `1 hour` (serves only from next hour) | `SYSTEM_PARAMETERS.scaleUpDelayHours` |
| Billing month | `30 days` (`720 hours`) | `SYSTEM_PARAMETERS.daysPerMonth` / `hoursPerMonth` |
| On-premise amortization | `36 months` | `SYSTEM_PARAMETERS.onPremAmortizationMonths` |

Formula implemented in `src/lib/engine.ts` (`calculateInstancesNeeded`):

```text
instances needed = max(minInstances, ceil(req/s ÷ (instanceCapacity × targetUtilisation)))
```

## 3. Technical Architecture

![CloudWise Architecture Diagram](./public/architecture.svg)

| Layer | Where It Runs | Service Model | Why |
| --- | --- | --- | --- |
| **Frontend (UI)** | Vercel Hobby (Next.js App Router + Edge CDN) | **PaaS** | Zero-config HTTPS, global CDN, fast SSR/static delivery, instant Git deploys. |
| **Backend (API)** | Vercel Serverless Functions (`/api/*`, `/health`) | **PaaS / FaaS** | Stateless auto-scaling functions that scale to zero when idle and handle bursts effortlessly. |
| **Database** | Neon Serverless Postgres (or Supabase Postgres Free) | **DBaaS (PaaS)** | Managed relational JSONB storage so saved scenarios persist across restarts and redeploys. |
| **Object Storage** | Not required (PDF reports generated client-side via `jsPDF`) | — | Keeps deployment zero-cost and avoids storing user files on server disk. |
| **Optional AI Parser** | Hugging Face Inference API (free) + heuristic fallback | **SaaS API** | Auto-fills workload form from plain English with zero card requirement. |
| **Source Control / CI/CD** | GitHub Public Repository → Vercel Git Integration | **SaaS** | Automated build/deploy and verifiable commit SHA injected into `GET /health`. |

**Stateless guarantee:** Zero user data or scenarios are stored in server memory or local filesystem. Every scenario is persisted in Postgres and recomputed dynamically from `src/config/cloudwise.config.ts`.

## 4. Proof of Zero Cost

Every platform used runs exclusively on a free, no-card tier:

- **Vercel Hobby** (frontend hosting & serverless API routes): free personal tier, never auto-billed.
- **Neon Postgres Free** (or **Supabase Free**): 1 GB / 500 MB free Postgres storage for saved scenarios.
- **GitHub Free** (public repository & version control): free forever.
- **Hugging Face Inference API** (optional plain-English parser): free tier; heuristic fallback works with zero keys.

> **Zero-cost confirmation:** No credit card or debit card was entered, and no paid or pay-as-you-go plan (not even a trial) was started on any platform.

## 5. Scaling to 800 Users

If all **800 students** open CloudWise simultaneously:

1. **What happens first:** Static pages, React bundles, and `GET /health` are served cleanly by Vercel's global Edge CDN and concurrent serverless invocations. The calculation engine (`POST /api/estimate`) is pure CPU math (<1 ms per call) with zero shared state.
2. **What fails first:** Database connection saturation on Postgres if hundreds of students simultaneously hit `POST /api/scenarios` or `GET /api/scenarios` (`max: 5` pool connections per warm serverless isolate), plus cold-start wake latency on Neon Free after 5 minutes of idle time.
3. **How elasticity handles it:**
   - **Frontend/API:** Vercel serverless functions scale horizontally per request with zero manual provisioning.
   - **Database:** Switch `DATABASE_URL` to the **Neon/Supabase pooled connection string (PgBouncer)** so thousands of short-lived serverless connections multiplex over a small backend pool.
   - **Caching:** Add short TTL/stale-while-revalidate caching for read-heavy `/api/scenarios` list calls and rate-limiting on `POST /api/scenarios`.

## 6. Setup and API

### Run Locally

```bash
git clone <YOUR_GITHUB_REPO_URL>
cd cloudwise
npm install
cp .env.example .env.local
# Fill DATABASE_URL (free Neon/Supabase Postgres URL) and ROLL_NO in .env.local
npm run dev
```

Verify calculation engine math against Page 1 parameters:

```bash
npm run test:engine
```

Build for production:

```bash
npm run build
npm run start
```

### Environment Variables (from `.env.example`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes (for saving scenarios) | Neon or Supabase Postgres connection string |
| `ROLL_NO` | Yes | Returned by `GET /health` |
| `APP_COMMIT` | Optional | Fallback commit SHA when `VERCEL_GIT_COMMIT_SHA` is absent |
| `HF_API_TOKEN` | Optional | Free Hugging Face token for LLM-backed plain-English parsing |
| `HF_MODEL_ID` | Optional | Defaults to `mistralai/Mistral-7B-Instruct-v0.3` |
| `NEXT_PUBLIC_APP_URL` | Optional | Base URL for shareable scenario links |

### API Endpoints

#### `GET /health` (Mandatory)
Returns live deployment identity and repository commit hash:

```json
{ "roll_no": "2300320100000", "problem": 2, "commit": "a1b2c3d" }
```

#### `POST /api/estimate`
Computes the full cost breakdown, recommendation, 24-hour elasticity simulation, optimal mixed plan, and break-even curve.

**Request body:**
```json
{
  "name": "Food Delivery Startup",
  "users": 1200,
  "trafficCurve": [25, 18, 12, 10, 10, 15, 28, 45, 70, 85, 110, 180, 360, 410, 220, 120, 95, 140, 290, 480, 520, 390, 190, 75],
  "storageGb": 250,
  "dataOutGb": 600,
  "osControlNeeded": false,
  "dataOnCampus": false,
  "sharedWithInstitutions": false,
  "preferredVmSize": "auto"
}
```

**Response (`200 OK`):** JSON containing `parameters`, `trafficSummary`, `selectedIaasVm`, `iaasSizeComparison`, `monthlyCosts` (all 5 options with separate `computeInr`, `storageInr`, `transferInr`, `totalInr`), `recommendation`, `elasticity` (with `overProvisioningWastePct`, `monthlySavingsInr`, `slaBreachHours`, `slaBreaches`, and 24-hour `hourly[]`), `paasElasticity`, `mixedPlan`, and `breakEven`.

#### `GET /api/scenarios`
Lists saved scenarios from Postgres (most recent first).

#### `POST /api/scenarios`
Validates and saves a scenario to Postgres; returns `{ id, url: "/scenario/{id}", scenario }`.

#### `GET /api/scenarios/{id}`
Retrieves a single saved scenario by ID (recomputes live from current `cloudwise.config.ts`).

#### `DELETE /api/scenarios/{id}`
Deletes a saved scenario by ID.

#### `POST /api/parse-workload` *(Optional AI Bonus)*
Accepts `{ "prompt": "plain English workload description" }` and returns structured `workload` JSON via Hugging Face Inference API (or deterministic built-in extractor if `HF_API_TOKEN` is unset).

## 7. Important Links

- **Live Demo (Frontend):** `[PASTE YOUR VERCEL URL]`
- **Health Endpoint:** `[PASTE YOUR VERCEL URL]/health`
- **Public GitHub Repository:** `[PASTE YOUR GITHUB REPO URL]`
- **Demo Video (2–3 min):** `[PASTE YOUR UNLISTED YOUTUBE / DRIVE LINK]`

## 8. Declaration

This project is my own individual work completed within the 48-hour hackathon window, and I can explain every file and make live changes during the viva.

- **AI tools used & what for:** Used an AI coding assistant (`Antigravity`) to accelerate scaffolding, TypeScript UI components, and documentation; reviewed, verified, and tested all formulas against the Page 1 ABES Cloud specification.
