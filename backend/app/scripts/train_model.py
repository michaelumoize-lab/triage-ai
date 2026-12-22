"""
Train the calibrated Random Forest model for symptom-based disease prediction.

Usage:
    python backend/app/scripts/train_model.py
    python backend/app/scripts/train_model.py --with-feedback  # include feedback data

The script loads the original dataset, optionally merges doctor feedback,
deduplicates rows to prevent train/test leakage, trains a probability-calibrated
Random Forest classifier, evaluates it, and saves the artifacts.
"""

import argparse
from datetime import datetime
import json
import logging
from pathlib import Path
import sys

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    classification_report,
    f1_score,
    log_loss,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.preprocessing import LabelEncoder

# ============================================================
# Setup logging
# ============================================================
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger(__name__)

# ============================================================
# Configuration
# ============================================================
BASE_DIR = Path(__file__).parent.parent
DATA_PATH = BASE_DIR / "data" / "symbipredict_2022.csv"
FEEDBACK_PATH = BASE_DIR / "data" / "feedback_data.csv"  # optional
MODEL_DIR = BASE_DIR / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_SEED = 42
TEST_SIZE = 0.2
N_ESTIMATORS = 200
MAX_DEPTH = 15
CALIBRATION_CV = 3

# ============================================================
# Helper functions
# ============================================================


def load_dataset(path: Path) -> pd.DataFrame:
    """Load the main dataset."""
    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path}")
    df = pd.read_csv(path)
    logger.info(f"Loaded {len(df)} rows from {path.name}")
    return df


def load_feedback_data(path: Path) -> pd.DataFrame | None:
    """Load feedback data if available."""
    if path.exists():
        df = pd.read_csv(path)
        logger.info(f"Loaded {len(df)} feedback rows from {path.name}")
        return df
    return None


def preprocess_data(
    df: pd.DataFrame, feedback_df: pd.DataFrame | None = None
) -> tuple[pd.DataFrame, pd.Series, int, int]:
    """
    Combine original data with feedback, normalize labels, and deduplicate
    identical (symptoms, prognosis) rows to prevent train/test leakage.
    """
    X_orig = df.drop("prognosis", axis=1)
    y_orig = df["prognosis"].astype(str).str.strip()

    if feedback_df is not None and not feedback_df.empty:
        X_fb = feedback_df.drop("actualDisease", axis=1)
        y_fb = feedback_df["actualDisease"].astype(str).str.strip()

        X = pd.concat([X_orig, X_fb], axis=0, ignore_index=True)
        y = pd.concat([y_orig, y_fb], axis=0, ignore_index=True)
        logger.info(
            f"Combined dataset: {len(X)} rows ({len(X_orig)} original + {len(X_fb)} feedback)"
        )
    else:
        X, y = X_orig, y_orig

    raw_rows = len(X)
    combined = X.copy()
    combined["__label__"] = y.values
    combined = combined.drop_duplicates().reset_index(drop=True)
    dedup_rows = len(combined)
    logger.info(
        f"Deduplicated dataset: {raw_rows} -> {dedup_rows} unique rows "
        f"(removed {raw_rows - dedup_rows} duplicates to prevent leakage)"
    )

    y_clean = combined["__label__"]
    X_clean = combined.drop("__label__", axis=1).astype(np.uint8)
    return X_clean, y_clean, raw_rows, dedup_rows


def build_classifier(cv_folds: int) -> CalibratedClassifierCV:
    """Build a probability-calibrated Random Forest classifier."""
    base_rf = RandomForestClassifier(
        n_estimators=N_ESTIMATORS,
        max_depth=MAX_DEPTH,
        random_state=RANDOM_SEED,
        n_jobs=-1,
        class_weight="balanced",
    )
    return CalibratedClassifierCV(
        estimator=base_rf,
        method="sigmoid",
        cv=cv_folds,
    )


def evaluate_model(model, X_test, y_test_enc, label_encoder):
    """Evaluate model on the held-out deduplicated test set."""
    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)
    y_pred_labels = label_encoder.inverse_transform(y_pred)
    y_test_labels = label_encoder.inverse_transform(y_test_enc)

    # Multi-class log loss and one-vs-rest mean Brier score
    labels = np.arange(len(label_encoder.classes_))
    loss = float(log_loss(y_test_enc, y_proba, labels=labels))
    brier_scores = [
        brier_score_loss((y_test_enc == c).astype(int), y_proba[:, c])
        for c in labels
    ]
    mean_brier = float(np.mean(brier_scores))

    metrics = {
        "accuracy": float(accuracy_score(y_test_enc, y_pred)),
        "precision_macro": float(
            precision_score(y_test_enc, y_pred, average="macro", zero_division=0)
        ),
        "recall_macro": float(
            recall_score(y_test_enc, y_pred, average="macro", zero_division=0)
        ),
        "f1_macro": float(
            f1_score(y_test_enc, y_pred, average="macro", zero_division=0)
        ),
        "log_loss": loss,
        "mean_brier_score": mean_brier,
    }
    logger.info(f"Test accuracy:    {metrics['accuracy']:.4f}")
    logger.info(f"Macro Precision:  {metrics['precision_macro']:.4f}")
    logger.info(f"Macro Recall:     {metrics['recall_macro']:.4f}")
    logger.info(f"Macro F1:         {metrics['f1_macro']:.4f}")
    logger.info(f"Test Log Loss:    {metrics['log_loss']:.4f}")
    logger.info(f"Mean Brier Score: {metrics['mean_brier_score']:.6f}")

    report = classification_report(
        y_test_labels, y_pred_labels, output_dict=True, zero_division=0
    )
    return metrics, report


def save_artifacts(
    model,
    label_encoder,
    feature_columns,
    metrics,
    report,
    cv_mean: float,
    cv_std: float,
    raw_rows: int,
    dedup_rows: int,
):
    """Save model, encoders, and metadata."""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    version = "v2"

    joblib.dump(model, MODEL_DIR / "triage_model.pkl")
    joblib.dump(label_encoder, MODEL_DIR / "label_encoder.pkl")
    joblib.dump(feature_columns, MODEL_DIR / "symptom_columns.pkl")

    metadata = {
        "version": version,
        "timestamp": timestamp,
        "calibrated": True,
        "calibration_method": "sigmoid",
        "deduplicated": True,
        "raw_rows": raw_rows,
        "deduplicated_rows": dedup_rows,
        "test_accuracy": metrics["accuracy"],
        "cv_accuracy_mean": cv_mean,
        "cv_accuracy_std": cv_std,
        "precision_macro": metrics["precision_macro"],
        "recall_macro": metrics["recall_macro"],
        "f1_macro": metrics["f1_macro"],
        "log_loss": metrics["log_loss"],
        "mean_brier_score": metrics["mean_brier_score"],
        "n_features": len(feature_columns),
        "n_classes": len(label_encoder.classes_),
        "classes": label_encoder.classes_.tolist(),
        "random_seed": RANDOM_SEED,
        "test_size": TEST_SIZE,
        "n_estimators": N_ESTIMATORS,
        "max_depth": MAX_DEPTH,
        "classification_report": report,
    }
    with open(MODEL_DIR / "model_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    logger.info(f"✅ All artifacts saved to {MODEL_DIR}")


# ============================================================
# Main training pipeline
# ============================================================


def train_pipeline(with_feedback: bool = False):
    """Execute the full training pipeline."""
    logger.info("=" * 60)
    logger.info("Starting calibrated model training pipeline")
    logger.info("=" * 60)

    df = load_dataset(DATA_PATH)
    feedback_df = load_feedback_data(FEEDBACK_PATH) if with_feedback else None

    X, y, raw_rows, dedup_rows = preprocess_data(df, feedback_df)
    feature_columns = X.columns.tolist()

    label_encoder = LabelEncoder()
    y_enc = label_encoder.fit_transform(y)
    logger.info(f"Features: {len(feature_columns)}, Unique diseases: {len(label_encoder.classes_)}")

    # Stratified train/test split on deduplicated rows
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_enc, test_size=TEST_SIZE, random_state=RANDOM_SEED, stratify=y_enc
    )
    logger.info(f"Training: {len(X_train)}, Test: {len(X_test)}")

    # Choose calibration CV folds based on smallest class count in X_train
    min_train_class = int(pd.Series(y_train).value_counts().min())
    cal_cv = max(2, min(CALIBRATION_CV, min_train_class))
    logger.info(f"Training CalibratedClassifierCV (method=sigmoid, cv={cal_cv})...")

    model = build_classifier(cv_folds=cal_cv)
    model.fit(X_train, y_train)

    metrics, report = evaluate_model(model, X_test, y_test, label_encoder)

    # Cross-validation on deduplicated dataset
    min_all_class = int(pd.Series(y_enc).value_counts().min())
    cv_splits = max(2, min(5, min_all_class))
    skf = StratifiedKFold(n_splits=cv_splits, shuffle=True, random_state=RANDOM_SEED)
    base_cv_rf = RandomForestClassifier(
        n_estimators=N_ESTIMATORS,
        max_depth=MAX_DEPTH,
        random_state=RANDOM_SEED,
        n_jobs=-1,
        class_weight="balanced",
    )
    cv_scores = cross_val_score(base_cv_rf, X, y_enc, cv=skf, scoring="accuracy")
    cv_mean, cv_std = float(cv_scores.mean()), float(cv_scores.std())
    logger.info(f"{cv_splits}-fold CV accuracy (mean ± std): {cv_mean:.4f} ± {cv_std:.4f}")

    save_artifacts(
        model=model,
        label_encoder=label_encoder,
        feature_columns=feature_columns,
        metrics=metrics,
        report=report,
        cv_mean=cv_mean,
        cv_std=cv_std,
        raw_rows=raw_rows,
        dedup_rows=dedup_rows,
    )

    logger.info("=" * 60)
    logger.info("✅ Training pipeline completed successfully")
    logger.info("=" * 60)

    return model, label_encoder


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train the disease prediction model.")
    parser.add_argument(
        "--with-feedback",
        action="store_true",
        help="Include feedback data for retraining",
    )
    args = parser.parse_args()

    try:
        train_pipeline(with_feedback=args.with_feedback)
    except Exception as e:
        logger.error(f"Training failed: {e}")
        sys.exit(1)
