from typing import Protocol

from app.schemas import EvaluationStageConfig, StageResult


class Evaluator(Protocol):
    evaluator_type: str

    async def evaluate(
        self,
        answer: str,
        stage: EvaluationStageConfig,
    ) -> StageResult:
        ...
