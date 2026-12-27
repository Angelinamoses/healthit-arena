from typing import Any

from app.schemas import EvaluationStageConfig, StageResult


class McqEvaluator:
    evaluator_type = "mcq"

    async def evaluate(
        self,
        answer: str,
        stage: EvaluationStageConfig,
    ) -> StageResult:
        configuration = stage.configuration
        questions = configuration.get("questions")

        config_error = self._validate_configuration(questions)
        if config_error:
            return StageResult(
                stage_key=stage.stage_key,
                evaluator_type=self.evaluator_type,
                status="error",
                feedback="The challenge contains an invalid MCQ evaluation configuration.",
                evidence={"configuration_error": config_error},
            )

        pass_percentage = configuration.get("pass_percentage", 100)
        if (
            isinstance(pass_percentage, bool)
            or not isinstance(pass_percentage, (int, float))
            or not 0 <= pass_percentage <= 100
        ):
            return StageResult(
                stage_key=stage.stage_key,
                evaluator_type=self.evaluator_type,
                status="error",
                feedback="The challenge contains an invalid MCQ pass percentage.",
                evidence={"configuration_error": "pass_percentage must be between 0 and 100"},
            )

        try:
            submitted_answers = self._parse_answer(answer)
        except ValueError as exc:
            return StageResult(
                stage_key=stage.stage_key,
                evaluator_type=self.evaluator_type,
                status="failed",
                score=0,
                max_score=100,
                feedback=str(exc),
                evidence={"error": "invalid_answer_format"},
            )

        question_results: list[dict[str, Any]] = []
        total_weight = sum(float(question.get("points", 1)) for question in questions)
        earned_weight = 0.0
        unknown_question_ids = sorted(set(submitted_answers) - {
            question["id"] for question in questions
        })

        for question in questions:
            question_id = question["id"]
            question_type = question.get("type", "single")
            correct_ids = set(question["correct_option_ids"])
            selected_ids = set(submitted_answers.get(question_id, []))
            question_points = float(question.get("points", 1))

            if question_type == "single":
                fraction = 1.0 if selected_ids == correct_ids else 0.0
            else:
                correct_selected = len(selected_ids & correct_ids)
                incorrect_selected = len(selected_ids - correct_ids)
                fraction = max(
                    0.0,
                    (correct_selected - incorrect_selected) / len(correct_ids),
                )
                fraction = min(1.0, fraction)

            awarded = question_points * fraction
            earned_weight += awarded
            is_correct = selected_ids == correct_ids
            explanation = question.get(
                "explanation",
                "Review the question and the relevant learning material.",
            )
            question_results.append(
                {
                    "question_id": question_id,
                    "status": "correct" if is_correct else "incorrect",
                    "is_correct": is_correct,
                    "selected_option_ids": sorted(selected_ids),
                    "points_awarded": round(awarded, 2),
                    "max_points": question_points,
                    "explanation": explanation,
                }
            )

        score = round((earned_weight / total_weight) * 100, 2)
        max_score = 100.0
        passed = score >= float(pass_percentage)
        feedback = (
            f"You answered {sum(1 for item in question_results if item['is_correct'])} "
            f"of {len(questions)} question(s) completely correctly. "
            f"Your score is {score:.2f}%."
        )
        if unknown_question_ids:
            feedback += (
                f" {len(unknown_question_ids)} unknown question ID(s) were ignored."
            )

        return StageResult(
            stage_key=stage.stage_key,
            evaluator_type=self.evaluator_type,
            status="passed" if passed else "failed",
            score=score,
            max_score=max_score,
            feedback=feedback,
            evidence={
                "question_count": len(questions),
                "fully_correct_count": sum(
                    1 for item in question_results if item["is_correct"]
                ),
                "question_results": question_results,
                "unknown_question_ids": unknown_question_ids,
                "scoring": "weighted; multi-select partial credit subtracts for incorrect selections",
            },
        )

    @staticmethod
    def _parse_answer(answer: str) -> dict[str, list[str]]:
        import json

        try:
            payload = json.loads(answer)
        except json.JSONDecodeError as exc:
            raise ValueError(
                "Your answer must be valid JSON mapping question IDs to option IDs."
            ) from exc

        if not isinstance(payload, dict):
            raise ValueError(
                "Your answer must be a JSON object mapping question IDs to option IDs."
            )

        parsed: dict[str, list[str]] = {}
        for question_id, selected in payload.items():
            if not isinstance(question_id, str):
                raise ValueError("Every question ID must be a string.")
            if isinstance(selected, str):
                selected_ids = [selected]
            elif (
                isinstance(selected, list)
                and all(isinstance(option_id, str) for option_id in selected)
            ):
                selected_ids = selected
            else:
                raise ValueError(
                    "Each answer must be an option ID or a list of option IDs."
                )
            if len(selected_ids) != len(set(selected_ids)):
                raise ValueError(
                    f"Question {question_id} contains duplicate selected option IDs."
                )
            parsed[question_id] = selected_ids
        return parsed

    @staticmethod
    def _validate_configuration(questions: Any) -> str | None:
        if not isinstance(questions, list) or not questions:
            return "configuration.questions must be a non-empty array"

        question_ids: set[str] = set()
        total_points = 0.0

        for index, question in enumerate(questions):
            prefix = f"questions[{index}]"
            if not isinstance(question, dict):
                return f"{prefix} must be an object"

            question_id = question.get("id")
            if not isinstance(question_id, str) or not question_id.strip():
                return f"{prefix}.id must be a non-empty string"
            if question_id in question_ids:
                return f"duplicate question ID: {question_id}"
            question_ids.add(question_id)

            question_type = question.get("type", "single")
            if question_type not in {"single", "multiple"}:
                return f"{prefix}.type must be 'single' or 'multiple'"

            options = question.get("options")
            if not isinstance(options, list) or len(options) < 2:
                return f"{prefix}.options must contain at least two options"

            option_ids: set[str] = set()
            for option in options:
                if not isinstance(option, dict):
                    return f"{prefix}.options entries must be objects"
                option_id = option.get("id")
                if not isinstance(option_id, str) or not option_id.strip():
                    return f"{prefix}.options entries need a non-empty string id"
                if option_id in option_ids:
                    return f"{prefix} contains duplicate option ID: {option_id}"
                option_ids.add(option_id)

            correct_ids = question.get("correct_option_ids")
            if (
                not isinstance(correct_ids, list)
                or not correct_ids
                or not all(isinstance(item, str) for item in correct_ids)
            ):
                return f"{prefix}.correct_option_ids must be a non-empty string array"
            if len(correct_ids) != len(set(correct_ids)):
                return f"{prefix}.correct_option_ids contains duplicates"
            if not set(correct_ids).issubset(option_ids):
                return f"{prefix}.correct_option_ids references an unknown option"
            if question_type == "single" and len(correct_ids) != 1:
                return f"{prefix} single-choice questions need exactly one correct option"

            points = question.get("points", 1)
            if (
                isinstance(points, bool)
                or not isinstance(points, (int, float))
                or points <= 0
            ):
                return f"{prefix}.points must be a positive number"
            total_points += float(points)

        if total_points <= 0:
            return "the total question points must be greater than zero"
        return None
