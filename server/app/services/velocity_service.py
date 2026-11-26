from datetime import date
from typing import Literal

from app.schemas.geo import BBox, FeatureCollection
from app.schemas.layers import RasterUrl


def get_points(
    bbox: BBox,
    date_from: date | None,
    date_to: date | None,
    min_coherence: float | None,
    orbit: Literal["asc", "desc"] | None,
) -> FeatureCollection:
    """Return velocity points within the bbox in iteration 2."""
    return FeatureCollection(features=[])


def get_raster(
    bbox: BBox, date_from: date | None, date_to: date | None
) -> RasterUrl:
    """Return a velocity raster URL in iteration 2."""
    return RasterUrl()
