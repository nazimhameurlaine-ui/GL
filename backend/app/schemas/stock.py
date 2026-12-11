from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class StockAdjustmentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: UUID
    quantity_delta: int = Field(ge=-1_000_000, le=1_000_000)
    reason: str = Field(min_length=1, max_length=200)

    @field_validator("quantity_delta")
    @classmethod
    def quantity_must_not_be_zero(cls, value: int) -> int:
        if value == 0:
            raise ValueError("quantity_delta cannot be zero")
        return value


class StockLevelRead(BaseModel):
    product_id: UUID
    product_name: str
    category_name: str
    on_hand: int
    reserved: int
    available: int
    low_stock_threshold: int


class StockPage(BaseModel):
    items: list[StockLevelRead]
    total: int
    limit: int
    offset: int


class StockMovementRead(BaseModel):
    id: UUID
    product_id: UUID
    product_name: str
    changed_by: UUID | None
    author: str
    quantity_delta: int
    reason: str
    order_id: UUID | None
    created_at: datetime


class StockMovementPage(BaseModel):
    items: list[StockMovementRead]
    total: int
    limit: int
    offset: int


class StockAdjustmentRead(BaseModel):
    movement: StockMovementRead
    inventory: StockLevelRead
