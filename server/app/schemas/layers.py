from pydantic import BaseModel


class RasterUrl(BaseModel):
    url: str | None = None
