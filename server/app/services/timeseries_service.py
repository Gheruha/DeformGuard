from datetime import date

from app.schemas.timeseries import TimeSeriesResponse


def get_timeseries(
    point_id: str, date_from: date | None, date_to: date | None
) -> TimeSeriesResponse:
    """Return displacement time series for a point in iteration 2."""
    return TimeSeriesResponse(point_id=point_id)


def get_velocity_series(
    point_id: str, date_from: date | None, date_to: date | None
) -> TimeSeriesResponse:
    """Return velocity time series for a point in iteration 2."""
    return TimeSeriesResponse(point_id=point_id)
