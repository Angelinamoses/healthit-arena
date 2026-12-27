import unittest

from app.evaluators.json_schema import JsonSchemaEvaluator
from app.schemas import EvaluationStageConfig


class JsonSchemaEvaluatorTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.evaluator = JsonSchemaEvaluator()
        self.stage = EvaluationStageConfig(
            stage_key="patient_resource",
            display_name="Patient resource structure",
            evaluator_type="json_schema",
            stage_order=1,
            weight=100,
            configuration={
                "schema": {
                    "type": "object",
                    "required": ["resourceType", "active"],
                    "properties": {
                        "resourceType": {"const": "Patient"},
                        "active": {"type": "boolean"},
                    },
                    "additionalProperties": False,
                }
            },
        )

    async def test_accepts_valid_json_matching_schema(self) -> None:
        result = await self.evaluator.evaluate(
            '{"resourceType":"Patient","active":true}',
            self.stage,
        )
        self.assertEqual(result.status, "passed")
        self.assertEqual(result.score, 100)

    async def test_rejects_invalid_json_syntax(self) -> None:
        result = await self.evaluator.evaluate(
            '{"resourceType":',
            self.stage,
        )
        self.assertEqual(result.status, "failed")
        self.assertEqual(result.evidence["error"], "invalid_json")

    async def test_rejects_json_that_violates_schema(self) -> None:
        result = await self.evaluator.evaluate(
            '{"resourceType":"Observation","active":"yes"}',
            self.stage,
        )
        self.assertEqual(result.status, "failed")
        self.assertGreater(result.evidence["error_count"], 0)

    async def test_reports_missing_schema_configuration(self) -> None:
        stage = self.stage.model_copy(update={"configuration": {}})
        result = await self.evaluator.evaluate("{}", stage)
        self.assertEqual(result.status, "error")


if __name__ == "__main__":
    unittest.main()
