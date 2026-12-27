import json
from typing import Any

from jsonschema import Draft202012Validator, SchemaError
from jsonschema.exceptions import ValidationError

from app.schemas import EvaluationStageConfig, StageResult


class JsonSchemaEvaluator:
    evaluator_type = "json_schema"

    async def evaluate(
        self,
        answer: str,
        stage: EvaluationStageConfig,
    ) -> StageResult:
        schema: Any = stage.configuration.get("schema")
        if not isinstance(schema, dict):
            return StageResult(
                stage_key=stage.stage_key,
                evaluator_type=self.evaluator_type,
                status="error",
                feedback="The challenge evaluation configuration is missing a valid JSON Schema object.",
                evidence={"configuration_error": "schema must be a JSON object"},
            )

        try:
            Draft202012Validator.check_schema(schema)
        except SchemaError as exc:
            return StageResult(
                stage_key=stage.stage_key,
                evaluator_type=self.evaluator_type,
                status="error",
                feedback="The challenge contains an invalid JSON Schema configuration.",
                evidence={"configuration_error": str(exc.message)},
            )

        try:
            instance = json.loads(answer)
        except json.JSONDecodeError as exc:
            return StageResult(
                stage_key=stage.stage_key,
                evaluator_type=self.evaluator_type,
                status="failed",
                score=0,
                max_score=100,
                feedback=f"Your answer is not valid JSON: {exc.msg}.",
                evidence={
                    "error": "invalid_json",
                    "line": exc.lineno,
                    "column": exc.colno,
                },
            )

        validator = Draft202012Validator(schema)
        errors = sorted(
            validator.iter_errors(instance),
            key=lambda error: (
                tuple(str(part) for part in error.absolute_path),
                error.message,
            ),
        )

        if errors:
            details = [
                {
                    "path": "$" + "".join(
                        f"[{part}]" if isinstance(part, int) else f".{part}"
                        for part in error.absolute_path
                    ),
                    "message": error.message,
                    "validator": error.validator,
                }
                for error in errors[:25]
            ]
            return StageResult(
                stage_key=stage.stage_key,
                evaluator_type=self.evaluator_type,
                status="failed",
                score=0,
                max_score=100,
                feedback=(
                    f"Your JSON is syntactically valid, but it failed "
                    f"{len(errors)} schema validation check(s). Review the "
                    "field paths and explanations, then try again."
                ),
                evidence={
                    "valid": False,
                    "error_count": len(errors),
                    "errors": details,
                    "errors_truncated": len(errors) > 25,
                },
            )

        return StageResult(
            stage_key=stage.stage_key,
            evaluator_type=self.evaluator_type,
            status="passed",
            score=100,
            max_score=100,
            feedback="Your JSON is valid and satisfies all configured schema constraints.",
            evidence={"valid": True, "checks_passed": True},
        )
