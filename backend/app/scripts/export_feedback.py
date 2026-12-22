"""
Export unused doctor feedback records from PostgreSQL into
backend/app/data/feedback_data.csv, optionally retrain the model, and mark
exported feedback rows as used for retraining.

Usage:
    python backend/app/scripts/export_feedback.py
    python backend/app/scripts/export_feedback.py --retrain
    python backend/app/scripts/export_feedback.py --retrain --mark-used
"""

import argparse
import asyncio
from datetime import datetime, timezone
import logging
from pathlib import Path
import sys

from dotenv import load_dotenv
import joblib
import pandas as pd

# Allow running directly as a script
BACKEND_DIR = Path(__file__).resolve().parents[2]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

load_dotenv(BACKEND_DIR / ".env")

from prisma import Prisma  # noqa: E402
from app.scripts.train_model import train_pipeline  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger(__name__)

APP_DIR = BACKEND_DIR / "app"
FEEDBACK_CSV = APP_DIR / "data" / "feedback_data.csv"
SYMPTOM_COLUMNS_PATH = APP_DIR / "models" / "symptom_columns.pkl"


async def export_feedback(retrain: bool = False, mark_used: bool = False) -> int:
    symptom_columns = joblib.load(SYMPTOM_COLUMNS_PATH)
    prisma = Prisma()
    await prisma.connect()
    try:
        records = await prisma.feedback.find_many(
            where={"usedForRetraining": False},
            include={"consultation": True},
            order={"createdAt": "asc"},
        )
        if not records:
            logger.info("No new feedback records found for retraining.")
            return 0

        rows = []
        exported_ids = []
        for fb in records:
            symptom_vector = fb.symptoms
            if not symptom_vector and fb.consultation is not None:
                symptom_vector = fb.consultation.symptoms

            if not isinstance(symptom_vector, list) or len(symptom_vector) != len(symptom_columns):
                logger.warning(
                    f"Skipping feedback {fb.id}: invalid symptom vector length"
                )
                continue

            row = {col: int(val) for col, val in zip(symptom_columns, symptom_vector)}
            row["actualDisease"] = fb.actualDisease.strip()
            rows.append(row)
            exported_ids.append(fb.id)

        if not rows:
            logger.info("No valid feedback rows to export.")
            return 0

        new_df = pd.DataFrame(rows)
        if FEEDBACK_CSV.exists():
            existing_df = pd.read_csv(FEEDBACK_CSV)
            combined_df = pd.concat([existing_df, new_df], ignore_index=True)
        else:
            combined_df = new_df

        FEEDBACK_CSV.parent.mkdir(parents=True, exist_ok=True)
        combined_df.to_csv(FEEDBACK_CSV, index=False)
        logger.info(f"Exported {len(rows)} feedback rows to {FEEDBACK_CSV}")

        if retrain:
            train_pipeline(with_feedback=True)

        if mark_used and exported_ids:
            now = datetime.now(timezone.utc)
            await prisma.feedback.update_many(
                where={"id": {"in": exported_ids}},
                data={"usedForRetraining": True, "retrainedAt": now},
            )
            logger.info(f"Marked {len(exported_ids)} feedback records as retrained.")

        return len(rows)
    finally:
        await prisma.disconnect()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Export doctor feedback for model retraining.")
    parser.add_argument(
        "--retrain",
        action="store_true",
        help="Run train_model.py --with-feedback after exporting",
    )
    parser.add_argument(
        "--mark-used",
        action="store_true",
        help="Mark exported feedback rows as usedForRetraining=True in PostgreSQL",
    )
    args = parser.parse_args()
    asyncio.run(export_feedback(retrain=args.retrain, mark_used=args.mark_used))
