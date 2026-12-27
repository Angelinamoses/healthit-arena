from typing import Any, Literal

from pydantic import BaseModel, Field


EvaluatorType = Literal[
    "mcq",
    "json_schema",
    "sql_tests",
    "python_tests",
    "fhir_validator",
    "llm_rubric",
]


class EvaluationStageConfig(BaseModel):
    stage_key: str = Field(min_length=2, max_length=60)
    display_name: str = Field(min_length=1, max_length=120)
    evaluator_type: EvaluatorType
    stage_order: int = Field(gt=0)
    weight: float = Field(ge=0, le=100)
    is_required: bool = True
    configuration: dict[str, Any] = Field(default_factory=dict)


class EvaluationRequest(BaseModel):
    submission_id: str
    challenge_id: int = Field(gt=0)
    submission_type: Literal["text", "code", "json"]
    answer: str = Field(min_length=1, max_length=20000)
    config_id: str
    config_version: int = Field(gt=0)
    stages: list[EvaluationStageConfig] = Field(min_length=1)


class StageResult(BaseModel):
    stage_key: str
    evaluator_type: EvaluatorType
    status: Literal["passed", "failed", "needs_retry", "error"]
    score: float | None = Field(default=None, ge=0)
    max_score: float | None = Field(default=None, gt=0)
    feedback: str
    evidence: dict[str, Any] = Field(default_factory=dict)


class EvaluationResponse(BaseModel):
    submission_id: str
    status: Literal["accepted", "rejected", "needs_retry", "error"]
    score: float | None = Field(default=None, ge=0)
    max_score: float | None = Field(default=None, gt=0)
    feedback: str
    stage_results: list[StageResult]
    evaluator_version: str
    rubric_version: str | None = None

class JsonEvaluationRequest(BaseModel):
    answer: str = Field(min_length=1, max_length=20000)
    stage: EvaluationStageConfig

