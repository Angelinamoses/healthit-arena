# Running evaluation service tests

From the `evaluation-service` directory with the virtual environment active:

```bash
python -m unittest discover -s tests -v
```

The tests cover the JSON Schema evaluator and the API route function. The API is still a local development scaffold and must not be exposed publicly until authentication and trusted configuration loading are implemented.
