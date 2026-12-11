from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class VendorProductWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category_id: UUID
    name: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    image_url: str = Field(default="", max_length=1000)
    price: str = Field(pattern=r"^\d+(?:\.\d{1,2})?$", max_length=20)
    low_stock_threshold: int = Field(default=5, ge=0, le=100000)
    active: bool = True
