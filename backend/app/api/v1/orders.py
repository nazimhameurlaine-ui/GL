from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query, status

from app.core.dependencies import DbSession, require_roles
from app.models import User
from app.schemas.orders import OrderCreate, OrderPage, OrderRead, PaymentRead
from app.services.orders import (
    cancel_order,
    create_order,
    get_order_for_shopper,
    list_orders,
)
from app.services.payments import start_retry_payment

router = APIRouter(prefix="/orders", tags=["orders"])
Shopper = Annotated[User, Depends(require_roles("shopper"))]


@router.post("", response_model=OrderRead, status_code=status.HTTP_201_CREATED)
def post_order(
    request: OrderCreate,
    session: DbSession,
    shopper: Shopper,
    idempotency_key: Annotated[str, Header(alias="Idempotency-Key")],
) -> OrderRead:
    order, _replayed = create_order(session, shopper, request, idempotency_key)
    return order


@router.get("", response_model=OrderPage)
def get_orders(
    session: DbSession,
    shopper: Shopper,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> OrderPage:
    return list_orders(session, shopper.id, limit, offset)


@router.get("/{order_id}", response_model=OrderRead)
def get_order(
    order_id: UUID,
    session: DbSession,
    shopper: Shopper,
) -> OrderRead:
    return get_order_for_shopper(session, shopper.id, order_id)


@router.post("/{order_id}/cancel", response_model=OrderRead)
def post_cancel(
    order_id: UUID,
    session: DbSession,
    shopper: Shopper,
) -> OrderRead:
    return cancel_order(session, shopper, order_id)


@router.post(
    "/{order_id}/payments",
    response_model=PaymentRead,
    status_code=status.HTTP_201_CREATED,
)
def post_payment_retry(
    order_id: UUID,
    session: DbSession,
    shopper: Shopper,
) -> PaymentRead:
    return start_retry_payment(session, shopper, order_id)
