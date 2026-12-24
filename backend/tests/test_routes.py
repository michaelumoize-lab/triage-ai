from fastapi.testclient import TestClient

from app.api import routes
from app.main import app


client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_diagnose_endpoint_success(monkeypatch):
    monkeypatch.delenv("INTERNAL_API_KEY", raising=False)
    routes._rate_limit_buckets.clear()

    response = client.post(
        "/api/v1/diagnose",
        json={
            "patient_id": "patient-123",
            "symptoms": ["itching", "skin_rash", "nodal_skin_eruptions"],
            "age": 34,
            "gender": "FEMALE",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["patient_id"] == "patient-123"
    assert "primary_diagnosis" in body
    assert len(body["differential_diagnoses"]) == 2
    assert len(body["feature_contributions"]) == 3


def test_diagnose_rejects_unknown_symptom(monkeypatch):
    monkeypatch.delenv("INTERNAL_API_KEY", raising=False)
    routes._rate_limit_buckets.clear()

    response = client.post(
        "/api/v1/diagnose",
        json={
            "patient_id": "patient-123",
            "symptoms": ["totally_fake_symptom"],
        },
    )
    assert response.status_code == 400


def test_explain_rejects_unknown_disease_without_calling_llm(monkeypatch):
    monkeypatch.delenv("INTERNAL_API_KEY", raising=False)
    routes._rate_limit_buckets.clear()

    response = client.get("/api/v1/disease/TotallyFakeDisease999/explain")
    assert response.status_code == 404
    assert response.json()["detail"] == "Unknown disease"


def test_internal_api_key_enforced_when_configured(monkeypatch):
    monkeypatch.setenv("INTERNAL_API_KEY", "super-secret-test-key")
    routes._rate_limit_buckets.clear()

    unauthorized = client.post(
        "/api/v1/diagnose",
        json={"patient_id": "p1", "symptoms": ["itching"]},
    )
    assert unauthorized.status_code == 401

    wrong_key = client.post(
        "/api/v1/diagnose",
        headers={"X-Internal-API-Key": "wrong-key"},
        json={"patient_id": "p1", "symptoms": ["itching"]},
    )
    assert wrong_key.status_code == 401

    authorized = client.post(
        "/api/v1/diagnose",
        headers={"X-Internal-API-Key": "super-secret-test-key"},
        json={"patient_id": "p1", "symptoms": ["itching"]},
    )
    assert authorized.status_code == 200
