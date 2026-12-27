# JSON Schema evaluator

The first evaluator validates learner-provided JSON against a challenge-owned JSON Schema.

A stage configuration uses this shape:

```json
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
```

The schema is trusted challenge configuration, not learner input. Do not allow learners to supply or modify the schema used to grade their own submissions.

The evaluator reports syntactic JSON errors separately from schema violations. It returns an error status for invalid server-side challenge configuration rather than incorrectly rejecting the learner.
