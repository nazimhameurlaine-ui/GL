from uuid import UUID

from fastapi import APIRouter, Query

from app.core.dependencies import DbSession
from app.schemas.catalog import CategoryPage, ProductPage, ProductRead
from app.services.catalog import get_product, list_categories, list_products

router = APIRouter(tags=["catalog"])


@router.get("/categories", response_model=CategoryPage)
def get_categories(
    session: DbSession,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> CategoryPage:
    return list_categories(session, limit, offset)


@router.get("/products", response_model=ProductPage)
def get_products(
    session: DbSession,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    search: str | None = Query(default=None, max_length=160),
    category: str | None = Query(default=None, max_length=120),
) -> ProductPage:
    return list_products(session, limit, offset, search, category)


@router.get("/products/{product_id}", response_model=ProductRead)
def get_product_by_id(product_id: UUID, session: DbSession) -> ProductRead:
    return get_product(session, product_id)
