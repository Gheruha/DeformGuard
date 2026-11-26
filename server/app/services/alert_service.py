from datetime import date
from typing import Literal

from app.schemas.alerts import AlertsResponse
from app.schemas.geo import BBox


def get_alerts(
    bbox: BBox,
    since: date | None,
    severity: Literal["low", "medium", "high"] | None,
    status: Literal["open", "acked"] | None,
    limit: int,
) -> AlertsResponse:
    """Return alerts within the bbox in iteration 2."""
    return AlertsResponse()
