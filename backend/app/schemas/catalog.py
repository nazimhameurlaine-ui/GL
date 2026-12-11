from uuid import UUID

from pydantic import BaseModel, ConfigDict


class CategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    active: bool


class CategoryPage(BaseModel):
    items: list[CategoryRead]
    total: int
    limit: int
    offset: int


class ProductRead(BaseModel):
    id: UUID
    name: str
    vendor: str
    category_id: UUID
    category_slug: str
    category_name: str
    price: str
    currency: str
    stock: int
    available: int
    low_stock: int
    image: str
    description: str
    active: bool


class ProductPage(BaseModel):
    items: list[ProductRead]
    total: int
    limit: int
    offset: int
