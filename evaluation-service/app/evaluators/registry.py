from app.evaluators.base import Evaluator
from app.schemas import EvaluatorType
from app.evaluators.json_schema import JsonSchemaEvaluator
from app.evaluators.mcq import McqEvaluator


class EvaluatorRegistry:
    """Maps configured evaluator types to trusted evaluator implementations."""

    def __init__(self) -> None:
        self._evaluators: dict[EvaluatorType, Evaluator] = {}

    def register(self, evaluator: Evaluator) -> None:
        evaluator_type = evaluator.evaluator_type
        if evaluator_type in self._evaluators:
            raise ValueError(f"Evaluator already registered: {evaluator_type}")
        self._evaluators[evaluator_type] = evaluator

    def get(self, evaluator_type: EvaluatorType) -> Evaluator:
        try:
            return self._evaluators[evaluator_type]
        except KeyError as exc:
            raise LookupError(
                f"No evaluator registered for type: {evaluator_type}"
            ) from exc

    def supported_types(self) -> list[str]:
        return sorted(self._evaluators.keys())


def build_default_registry() -> EvaluatorRegistry:
    registry = EvaluatorRegistry()
    registry.register(JsonSchemaEvaluator())
    registry.register(McqEvaluator())
    return registry
