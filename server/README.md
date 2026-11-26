# Landslide Monitor API

FastAPI skeleton for the landslide monitoring dashboard. Iteration 1 is
contract-only: every endpoint returns an empty but correctly shaped response.
Business logic lives in stub services under `app/services/` to be implemented in
iteration 2.

## Run

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload
```

- Interactive docs: http://localhost:8000/docs
- CORS is open to all origins for local development only.

## Try it

```bash
curl http://localhost:8000/health
curl "http://localhost:8000/api/v1/velocity/points?bbox=18,42,20,44"
curl "http://localhost:8000/api/v1/_debug/echo?bbox=18,42,20,44&foo=bar"
```

All endpoints return empty shapes in iteration 1; detail endpoints
(`/velocity/points/{point_id}`, `/alerts/{alert_id}`) return 404 until data
exists.
