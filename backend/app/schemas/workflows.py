from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.orders import OrderItemRead, OrderRead


class DriverRead(BaseModel):
    id: UUID
    name: str
    available: bool


class DriverPage(BaseModel):
    items: list[DriverRead]
    total: int
    limit: int
    offset: int


class DeliveryAssignment(BaseModel):
    driver_id: UUID
    planned_date: date


class DriverStatusUpdate(BaseModel):
    status: Literal["shipped", "delivered"]


class CashCollectionCreate(BaseModel):
    amount: str = Field(pattern=r"^\d+(?:\.\d{1,2})?$", max_length=20)


class DeliveryRead(BaseModel):
    id: UUID
    order: OrderRead


class DeliveryPage(BaseModel):
    items: list[DeliveryRead]
    total: int
    limit: int
    offset: int


class VendorFulfillmentUpdate(BaseModel):
    status: Literal["ready"]


class VendorOrderRead(BaseModel):
    fulfillment_id: UUID
    order_id: UUID
    order_status: str
    fulfillment_status: str
    customer: str
    address: str
    total: str
    created_at: datetime
    items: list[OrderItemRead]


class VendorOrderPage(BaseModel):
    items: list[VendorOrderRead]
    total: int
    limit: int
    offset: int
