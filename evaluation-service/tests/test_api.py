import unittest

from app.schemas import JsonEvaluationRequest, EvaluationStageConfig


class EvaluationApiTests(unittest.IsolatedAsyncioTestCase):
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

    async def test_mcq_evaluation_endpoint_returns_pass_result(self) -> None:
        from app.main import evaluate_mcq

        request = JsonEvaluationRequest(
            answer='{"q1":"b","q2":["a","c"]}',
            stage=EvaluationStageConfig(
                stage_key="healthcare_basics",
                display_name="Healthcare basics quiz",
                evaluator_type="mcq",
                stage_order=1,
                weight=100,
                configuration={
                    "questions": [
                        {
                            "id": "q1",
                            "type": "single",
                            "options": [
                                {"id": "a", "text": "Option A"},
                                {"id": "b", "text": "Option B"},
                            ],
                            "correct_option_ids": ["b"],
                        },
                        {
                            "id": "q2",
                            "type": "multiple",
                            "options": [
                                {"id": "a", "text": "Option A"},
                                {"id": "b", "text": "Option B"},
                                {"id": "c", "text": "Option C"},
                            ],
                            "correct_option_ids": ["a", "c"],
                        },
                    ]
                },
            ),
        )
        result = await evaluate_mcq(request)
        self.assertEqual(result.status, "passed")
        self.assertEqual(result.score, 100)

    async def test_supported_evaluator_registry_includes_mcq(self) -> None:
        from app.main import list_evaluators

        result = await list_evaluators()
        self.assertIn("json_schema", result["supported_evaluators"])
        self.assertIn("mcq", result["supported_evaluators"])


if __name__ == "__main__":
    unittest.main()
