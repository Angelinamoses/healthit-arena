# HealthIT Arena Evaluation Service

A separate FastAPI service for evaluating learner submissions. This initial scaffold defines the API foundation and shared evaluation contracts. It does not yet connect to Supabase or execute submitted code.

## Local setup

From the repository root:

```bash
cd evaluation-service
python -m venv .venv
```

Activate the environment:

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a local environment file:

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Start the API:

```bash
uvicorn app.main:app --reload
```

Open:

- Health check: http://127.0.0.1:8000/health
- API documentation: http://127.0.0.1:8000/docs

## Current scope

- FastAPI application and health endpoint.
- Typed evaluation request and response models.
- Evaluation-stage configuration contract.
- Evaluator registry interface.

## Not implemented yet

- Supabase connectivity or job claiming.
- Authentication between Supabase and this service.
- SQL or Python execution.
- FHIR, JSON Schema, MCQ or LLM evaluators.
- Awarding points or writing learning activity events.

Do not expose this service publicly as an evaluation endpoint until service authentication, request authorization, rate limits and worker isolation have been implemented.
