# TriageAI

AI-powered clinical triage and differential diagnosis assistant built with **Next.js (App Router)**, **FastAPI**, **scikit-learn**, **PostgreSQL (Neon + Prisma)**, **Better Auth**, and **Groq LLM**.

> **Medical Disclaimer:** TriageAI is an educational and clinical decision-support prototype. It is **not** a certified medical device and must not be used as a substitute for professional medical judgment, diagnosis, or emergency care.

---

## Architecture

```mermaid
flowchart LR
    Doctor["Doctor (Browser)"] --> Next["Next.js Frontend\n(App Router + Better Auth)"]
    Next -->|"Authenticated API Routes\n+ X-Internal-API-Key"| FastAPI["FastAPI Backend\n(/api/v1)"]
    FastAPI --> ML["Calibrated Random Forest\n(scikit-learn)"]
    FastAPI --> Groq["Groq LLM\n(Cached Explanations)"]
    Next --> DB[(Neon PostgreSQL\nvia Prisma)]
    FastAPI --> DB
```

### Key Features
- **Differential Diagnosis & Probability Calibration**: Deduplicated, sigmoid-calibrated `RandomForestClassifier` trained on 132 symptoms across 41 conditions, returning top-3 diagnoses and normalized per-symptom feature contributions.
- **5-Level Clinical Triage Engine**: Deterministic triage (`immediate`, `emergency`, `urgent`, `semi_urgent`, `non_urgent`) combining red-flag symptoms, high-acuity conditions, and patient context (age, duration).
- **Hybrid AI Disease Explanations**: On-demand clinical summaries generated via `AsyncGroq` and cached in PostgreSQL (`diseases` table), gated behind authentication and known-disease validation.
- **Patient & Consultation Management**: Full CRUD, soft archiving, consultation history, specialist routing, doctor feedback capture, and `AuditLog` tracking.
- **Feedback Retraining Loop**: Export doctor-corrected diagnoses from PostgreSQL into `feedback_data.csv` and retrain with `--with-feedback`.

---

## Local Development

### Prerequisites
- Node.js 22+
- Python 3.11+
- PostgreSQL database (e.g., [Neon](https://neon.tech))
- Groq API key (optional for `/diagnose`, required for `/explain`)

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
python -m prisma generate
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npx prisma generate
npm run dev
```

### 3. Environment Variables

**Frontend (`frontend/.env.local`)**
| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Yes | Secret used by Better Auth |
| `BACKEND_URL` | Yes | FastAPI base URL (default `http://localhost:8000`) |
| `INTERNAL_API_KEY` | Recommended | Shared secret sent as `X-Internal-API-Key` to FastAPI |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth credentials |
| `RESEND_API_KEY` / `EMAIL_FROM` | Optional | Password reset email delivery via Resend |
| `NEXT_PUBLIC_APP_URL` | Optional | Production/preview app origin |

**Backend (`backend/.env`)**
| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `GROQ_API_KEY` | Optional | Groq API key for LLM disease explanations |
| `GROQ_MODEL` | Optional | Defaults to `llama-3.3-70b-versatile` |
| `INTERNAL_API_KEY` | Recommended | Shared secret verified on `/api/v1/*` requests |
| `ALLOWED_ORIGINS` | Optional | Comma-separated CORS origins |

---

## ML Pipeline & Retraining

Train or retrain the calibrated model from the deduplicated dataset:
```bash
python backend/app/scripts/train_model.py
```

Export doctor feedback from PostgreSQL, retrain with feedback, and mark rows as used:
```bash
python backend/app/scripts/export_feedback.py --retrain --mark-used
```

---

## Testing & Verification

```bash
# Backend unit & API tests
cd backend && PYTHONPATH=. pytest -v

# Verify Prisma schemas stay in sync between frontend and backend
python backend/app/scripts/check_prisma_schema_sync.py

# Frontend lint & typecheck
cd frontend && npm run lint && npx tsc --noEmit
```
