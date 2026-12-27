# Evaluation stages

## JSON Schema evaluator

The JSON Schema evaluator validates learner-provided JSON against a challenge-owned JSON Schema.

A stage configuration uses this shape:

    {
      "schema": {
        "type": "object",
        "required": ["resourceType", "active"],
        "properties": {
          "resourceType": { "const": "Patient" },
          "active": { "type": "boolean" }
        },
        "additionalProperties": false
      }
    }

The schema is trusted challenge configuration, not learner input. Do not allow learners to supply or modify the schema used to grade their own submissions.

The evaluator reports syntactic JSON errors separately from schema violations. It returns an error status for invalid server-side challenge configuration rather than incorrectly rejecting the learner.

## MCQ evaluator

The MCQ evaluator accepts a JSON object mapping question IDs to selected option IDs. Single-choice answers use a string; multiple-choice answers use an array of strings.

Example trusted stage configuration:

    {
      "pass_percentage": 60,
      "questions": [
        {
          "id": "q1",
          "type": "single",
          "points": 2,
          "options": [
            { "id": "a", "text": "Option A" },
            { "id": "b", "text": "Option B" }
          ],
          "correct_option_ids": ["b"],
          "explanation": "Option B is correct because ..."
        },
        {
          "id": "q2",
          "type": "multiple",
          "points": 3,
          "options": [
            { "id": "a", "text": "Option A" },
            { "id": "b", "text": "Option B" },
            { "id": "c", "text": "Option C" }
          ],
          "correct_option_ids": ["a", "c"],
          "explanation": "Options A and C are correct because ..."
        }
      ]
    }

Example learner answer:

    {
      "q1": "b",
      "q2": ["a", "c"]
    }

Question points are weighted. Single-choice questions receive credit only for an exact match. Multiple-choice questions support partial credit: the number of correct selections minus incorrect selections is divided by the number of correct options, with the result clamped between zero and one. The final stage score is normalized to 0–100.

The optional pass_percentage defaults to 100. Explanations are returned after evaluation. Correct option IDs are not included in the evaluation response.

All question text, options, correct_option_ids, points and explanations must come from trusted challenge configuration. Never accept an answer key or grading configuration from the learner. Validate and authorize configuration changes on the trusted backend.
