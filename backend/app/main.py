# backend/app/main.py
from contextlib import asynccontextmanager
import logging
import os

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import routes
from app.db import prisma

logger = logging.getLogger(__name__)


def _get_allowed_origins() -> list[str]:
    origins = ["http://localhost:3000", "http://localhost:3001"]
    env_origins = os.getenv("ALLOWED_ORIGINS", "")
    for origin in env_origins.split(","):
        cleaned = origin.strip().rstrip("/")
        if cleaned and cleaned not in origins:
            origins.append(cleaned)

    for env_var in ("NEXT_PUBLIC_APP_URL", "FRONTEND_URL"):
        val = os.getenv(env_var, "").strip().rstrip("/")
        if val and val not in origins:
            origins.append(val)

    for vercel_var in ("VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
        val = os.getenv(vercel_var, "").strip()
        if val:
            url = val if val.startswith("http") else f"https://{val}"
            if url not in origins:
                origins.append(url)

    return origins


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await prisma.connect()
    logger.info("✅ Prisma connected")
    try:
        yield
    finally:
        await prisma.disconnect()
        logger.info("🔌 Prisma disconnected")


app = FastAPI(
    title="TriageAI API",
    description="AI-Powered Clinical Triage & Differential Diagnosis Assistant",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(routes.router, prefix="/api/v1", tags=["TriageAI"])


# ============================================
# HEALTH AND ROOT
# ============================================


@app.get("/")
async def root():
    return {
        "message": "Welcome to TriageAI API",
        "docs": "/docs",
        "version": "1.0.0",
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "TriageAI Backend"}
