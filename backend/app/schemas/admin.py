from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

AdminRole = Literal["warehouse", "stock_manager", "admin"]
AccountStatus = Literal["pending", "approved", "blocked"]


class AdminUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    name: str
    phone: str
    role: str
    account_status: AccountStatus


class AdminUserPage(BaseModel):
    items: list[AdminUserRead]
    total: int
    limit: int
    offset: int


class StaffCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=160)
    email: EmailStr
    phone: str = Field(default="", max_length=40)
    password: str = Field(min_length=8, max_length=128)
    role: AdminRole


class CategoryWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    slug: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=120)
    active: bool = True


class AdminProductWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vendor_id: UUID
    category_id: UUID
    name: str = Field(min_length=1, max_length=200)
    vendor_display_name: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=5000)
    image_url: str = Field(default="", max_length=1000)
    price: str = Field(pattern=r"^\d+(?:\.\d{1,2})?$", max_length=20)
    low_stock_threshold: int = Field(default=5, ge=0, le=100000)
    active: bool = True


class SalesSummary(BaseModel):
    delivered_orders: int
    gross_sales: str
    currency: str
