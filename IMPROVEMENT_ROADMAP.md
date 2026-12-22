# TriageAI Improvement Roadmap

This document organizes the identified security, correctness, performance, ML, and engineering improvements for **TriageAI** into five prioritized phases.

---

## Phase 1: Critical Security & Clinical Correctness
> **Goal:** Eliminate public API abuse vectors and fix clinical logic bugs that affect diagnosis output.

- [x] **Secure FastAPI endpoints & prevent LLM abuse**
  - **Files:** `backend/app/api/routes.py`, `frontend/app/(dashboard)/diagnosis/new/_components/diagnosis-result.tsx`, `vercel.json`
  - **Issues:** `/api/v1/diagnose` and `/api/v1/disease/{name}/explain` have no authentication or rate limiting. Because `/api/v1/:path*` is publicly accessible, anyone can spam arbitrary disease names to trigger unlimited Groq LLM calls and pollute the `diseases` table.
  - **Fix:**
    - Validate `name` against `prediction_service.known_diseases` (return `404` for unknown diseases).
    - Proxy disease explanations through an authenticated Next.js route (matching `/api/diagnose`).
    - Require a shared internal secret header (or Better Auth session verification) on FastAPI routes and add rate limiting.

- [x] **Fix case-sensitive & missing specialist mappings**
  - **Files:** `backend/app/services/prediction_service.py`, `backend/app/models/model_metadata.json`
  - **Issues:** Exact case-sensitive lookup causes ~11 of 41 trained classes (including `"Heart Attack"`, `"Chickenpox"`, `"Dimorphic Hemmorhoids (piles)"`, and missing `"Paralysis (brain hemorrhage)"`) to silently fall back to `"General Practitioner"`.
  - **Fix:**
    - Normalize keys with `.strip().lower()`.
    - Add `"Paralysis (brain hemorrhage)"` (e.g., `"Neurologist"`) and align all 41 labels with `label_encoder.classes_`.

- [x] **Make all triage levels reachable & account for high-acuity diseases**
  - **Files:** `backend/app/services/prediction_service.py`, `backend/app/api/routes.py`
  - **Issues:** `get_triage_level()` only ever returns `"immediate"`, `"emergency"`, or `"non_urgent"` (`"urgent"` and `"semi_urgent"` are dead code). Emergency checks only inspect 6 symptoms and ignore high-acuity predicted conditions (like `Heart Attack` or `Paralysis (brain hemorrhage)`) and patient context (`age`, `gender`, `duration_days`).
  - **Fix:**
    - Define clear clinical rules mapping symptoms, symptom duration, and high-acuity predicted conditions across all 5 triage levels (`immediate`, `emergency`, `urgent`, `semi_urgent`, `non_urgent`).

---

## Phase 2: Production Readiness & Runtime Reliability
> **Goal:** Ensure clean deployments, non-blocking async I/O, and complete auth flows.

- [x] **Switch LLM client to `AsyncGroq` with lazy initialization**
  - **Files:** `backend/app/services/llm_client.py`, `backend/app/services/disease_service.py`
  - **Issues:** `llm_client = LLMClient()` executes at module import time (crashing the entire backend if `GROQ_API_KEY` is missing) and uses the synchronous `Groq` client inside an `async` route, blocking FastAPI's event loop.
  - **Fix:** Instantiate `AsyncGroq` lazily on first use and `await` completions so `/diagnose` and `/health` remain unaffected if the LLM key is absent.

- [x] **Replace deprecated FastAPI lifecycle hooks**
  - **Files:** `backend/app/main.py`
  - **Fix:** Migrate `@app.on_event("startup")` and `@app.on_event("shutdown")` to FastAPI's `lifespan` async context manager.

- [x] **Drive CORS & auth origins from environment variables**
  - **Files:** `backend/app/main.py`, `frontend/lib/auth.ts`
  - **Issues:** CORS `allow_origins` is hardcoded to `localhost:3000`/`3001`, and `trustedOrigins` in Better Auth is hardcoded to localhost + one production URL.
  - **Fix:** Read allowed/trusted origins from env vars (e.g., `ALLOWED_ORIGINS`, `NEXT_PUBLIC_APP_URL`, `VERCEL_URL`) so preview and production deployments work seamlessly.

- [x] **Wire up password reset email delivery**
  - **Files:** `frontend/lib/auth.ts`, `frontend/app/(auth)/forgot-password/forgot-password-form.tsx`
  - **Issues:** The forgot-password UI calls `authClient.requestPasswordReset(...)`, but Better Auth has no `sendResetPassword` handler configured.
  - **Fix:** Configure `sendResetPassword` in `emailAndPassword` using an email provider (e.g., Resend) or hide the flow until email delivery is ready.

---

## Phase 3: Performance & Codebase Hygiene
> **Goal:** Improve query scalability, trim bundle/cold-start size, and remove duplicate or dead code.

- [x] **Optimize Dashboard database queries**
  - **Files:** `frontend/app/(dashboard)/dashboard/page.tsx`, `frontend/lib/db.ts`
  - **Issues:** Loads all patients (with nested consultations) and all consultations into memory just to calculate 4 summary counts and display the 5 most recent records.
  - **Fix:** Replace with targeted `prisma.patient.count()`, `prisma.consultation.count()`, and `prisma.consultation.findMany({ take: 5, ... })` inside `Promise.all`.

- [x] **Remove unused SQLAlchemy dependencies**
  - **Files:** `backend/app/database.py`, `backend/requirements.txt`
  - **Issues:** `database.py`, `SQLAlchemy`, and `psycopg2-binary` are unused because the backend uses `prisma-client-py`.
  - **Fix:** Delete `backend/app/database.py` and remove `SQLAlchemy` / `psycopg2-binary` from `requirements.txt` to reduce serverless cold-start size.

- [x] **Resolve case-only duplicate component filename**
  - **Files:** `frontend/components/LoadingSpinner.tsx`, `frontend/components/loading-spinner.tsx`
  - **Issues:** Case-only filename duplicates work on Windows but frequently break Linux/Vercel builds.
  - **Fix:** Consolidate into a single `loading-spinner.tsx` and update all imports.

- [x] **Consolidate duplicate diagnosis-saving paths**
  - **Files:** `frontend/actions/diagnosis.ts`, `frontend/app/api/diagnosis/save/route.ts`
  - **Issues:** Both a Server Action (`saveDiagnosis`) and an API Route (`/api/diagnosis/save`) implement saving consultations with slightly different schemas.
  - **Fix:** Standardize on one path and remove the redundant implementation.

- [x] **Prevent Prisma schema drift between frontend and backend**
  - **Files:** `frontend/prisma/schema.prisma`, `backend/prisma/schema.prisma`
  - **Fix:** Establish a single source of truth (or a CI check / sync script) so model changes in one service never silently diverge from the other.

---

## Phase 4: ML Credibility & Closing Product Loops
> **Goal:** Make model evaluation realistic, surface explainability, and activate the feedback and audit tables.

- [x] **Fix data leakage & calibrate prediction probabilities**
  - **Files:** `backend/app/scripts/train_model.py`, `backend/app/models/model_metadata.json`
  - **Issues:** `1.0` (100%) accuracy/precision/recall/F1 is inflated by duplicate symptom rows in `symbipredict_2022.csv` leaking across train/validation/test splits.
  - **Fix:**
    - Deduplicate rows before `train_test_split` (or use `GroupKFold` / grouped splits).
    - Wrap the classifier with `CalibratedClassifierCV` so output probabilities reflect true confidence.
    - Log realistic held-out metrics in `model_metadata.json`.

- [x] **Populate consultation explainability (`explanation` field)**
  - **Files:** `backend/app/services/prediction_service.py`, `frontend/app/(dashboard)/diagnosis/new/_components/diagnosis-result.tsx`
  - **Fix:** Compute per-prediction symptom contributions (e.g., feature importance / SHAP values for selected symptoms) and persist them into the existing `Consultation.explanation` JSON column so doctors see *why* a condition was predicted.

- [x] **Close the doctor feedback → retraining loop**
  - **Files:** `backend/app/scripts/train_model.py`, new export script (e.g., `backend/app/scripts/export_feedback.py`)
  - **Fix:** Write a script that queries Postgres `feedbacks` where `usedForRetraining = false`, exports them to `backend/app/data/feedback_data.csv`, runs `train_model.py --with-feedback`, and marks those rows as `usedForRetraining = true` with `retrainedAt`.

- [x] **Activate `AuditLog` tracking**
  - **Files:** `frontend/lib/db.ts`, `frontend/actions/patients.ts`, `frontend/actions/diagnosis.ts`
  - **Fix:** Record `CREATE`, `UPDATE`, and `DELETE` events on `Patient` and `Consultation` records into the existing `audit_logs` table.

---

## Phase 5: Testing, CI & Portfolio Polish
> **Goal:** Add automated verification and documentation so the project is easy to trust, review, and run.

- [x] **Add backend `pytest` test suite**
  - **Files:** `backend/tests/`
  - **Scope:**
    - Unit tests for `PredictionService` (valid predictions, unknown symptoms, triage levels, red flags, and an assertion that **every** class in `label_encoder.classes_` has a specialist mapping).
    - FastAPI `TestClient` tests for `/health`, `/api/v1/diagnose`, and `/api/v1/disease/{name}/explain` (including auth and unknown-disease `404` checks).

- [x] **Add frontend tests & GitHub Actions CI**
  - **Files:** `.github/workflows/ci.yml`
  - **Scope:** Run `npm run lint`, `tsc --noEmit`, `npm run build`, and `pytest` on every push/PR.

- [x] **Write a comprehensive root `README.md`**
  - **Files:** `README.md` (repo root)
  - **Scope:** Project overview, architecture diagram (Next.js + FastAPI + Neon Postgres + Groq), local setup & environment variables, ML training instructions, and a clear **non-diagnostic / educational medical disclaimer**.
