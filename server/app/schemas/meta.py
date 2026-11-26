from datetime import date, datetime

from pydantic import BaseModel

from app.schemas.geo import BBox


class Region(BaseModel):
    id: str
    name: str
    bbox: BBox


class DateRange(BaseModel):
    min_date: date | None = None
    max_date: date | None = None


class DataFreshness(BaseModel):
    last_ingest: datetime | None = None
    point_count: int = 0
