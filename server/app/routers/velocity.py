from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException

from app.deps import bbox_dep
from app.schemas.geo import BBox, FeatureCollection
from app.schemas.layers import RasterUrl
from app.schemas.velocity import VelocityPointProps
from app.services import velocity_service

router = APIRouter(prefix="/api/v1/velocity", tags=["velocity"])


@router.get("/points", response_model=FeatureCollection)
def points(
    bbox: BBox = Depends(bbox_dep),
    date_from: date | None = None,
    date_to: date | None = None,
    min_coherence: float | None = None,
    orbit: Literal["asc", "desc"] | None = None,
):
    return velocity_service.get_points(
        bbox, date_from, date_to, min_coherence, orbit
    )


@router.get("/points/{point_id}", response_model=VelocityPointProps)
def point(point_id: str):
    raise HTTPException(status_code=404, detail="point not found")


@router.get("/raster", response_model=RasterUrl)
def raster(
    bbox: BBox = Depends(bbox_dep),
    date_from: date | None = None,
    date_to: date | None = None,
):
    return velocity_service.get_raster(bbox, date_from, date_to)
