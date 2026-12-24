import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from typing import List, Dict, Optional, Set
import logging

logger = logging.getLogger(__name__)

class PredictionService:
    def __init__(self):
        self.model_dir = Path(__file__).parent.parent / "models"
        logger.info(f"Looking for models in: {self.model_dir}")
        self.model = None
        self.label_encoder = None
        self.symptom_columns = None
        self._load_assets()
        # Build lookup sets/maps for exact and case-insensitive disease matching
        self.known_diseases: Set[str] = set(self.label_encoder.classes_) if self.label_encoder else set()
        self.known_diseases_by_lower: Dict[str, str] = {
            d.strip().lower(): d for d in self.known_diseases
        }

    def resolve_disease_name(self, name: str) -> Optional[str]:
        """Resolve a user-supplied disease name to its canonical trained label."""
        if not name:
            return None
        return self.known_diseases_by_lower.get(name.strip().lower())

    def _load_assets(self):
        try:
            self.model = joblib.load(self.model_dir / "triage_model.pkl")
            self.label_encoder = joblib.load(self.model_dir / "label_encoder.pkl")
            self.symptom_columns = joblib.load(self.model_dir / "symptom_columns.pkl")
            logger.info(f"✅ Model loaded: {len(self.symptom_columns)} symptoms, {len(self.label_encoder.classes_)} diseases")
        except FileNotFoundError as e:
            logger.error(f"❌ Model files not found at {self.model_dir}")
            raise RuntimeError("Model assets not found. Run 'scripts/train_model.py' first.") from e
        except Exception as e:
            logger.error(f"❌ Failed to load model: {e}")
            raise RuntimeError(f"Failed to load model: {e}") from e

    def predict(self, symptoms: List[str]) -> Dict:
        """Predict disease from symptom list."""
        # 1. Validate input symptoms
        if not symptoms:
            raise ValueError("Empty symptom list provided.")
        unknown = sorted(set(symptoms) - set(self.symptom_columns))
        if unknown:
            raise ValueError(f"Unknown symptoms: {', '.join(unknown)}")

        # 2. Build feature vector
        feature = np.zeros(len(self.symptom_columns))
        for i, col in enumerate(self.symptom_columns):
            if col in symptoms:
                feature[i] = 1
        X = pd.DataFrame([feature], columns=self.symptom_columns)

        # 3. Predict probabilities
        probs = self.model.predict_proba(X)[0]
        top_indices = np.argsort(probs)[-3:][::-1]

        predictions = []
        for idx in top_indices:
            predictions.append({
                "condition": self.label_encoder.inverse_transform([idx])[0],
                "probability": float(probs[idx])
            })

        feature_contributions = self._compute_feature_contributions(symptoms)

        return {
            "primary_diagnosis": predictions[0],
            "differential_diagnoses": predictions[1:],
            "confidence": predictions[0]["probability"],
            "feature_contributions": feature_contributions,
        }

    def _get_feature_importances(self) -> Optional[np.ndarray]:
        """Extract feature importances from a raw RF or CalibratedClassifierCV."""
        if hasattr(self.model, "feature_importances_"):
            return np.asarray(self.model.feature_importances_, dtype=float)
        if hasattr(self.model, "calibrated_classifiers_"):
            importances_list = [
                cc.estimator.feature_importances_
                for cc in self.model.calibrated_classifiers_
                if hasattr(cc.estimator, "feature_importances_")
            ]
            if importances_list:
                return np.mean(importances_list, axis=0)
        return None

    def _compute_feature_contributions(self, symptoms: List[str]) -> List[Dict[str, float]]:
        """Rank selected symptoms by normalized model feature importance."""
        importances = self._get_feature_importances()
        if importances is None:
            return []

        col_to_idx = {col: i for i, col in enumerate(self.symptom_columns)}
        raw_scores = [
            (sym, float(importances[col_to_idx[sym]]))
            for sym in dict.fromkeys(symptoms)
            if sym in col_to_idx
        ]
        total = sum(score for _, score in raw_scores)
        if total <= 0:
            equal = round(1.0 / len(raw_scores), 4) if raw_scores else 0.0
            return [{"symptom": sym, "importance": equal} for sym, _ in raw_scores]

        contributions = [
            {"symptom": sym, "importance": round(score / total, 4)}
            for sym, score in raw_scores
        ]
        contributions.sort(key=lambda item: item["importance"], reverse=True)
        return contributions

    TRIAGE_PRIORITY = {
        "non_urgent": 0,
        "semi_urgent": 1,
        "urgent": 2,
        "emergency": 3,
        "immediate": 4,
    }

    SYMPTOM_TRIAGE_RULES = {
        # Immediate (life-threatening)
        "chest_pain": "immediate",
        "breathlessness": "immediate",
        "shortness_of_breath": "immediate",  # alias for manual red_flags
        "coma": "immediate",
        "weakness_of_one_body_side": "immediate",
        "slurred_speech": "immediate",
        "altered_sensorium": "immediate",
        # Emergency (high acuity)
        "stomach_bleeding": "emergency",
        "acute_liver_failure": "emergency",
        "blood_in_sputum": "emergency",
        "bloody_stool": "emergency",
        "toxic_look_(typhos)": "emergency",
        "fast_heart_rate": "emergency",
        "palpitations": "emergency",
        # Urgent (within 24 hours)
        "high_fever": "urgent",
        "dehydration": "urgent",
        "sunken_eyes": "urgent",
        "stiff_neck": "urgent",
        "yellowing_of_eyes": "urgent",
        "yellowish_skin": "urgent",
        "rusty_sputum": "urgent",
        "blurred_and_distorted_vision": "urgent",
        "visual_disturbances": "urgent",
        "distention_of_abdomen": "urgent",
        "swelling_of_stomach": "urgent",
        "fluid_overload": "urgent",
        "fluid_overload.1": "urgent",
        "loss_of_balance": "urgent",
        # Semi-urgent (within 1 week)
        "vomiting": "semi_urgent",
        "diarrhoea": "semi_urgent",
        "abdominal_pain": "semi_urgent",
        "belly_pain": "semi_urgent",
        "dizziness": "semi_urgent",
        "burning_micturition": "semi_urgent",
        "swelled_lymph_nodes": "semi_urgent",
        "mild_fever": "semi_urgent",
        "neck_pain": "semi_urgent",
        "joint_pain": "semi_urgent",
        "back_pain": "semi_urgent",
        "painful_walking": "semi_urgent",
        "swollen_legs": "semi_urgent",
        "irregular_sugar_level": "semi_urgent",
        "spinning_movements": "semi_urgent",
    }

    DISEASE_TRIAGE_RULES = {
        "heart attack": "immediate",
        "paralysis (brain hemorrhage)": "immediate",
        "pneumonia": "emergency",
        "dengue": "emergency",
        "malaria": "emergency",
        "typhoid": "emergency",
        "tuberculosis": "emergency",
        "hypoglycemia": "emergency",
        "bronchial asthma": "urgent",
        "hepatitis a": "urgent",
        "hepatitis b": "urgent",
        "hepatitis c": "urgent",
        "hepatitis d": "urgent",
        "hepatitis e": "urgent",
        "alcoholic hepatitis": "urgent",
        "hypertension": "urgent",
        "peptic ulcer disease": "urgent",
        "gastroenteritis": "urgent",
        "urinary tract infection": "urgent",
        "migraine": "semi_urgent",
        "diabetes": "semi_urgent",
        "hyperthyroidism": "semi_urgent",
        "hypothyroidism": "semi_urgent",
        "chronic cholestasis": "semi_urgent",
        "jaundice": "semi_urgent",
        "chickenpox": "semi_urgent",
        "drug reaction": "semi_urgent",
        "arthritis": "semi_urgent",
        "cervical spondylosis": "semi_urgent",
        "vertigo": "semi_urgent",
    }

    RED_FLAG_SYMPTOMS = {
        "chest_pain",
        "breathlessness",
        "shortness_of_breath",
        "coma",
        "weakness_of_one_body_side",
        "slurred_speech",
        "altered_sensorium",
        "stomach_bleeding",
        "acute_liver_failure",
        "blood_in_sputum",
        "bloody_stool",
        "toxic_look_(typhos)",
    }

    SPECIALIST_MAP = {
        "aids": "Infectious Disease Specialist",
        "acne": "Dermatologist",
        "alcoholic hepatitis": "Hepatologist",
        "allergy": "Allergist",
        "arthritis": "Rheumatologist",
        "bronchial asthma": "Pulmonologist",
        "cervical spondylosis": "Orthopedic Surgeon",
        "chickenpox": "Dermatologist",
        "chronic cholestasis": "Hepatologist",
        "common cold": "General Practitioner",
        "dengue": "Infectious Disease Specialist",
        "diabetes": "Endocrinologist",
        "dimorphic hemmorhoids (piles)": "General Surgeon",
        "drug reaction": "Dermatologist",
        "fungal infection": "Dermatologist",
        "gerd": "Gastroenterologist",
        "gastroenteritis": "Gastroenterologist",
        "heart attack": "Cardiologist",
        "hepatitis a": "Hepatologist",
        "hepatitis b": "Hepatologist",
        "hepatitis c": "Hepatologist",
        "hepatitis d": "Hepatologist",
        "hepatitis e": "Hepatologist",
        "hypertension": "Cardiologist",
        "hyperthyroidism": "Endocrinologist",
        "hypoglycemia": "Endocrinologist",
        "hypothyroidism": "Endocrinologist",
        "impetigo": "Dermatologist",
        "jaundice": "Hepatologist",
        "malaria": "Infectious Disease Specialist",
        "migraine": "Neurologist",
        "osteoarthritis": "Orthopedic Surgeon",
        "paralysis (brain hemorrhage)": "Neurologist",
        "peptic ulcer disease": "Gastroenterologist",
        "pneumonia": "Pulmonologist",
        "psoriasis": "Dermatologist",
        "tuberculosis": "Pulmonologist",
        "typhoid": "Infectious Disease Specialist",
        "urinary tract infection": "Urologist",
        "varicose veins": "Vascular Surgeon",
        "vertigo": "Neurologist",
    }

    def get_triage_level(
        self,
        symptoms: List[str],
        red_flags: Optional[List[str]] = None,
        predicted_disease: Optional[str] = None,
        age: Optional[int] = None,
        duration_days: Optional[int] = None,
    ) -> str:
        """
        Determine triage level deterministically by highest clinical acuity across
        symptoms, red flags, high-acuity predicted conditions, and patient context.
        """
        all_symptoms = set(symptoms + (red_flags if red_flags else []))
        highest = "non_urgent"

        def escalate(candidate: str) -> None:
            nonlocal highest
            if self.TRIAGE_PRIORITY[candidate] > self.TRIAGE_PRIORITY[highest]:
                highest = candidate

        for sym in all_symptoms:
            rule = self.SYMPTOM_TRIAGE_RULES.get(sym)
            if rule:
                escalate(rule)

        if predicted_disease:
            disease_rule = self.DISEASE_TRIAGE_RULES.get(predicted_disease.strip().lower())
            if disease_rule:
                escalate(disease_rule)

        # Patient vulnerability escalations (pediatric <= 5 or geriatric >= 65)
        if age is not None and (age <= 5 or age >= 65) and highest == "semi_urgent":
            escalate("urgent")

        # Prolonged symptoms (>= 14 days) warrant at least semi-urgent evaluation
        if duration_days is not None and duration_days >= 14 and highest == "non_urgent":
            escalate("semi_urgent")

        return highest

    def get_red_flags(self, symptoms: List[str], input_red_flags: Optional[List[str]] = None) -> List[str]:
        """Return red flags from both input and auto-detection."""
        flags = set()
        if input_red_flags:
            flags.update(input_red_flags)

        for symptom in symptoms:
            if symptom in self.RED_FLAG_SYMPTOMS:
                flags.add(symptom)

        return sorted(flags)

    def get_specialist_recommendation(self, disease: str) -> str:
        """
        Map disease label to a specialist using normalized (case-insensitive) keys.
        """
        normalized = disease.strip().lower()
        specialist = self.SPECIALIST_MAP.get(normalized)

        if specialist is None:
            logger.warning(f"No specialist mapping for disease: '{disease}'. Using General Practitioner.")
            if normalized not in self.known_diseases_by_lower:
                logger.warning(f"Unrecognised disease: '{disease}'. It may not match the model's labels.")
            return "General Practitioner"

        return specialist