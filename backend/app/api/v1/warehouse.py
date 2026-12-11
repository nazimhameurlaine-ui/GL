from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import DbSession, require_roles
from app.models import User
from app.schemas.orders import OrderPage, OrderRead
from app.schemas.workflows import DeliveryAssignment, DeliveryRead, DriverPage
from app.services.orders import _order_read
from app.services.workflows import (
    assign_delivery,
    available_drivers,
    transition_order,
    warehouse_orders,
)

router = APIRouter(tags=["warehouse"])
Warehouse = Annotated[User, Depends(require_roles("warehouse"))]


@router.get("/warehouse/orders", response_model=OrderPage)
def get_warehouse_orders(
    session: DbSession,
    _staff: Warehouse,
    status: Literal["pending", "confirmed", "shipped", "delivered", "cancelled"]
    | None = None,
    order_date: Annotated[date | None, Query(alias="date")] = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> OrderPage:
    return warehouse_orders(session, limit, offset, status, order_date)


@router.get("/warehouse/drivers", response_model=DriverPage)
def get_available_drivers(
    session: DbSession,
    _staff: Warehouse,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> DriverPage:
    return available_drivers(session, limit, offset)


@router.post("/warehouse/orders/{order_id}/confirm", response_model=OrderRead)
def confirm_order(
    order_id: UUID,
    session: DbSession,
    staff: Warehouse,
) -> OrderRead:
    order = transition_order(session, order_id, staff, "confirmed")
    return _order_read(session, order)


@router.post("/warehouse/orders/{order_id}/cancel", response_model=OrderRead)
def cancel_warehouse_order(
    order_id: UUID,
    session: DbSession,
    staff: Warehouse,
) -> OrderRead:
    order = transition_order(session, order_id, staff, "cancelled")
    return _order_read(session, order)


@router.put("/orders/{order_id}/delivery", response_model=DeliveryRead)
def put_delivery(
    order_id: UUID,
    assignment: DeliveryAssignment,
    session: DbSession,
    _staff: Warehouse,
) -> DeliveryRead:
    return assign_delivery(session, order_id, assignment)
