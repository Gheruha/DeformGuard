from fastapi import APIRouter, Depends

from app.deps import bbox_dep
from app.schemas.geo import BBox, FeatureCollection
from app.services import osm_service

router = APIRouter(prefix="/api/v1/layers", tags=["layers"])


@router.get("/buildings", response_model=FeatureCollection)
def buildings(bbox: BBox = Depends(bbox_dep), min_zoom: int | None = None):
    return osm_service.get_buildings(bbox, min_zoom)


@router.get("/roads", response_model=FeatureCollection)
def roads(bbox: BBox = Depends(bbox_dep), min_zoom: int | None = None):
    return osm_service.get_roads(bbox, min_zoom)


@router.get("/coverage", response_model=FeatureCollection)
def coverage():
    return osm_service.get_coverage()
