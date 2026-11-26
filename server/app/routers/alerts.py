from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException

from app.deps import bbox_dep
from app.schemas.alerts import AlertProps, AlertsResponse
from app.schemas.geo import BBox
from app.services import alert_service

router = APIRouter(prefix="/api/v1/alerts", tags=["alerts"])


@router.get("/", response_model=AlertsResponse)
def alerts(
    bbox: BBox = Depends(bbox_dep),
    since: date | None = None,
    severity: Literal["low", "medium", "high"] | None = None,
    status: Literal["open", "acked"] | None = None,
    limit: int = 100,
):
    return alert_service.get_alerts(bbox, since, severity, status, limit)


@router.get("/{alert_id}", response_model=AlertProps)
def alert(alert_id: str):
    raise HTTPException(status_code=404, detail="alert not found")
