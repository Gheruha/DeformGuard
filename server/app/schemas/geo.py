from typing import Literal

from pydantic import BaseModel, model_validator


class BBox(BaseModel):
    west: float
    south: float
    east: float
    north: float

    @model_validator(mode="after")
    def _validate(self):
        if not (-180 <= self.west <= 180 and -180 <= self.east <= 180):
            raise ValueError("invalid bbox")
        if not (-90 <= self.south <= 90 and -90 <= self.north <= 90):
            raise ValueError("invalid bbox")
        if not (self.west < self.east and self.south < self.north):
            raise ValueError("invalid bbox")
        return self


class Feature(BaseModel):
    type: Literal["Feature"] = "Feature"
    geometry: dict
    properties: dict


class FeatureCollection(BaseModel):
    type: Literal["FeatureCollection"] = "FeatureCollection"
    features: list[Feature] = []
