from datetime import date
from typing import Literal

from pydantic import BaseModel

from app.schemas.geo import Feature


class AlertProps(BaseModel):
    alert_id: str
    point_id: str
    alert_type: Literal["velocity_exceed", "acceleration", "coherence_drop"]
    severity: Literal["low", "medium", "high"]
    velocity_mm_yr: float
    first_seen: date
    status: Literal["open", "acked"] = "open"


class AlertsResponse(BaseModel):
    type: Literal["FeatureCollection"] = "FeatureCollection"
    features: list[Feature] = []
    count: int = 0
