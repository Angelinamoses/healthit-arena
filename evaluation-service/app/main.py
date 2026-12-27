from fastapi import FastAPI

from app.config import settings

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Evaluation API for HealthIT Arena.",
)


@app.get("/health", tags=["Operations"])
async def health_check() -> dict[str, str]:
    return {
        "status": "healthy",
        "service": "healthit-arena-evaluation",
        "environment": settings.app_env,
    }


@app.get("/", tags=["Operations"])
async def root() -> dict[str, str]:
    return {
        "message": "HealthIT Arena Evaluation Service",
        "health": "/health",
        "docs": "/docs",
    }
