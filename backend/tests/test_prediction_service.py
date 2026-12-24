from app.services.prediction_service import PredictionService
import pytest


@pytest.fixture(scope="module")
def service() -> PredictionService:
    return PredictionService()


def test_all_trained_diseases_have_explicit_specialist_mapping(service: PredictionService):
    missing = [
        disease
        for disease in service.known_diseases
        if disease.strip().lower() not in service.SPECIALIST_MAP
    ]
    assert missing == [], f"Missing specialist mappings for trained labels: {missing}"


def test_specialist_lookup_is_case_insensitive(service: PredictionService):
    assert service.get_specialist_recommendation("Heart Attack") == "Cardiologist"
    assert service.get_specialist_recommendation("heart attack") == "Cardiologist"
    assert (
        service.get_specialist_recommendation("Paralysis (brain hemorrhage)")
        == "Neurologist"
    )
    assert service.get_specialist_recommendation("Chickenpox") == "Dermatologist"


def test_all_five_triage_levels_are_reachable(service: PredictionService):
    assert service.get_triage_level(["chest_pain"]) == "immediate"
    assert service.get_triage_level(["breathlessness"]) == "immediate"
    assert service.get_triage_level(["stomach_bleeding"]) == "emergency"
    assert service.get_triage_level(["high_fever"]) == "urgent"
    assert service.get_triage_level(["vomiting"]) == "semi_urgent"
    assert service.get_triage_level(["itching"]) == "non_urgent"


def test_triage_priority_is_deterministic(service: PredictionService):
    # Highest acuity must always win regardless of symptom order
    assert (
        service.get_triage_level(["itching", "vomiting", "chest_pain"]) == "immediate"
    )
    assert (
        service.get_triage_level(["itching", "high_fever", "stomach_bleeding"])
        == "emergency"
    )


def test_triage_uses_disease_and_patient_context(service: PredictionService):
    assert (
        service.get_triage_level(["sweating"], predicted_disease="Heart Attack")
        == "immediate"
    )
    assert service.get_triage_level(["vomiting"], age=72) == "urgent"
    assert service.get_triage_level(["itching"], duration_days=21) == "semi_urgent"


def test_red_flags_auto_detect_breathlessness(service: PredictionService):
    flags = service.get_red_flags(["breathlessness", "itching"])
    assert "breathlessness" in flags
    assert "itching" not in flags


def test_predict_returns_calibrated_probs_and_contributions(service: PredictionService):
    result = service.predict(["itching", "skin_rash", "nodal_skin_eruptions"])
    assert 0.0 <= result["primary_diagnosis"]["probability"] <= 1.0
    assert len(result["differential_diagnoses"]) == 2
    contributions = result["feature_contributions"]
    assert len(contributions) == 3
    assert pytest.approx(sum(c["importance"] for c in contributions), abs=0.01) == 1.0


def test_predict_rejects_empty_or_unknown_symptoms(service: PredictionService):
    with pytest.raises(ValueError, match="Empty symptom list"):
        service.predict([])

    with pytest.raises(ValueError, match="Unknown symptoms"):
        service.predict(["not_a_real_symptom"])
