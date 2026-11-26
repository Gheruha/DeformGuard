from fastapi import HTTPException, Query

from app.schemas.geo import BBox


def bbox_dep(bbox: str = Query(...)) -> BBox:
    try:
        west, south, east, north = (float(v) for v in bbox.split(","))
        return BBox(west=west, south=south, east=east, north=north)
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail="invalid bbox")
