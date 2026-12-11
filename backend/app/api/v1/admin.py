from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import DbSession, require_roles
from app.models import User
from app.schemas.admin import (
    AdminProductWrite,
    AdminUserPage,
    AdminUserRead,
    CategoryWrite,
    SalesSummary,
    StaffCreate,
)
from app.schemas.catalog import CategoryPage, CategoryRead, ProductPage, ProductRead
from app.services.admin import (
    approve_user,
    block_user,
    create_admin_product,
    create_category,
    create_staff,
    list_admin_categories,
    list_admin_products,
    list_users,
    sales_summary,
    update_admin_product,
    update_category,
)

router = APIRouter(prefix="/admin", tags=["admin"])
Admin = Annotated[User, Depends(require_roles("admin"))]


@router.get("/users", response_model=AdminUserPage)
def get_users(
    session: DbSession,
    _admin: Admin,
    role: Literal["shopper", "vendor", "driver", "warehouse", "stock_manager", "admin"]
    | None = None,
    account_status: Literal["pending", "approved", "blocked"] | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> AdminUserPage:
    return list_users(session, limit, offset, role, account_status)


@router.post("/users/{user_id}/approve", response_model=AdminUserRead)
def post_approve_user(
    user_id: UUID,
    session: DbSession,
    _admin: Admin,
) -> AdminUserRead:
    return approve_user(session, user_id)


@router.post("/users/{user_id}/block", response_model=AdminUserRead)
def post_block_user(
    user_id: UUID,
    session: DbSession,
    admin: Admin,
) -> AdminUserRead:
    return block_user(session, user_id, admin)


@router.post(
    "/staff",
    response_model=AdminUserRead,
    status_code=status.HTTP_201_CREATED,
)
def post_staff(
    request: StaffCreate,
    session: DbSession,
    _admin: Admin,
) -> AdminUserRead:
    return create_staff(session, request)


@router.get("/categories", response_model=CategoryPage)
def get_admin_categories(
    session: DbSession,
    _admin: Admin,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> CategoryPage:
    return list_admin_categories(session, limit, offset)


@router.post(
    "/categories",
    response_model=CategoryRead,
    status_code=status.HTTP_201_CREATED,
)
def post_category(
    request: CategoryWrite,
    session: DbSession,
    _admin: Admin,
) -> CategoryRead:
    return create_category(session, request)


@router.put("/categories/{category_id}", response_model=CategoryRead)
def put_category(
    category_id: UUID,
    request: CategoryWrite,
    session: DbSession,
    _admin: Admin,
) -> CategoryRead:
    return update_category(session, category_id, request)


@router.get("/products", response_model=ProductPage)
def get_admin_products(
    session: DbSession,
    _admin: Admin,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> ProductPage:
    return list_admin_products(session, limit, offset)


@router.post(
    "/products",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
)
def post_admin_product(
    request: AdminProductWrite,
    session: DbSession,
    _admin: Admin,
) -> ProductRead:
    return create_admin_product(session, request)


@router.put("/products/{product_id}", response_model=ProductRead)
def put_admin_product(
    product_id: UUID,
    request: AdminProductWrite,
    session: DbSession,
    _admin: Admin,
) -> ProductRead:
    return update_admin_product(session, product_id, request)


@router.get("/reports/sales", response_model=SalesSummary)
def get_sales_summary(session: DbSession, _admin: Admin) -> SalesSummary:
    return sales_summary(session)
