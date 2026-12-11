from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import DbSession, require_roles
from app.models import User
from app.schemas.catalog import ProductPage, ProductRead
from app.schemas.vendor import VendorProductWrite
from app.schemas.workflows import (
    VendorFulfillmentUpdate,
    VendorOrderPage,
    VendorOrderRead,
)
from app.services.vendor_products import (
    create_vendor_product,
    list_vendor_products,
    update_vendor_product,
)
from app.services.workflows import mark_vendor_fulfillment_ready, vendor_orders

router = APIRouter(prefix="/vendor", tags=["vendor"])
Vendor = Annotated[User, Depends(require_roles("vendor"))]


@router.get("/orders", response_model=VendorOrderPage)
def get_vendor_orders(
    session: DbSession,
    vendor: Vendor,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> VendorOrderPage:
    return vendor_orders(session, vendor.id, limit, offset)


@router.patch("/fulfillments/{fulfillment_id}", response_model=VendorOrderRead)
def patch_fulfillment(
    fulfillment_id: UUID,
    _request: VendorFulfillmentUpdate,
    session: DbSession,
    vendor: Vendor,
) -> VendorOrderRead:
    return mark_vendor_fulfillment_ready(session, vendor.id, fulfillment_id)


@router.get("/products", response_model=ProductPage)
def get_vendor_products(
    session: DbSession,
    vendor: Vendor,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> ProductPage:
    return list_vendor_products(session, vendor.id, limit, offset)


@router.post(
    "/products",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
)
def post_vendor_product(
    request: VendorProductWrite,
    session: DbSession,
    vendor: Vendor,
) -> ProductRead:
    return create_vendor_product(session, vendor, request)


@router.put("/products/{product_id}", response_model=ProductRead)
def put_vendor_product(
    product_id: UUID,
    request: VendorProductWrite,
    session: DbSession,
    vendor: Vendor,
) -> ProductRead:
    return update_vendor_product(session, vendor, product_id, request)
