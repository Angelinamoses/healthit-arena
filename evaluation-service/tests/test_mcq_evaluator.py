import unittest

from app.evaluators.mcq import McqEvaluator
from app.schemas import EvaluationStageConfig


class McqEvaluatorTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.evaluator = McqEvaluator()
        self.stage = EvaluationStageConfig(
            stage_key="healthcare_basics",
            display_name="Healthcare basics quiz",
            evaluator_type="mcq",
            stage_order=1,
            weight=100,
            configuration={
                "pass_percentage": 60,
                "questions": [
                    {
                        "id": "q1",
                        "type": "single",
                        "points": 2,
                        "options": [
                            {"id": "a", "text": "Option A"},
                            {"id": "b", "text": "Option B"},
                        ],
                        "correct_option_ids": ["b"],
                        "explanation": "B is the correct answer.",
                    },
                    {
                        "id": "q2",
                        "type": "multiple",
                        "points": 3,
                        "options": [
                            {"id": "a", "text": "Option A"},
                            {"id": "b", "text": "Option B"},
                            {"id": "c", "text": "Option C"},
                        ],
                        "correct_option_ids": ["a", "c"],
                        "explanation": "A and C are correct.",
                    },
                ],
            },
        )

    async def test_awards_full_score_for_correct_answers(self) -> None:
        result = await self.evaluator.evaluate(
            '{"q1":"b","q2":["a","c"]}',
            self.stage,
        )
        self.assertEqual(result.status, "passed")
        self.assertEqual(result.score, 100)
        self.assertEqual(result.max_score, 100)
        self.assertEqual(result.evidence["fully_correct_count"], 2)

    async def test_supports_partial_credit_for_multiple_choice(self) -> None:
        result = await self.evaluator.evaluate(
            '{"q1":"b","q2":["a"]}',
            self.stage,
        )
        self.assertEqual(result.status, "passed")
        self.assertEqual(result.score, 70)
        self.assertEqual(
            result.evidence["question_results"][1]["points_awarded"],
            1.5,
        )

    async def test_penalizes_incorrect_multiple_choice_selections(self) -> None:
        result = await self.evaluator.evaluate(
            '{"q1":"b","q2":["a","b","c"]}',
            self.stage,
        )
        self.assertEqual(result.score, 70)
        self.assertEqual(
            result.evidence["question_results"][1]["points_awarded"],
            1.5,
        )

    async def test_rejects_invalid_json_answer(self) -> None:
        result = await self.evaluator.evaluate("{", self.stage)
        self.assertEqual(result.status, "failed")
        self.assertEqual(result.evidence["error"], "invalid_answer_format")

    async def test_reports_invalid_question_configuration(self) -> None:
        stage = self.stage.model_copy(update={"configuration": {"questions": []}})
        result = await self.evaluator.evaluate('{"q1":"b"}', stage)
        self.assertEqual(result.status, "error")
        self.assertIn("configuration_error", result.evidence)

    async def test_rejects_multiple_correct_answers_for_single_choice(self) -> None:
        config = self.stage.model_copy(deep=True)
        config.configuration["questions"][0]["correct_option_ids"] = ["a", "b"]
        result = await self.evaluator.evaluate('{"q1":"a","q2":["a","c"]}', config)
        self.assertEqual(result.status, "error")


if __name__ == "__main__":
    unittest.main()
