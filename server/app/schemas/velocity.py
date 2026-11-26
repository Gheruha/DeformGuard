from datetime import date
from typing import Literal

from pydantic import BaseModel


class VelocityPointProps(BaseModel):
    point_id: str
    velocity_mm_yr: float
    coherence: float
    orbit: Literal["asc", "desc"]
    last_observed: date
