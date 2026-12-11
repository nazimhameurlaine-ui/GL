from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CartLineCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: UUID
    quantity: int = Field(gt=0, le=10000)


class OrderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    items: list[CartLineCreate] = Field(min_length=1, max_length=100)
    address: str = Field(min_length=8, max_length=2000)
    payment_method: Literal["cash", "transfer", "card"]


class OrderItemRead(BaseModel):
    id: UUID
    product_id: UUID
    product_name: str
    description: str
    image: str
    quantity: int
    unit_price: str
    line_total: str


class PaymentRead(BaseModel):
    id: UUID
    method: Literal["cash", "transfer", "card"]
    status: Literal["pending", "paid", "collected", "failed", "refunded"]
    amount: str
    currency: str
    provider_reference: str | None = None


class OrderRead(BaseModel):
    id: UUID
    shopper_id: UUID
    customer: str
    address: str
    status: Literal["pending", "confirmed", "shipped", "delivered", "cancelled"]
    items: list[OrderItemRead]
    subtotal: str
    fee: str
    total: str
    currency: str
    payment: PaymentRead
    driver_id: UUID | None
    planned_date: str | None
    created_at: datetime


class OrderPage(BaseModel):
    items: list[OrderRead]
    total: int
    limit: int
    offset: int
