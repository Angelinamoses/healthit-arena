import unittest

from app.main import app
from app.schemas import JsonEvaluationRequest, EvaluationStageConfig


class JsonEvaluationApiTests(unittest.IsolatedAsyncioTestCase):
    async def test_json_evaluation_endpoint_returns_pass_result(self) -> None:
        from app.main import evaluate_json

        request = JsonEvaluationRequest(
            answer='{"resourceType":"Patient","active":true}',
            stage=EvaluationStageConfig(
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
                    }
                },
            ),
        )
        result = await evaluate_json(request)
        self.assertEqual(result.status, "passed")

    async def test_supported_evaluator_registry_is_exposed(self) -> None:
        from app.main import list_evaluators

        result = await list_evaluators()
        self.assertIn("json_schema", result["supported_evaluators"])


if __name__ == "__main__":
    unittest.main()
