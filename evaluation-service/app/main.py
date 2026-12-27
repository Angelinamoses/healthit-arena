from fastapi import FastAPI, HTTPException

from app.config import settings
from app.evaluators.registry import build_default_registry
from app.schemas import JsonEvaluationRequest, StageResult

app = FastAPI(
    title=settings.app_name,
    version="0.3.0",
    description="Evaluation API for HealthIT Arena.",
)

registry = build_default_registry()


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


@app.get("/evaluators", tags=["Evaluation"])
async def list_evaluators() -> dict[str, list[str]]:
    return {"supported_evaluators": registry.supported_types()}


@app.post(
    "/evaluate/json",
    response_model=StageResult,
    tags=["Evaluation"],
)
async def evaluate_json(request: JsonEvaluationRequest) -> StageResult:
    if request.stage.evaluator_type != "json_schema":
        raise HTTPException(
            status_code=422,
            detail="This endpoint only accepts the json_schema evaluator type.",
        )

    try:
        evaluator = registry.get("json_schema")
    except LookupError as exc:
        raise HTTPException(
            status_code=501,
            detail="JSON Schema evaluator is not available.",
        ) from exc

    return await evaluator.evaluate(request.answer, request.stage)


@app.post(
    "/evaluate/mcq",
    response_model=StageResult,
    tags=["Evaluation"],
)
async def evaluate_mcq(request: JsonEvaluationRequest) -> StageResult:
    if request.stage.evaluator_type != "mcq":
        raise HTTPException(
            status_code=422,
            detail="This endpoint only accepts the mcq evaluator type.",
        )

    try:
        evaluator = registry.get("mcq")
    except LookupError as exc:
        raise HTTPException(
            status_code=501,
            detail="MCQ evaluator is not available.",
        ) from exc

    return await evaluator.evaluate(request.answer, request.stage)
