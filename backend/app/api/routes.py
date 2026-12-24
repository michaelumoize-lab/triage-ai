import hmac
import logging
import os
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request

from app.db import prisma
from app.models.schemas import (
    DiagnosisItem,
    DiagnosisResponse,
    DiseaseExplanationResponse,
    SymptomContribution,
    SymptomInput,
    TriageLevel,
)
from app.services.disease_service import DiseaseService
from app.services.prediction_service import PredictionService

logger = logging.getLogger(__name__)

router = APIRouter()

# ============================================
# AUTH & RATE LIMITING
# ============================================

_rate_limit_buckets: Dict[str, Deque[float]] = defaultdict(deque)
_warned_missing_api_key = False


def verify_internal_api_key(
    x_internal_api_key: Optional[str] = Header(default=None, alias="X-Internal-API-Key"),
) -> None:
    """
    Verify shared internal API key when INTERNAL_API_KEY is configured.
    """
    global _warned_missing_api_key
    expected_key = os.getenv("INTERNAL_API_KEY")
    if not expected_key:
        if not _warned_missing_api_key:
            logger.warning(
                "INTERNAL_API_KEY is not set; FastAPI endpoints are not protected by an internal key."
            )
            _warned_missing_api_key = True
        return

    if not x_internal_api_key or not hmac.compare_digest(x_internal_api_key, expected_key):
        raise HTTPException(status_code=401, detail="Unauthorized")


def make_rate_limiter(max_requests: int, window_seconds: int = 60):
    """Simple sliding-window per-IP rate limiter."""

    def rate_limit(request: Request) -> None:
        forwarded_for = request.headers.get("x-forwarded-for")
        client_ip = (
            forwarded_for.split(",")[0].strip()
            if forwarded_for
            else (request.client.host if request.client else "unknown")
        )
        key = f"{request.url.path}:{client_ip}"
        now = time.monotonic()
        bucket = _rate_limit_buckets[key]
        while bucket and now - bucket[0] > window_seconds:
            bucket.popleft()
        if len(bucket) >= max_requests:
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please try again later.",
            )
        bucket.append(now)

    return rate_limit


diagnose_rate_limit = make_rate_limiter(max_requests=30, window_seconds=60)
explain_rate_limit = make_rate_limiter(max_requests=15, window_seconds=60)


# Initialize prediction service
try:
    prediction_service = PredictionService()
    logger.info("✅ Prediction service initialized successfully")
except Exception as e:
    logger.error(f"❌ Failed to initialize prediction service: {e}")
    prediction_service = None


@router.post(
    "/diagnose",
    response_model=DiagnosisResponse,
    dependencies=[Depends(verify_internal_api_key), Depends(diagnose_rate_limit)],
)
async def diagnose(symptoms: SymptomInput):
    """
    Endpoint for differential diagnosis using ML model.
    """
    if prediction_service is None:
        raise HTTPException(
            status_code=503,
            detail="Prediction service not available. Please check model files.",
        )

    try:
        # Get prediction from the model
        result = prediction_service.predict(symptoms.symptoms)

        # Compute red flags (merge input + auto-detection)
        red_flags = prediction_service.get_red_flags(symptoms.symptoms, symptoms.red_flags)

        # Get triage level (considers symptoms, red flags, disease acuity, and patient context)
        primary_condition = result["primary_diagnosis"]["condition"]
        triage_level_str = prediction_service.get_triage_level(
            symptoms.symptoms,
            red_flags,
            predicted_disease=primary_condition,
            age=symptoms.age,
            duration_days=symptoms.duration_days,
        )
        triage_level = TriageLevel(triage_level_str)

        # Get specialist recommendation
        specialist = prediction_service.get_specialist_recommendation(primary_condition)

        # Determine treatment urgency based on triage
        if triage_level_str in ["immediate", "emergency"]:
            treatment_urgency = "Patient should be seen immediately"
        elif triage_level_str == "urgent":
            treatment_urgency = "Patient should be seen within 24 hours"
        elif triage_level_str == "semi_urgent":
            treatment_urgency = "Patient should be seen within 1 week"
        else:
            treatment_urgency = "Routine follow-up"

        # Build response
        diagnosis = DiagnosisResponse(
            patient_id=symptoms.patient_id,
            triage_level=triage_level,
            primary_diagnosis=DiagnosisItem(
                condition=primary_condition,
                probability=result["primary_diagnosis"]["probability"],
            ),
            differential_diagnoses=[
                DiagnosisItem(
                    condition=dx["condition"],
                    probability=dx["probability"],
                )
                for dx in result["differential_diagnoses"]
            ],
            red_flags=red_flags,
            recommended_specialist=specialist,
            confidence_score=result["confidence"],
            treatment_urgency=treatment_urgency,
            feature_contributions=[
                SymptomContribution(
                    symptom=fc["symptom"],
                    importance=fc["importance"],
                )
                for fc in result.get("feature_contributions", [])
            ],
        )

        return diagnosis

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        logger.exception("Error in diagnosis")
        raise HTTPException(status_code=500, detail="Diagnosis service failed")


@router.get(
    "/disease/{name}/explain",
    response_model=DiseaseExplanationResponse,
    dependencies=[Depends(verify_internal_api_key), Depends(explain_rate_limit)],
)
async def explain_disease(name: str):
    """
    Get a detailed explanation of a known disease.
    Validates disease against trained labels before querying DB or LLM.
    """
    if prediction_service is None:
        raise HTTPException(
            status_code=503,
            detail="Prediction service not available. Please check model files.",
        )

    canonical_name = prediction_service.resolve_disease_name(name)
    if not canonical_name:
        raise HTTPException(status_code=404, detail="Unknown disease")

    service = DiseaseService(prisma)
    result = await service.get_or_generate_explanation(canonical_name)
    if not result:
        raise HTTPException(status_code=404, detail="Disease explanation unavailable")
    return result
