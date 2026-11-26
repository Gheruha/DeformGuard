from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.deps import bbox_dep
from app.routers import alerts, health, layers, meta, timeseries, velocity
from app.schemas.geo import BBox

app = FastAPI(title="Landslide Monitor API", version="0.1.0")

# TODO: restrict origins for production; open for local dev only.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(meta.router)
app.include_router(velocity.router)
app.include_router(timeseries.router)
app.include_router(alerts.router)
app.include_router(layers.router)


@app.get("/api/v1/_debug/echo")
def echo(request: Request, bbox: BBox = Depends(bbox_dep)):
    return {"bbox": bbox.model_dump(), "query": dict(request.query_params)}
