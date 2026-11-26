from datetime import date

from pydantic import BaseModel


class TimeSeriesPoint(BaseModel):
    date: date
    displacement_mm: float
    coherence: float | None = None


class TimeSeriesResponse(BaseModel):
    point_id: str
    series: list[TimeSeriesPoint] = []
