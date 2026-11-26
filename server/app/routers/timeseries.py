from datetime import date

from fastapi import APIRouter

from app.schemas.timeseries import TimeSeriesResponse
from app.services import timeseries_service

router = APIRouter(prefix="/api/v1/timeseries", tags=["timeseries"])


@router.get("/{point_id}", response_model=TimeSeriesResponse)
def timeseries(
    point_id: str,
    date_from: date | None = None,
    date_to: date | None = None,
):
    return timeseries_service.get_timeseries(point_id, date_from, date_to)


@router.get("/{point_id}/velocity", response_model=TimeSeriesResponse)
def velocity(
    point_id: str,
    date_from: date | None = None,
    date_to: date | None = None,
):
    return timeseries_service.get_velocity_series(point_id, date_from, date_to)
