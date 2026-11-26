from app.schemas.geo import BBox, FeatureCollection


def get_buildings(bbox: BBox, min_zoom: int | None) -> FeatureCollection:
    """Return building footprints from OSM in iteration 2."""
    return FeatureCollection(features=[])


def get_roads(bbox: BBox, min_zoom: int | None) -> FeatureCollection:
    """Return road geometries from OSM in iteration 2."""
    return FeatureCollection(features=[])


def get_coverage() -> FeatureCollection:
    """Return OSM coverage polygons in iteration 2."""
    return FeatureCollection(features=[])
