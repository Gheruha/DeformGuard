from fastapi import APIRouter

from app.schemas.meta import DataFreshness, DateRange, Region
from app.services import meta_service

router = APIRouter(prefix="/api/v1/meta", tags=["meta"])


@router.get("/regions", response_model=list[Region])
def regions():
    return meta_service.get_regions()


@router.get("/date-range", response_model=DateRange)
def date_range():
    return meta_service.get_date_range()


@router.get("/data-freshness", response_model=DataFreshness)
def data_freshness():
    return meta_service.get_data_freshness()
