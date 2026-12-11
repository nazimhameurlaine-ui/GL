from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import DbSession, require_roles
from app.models import User
from app.schemas.orders import PaymentRead
from app.schemas.workflows import (
    CashCollectionCreate,
    DeliveryPage,
    DeliveryRead,
    DriverStatusUpdate,
)
from app.services.workflows import (
    collect_cash,
    driver_deliveries,
    update_driver_delivery,
)

router = APIRouter(prefix="/driver", tags=["driver"])
Driver = Annotated[User, Depends(require_roles("driver"))]


@router.get("/deliveries", response_model=DeliveryPage)
def get_deliveries(
    session: DbSession,
    driver: Driver,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> DeliveryPage:
    return driver_deliveries(session, driver.id, limit, offset)


@router.patch("/deliveries/{delivery_id}/status", response_model=DeliveryRead)
def patch_delivery_status(
    delivery_id: UUID,
    request: DriverStatusUpdate,
    session: DbSession,
    driver: Driver,
) -> DeliveryRead:
    return update_driver_delivery(session, delivery_id, driver, request.status)


@router.post(
    "/deliveries/{delivery_id}/cash-collection",
    response_model=PaymentRead,
)
def post_cash_collection(
    delivery_id: UUID,
    request: CashCollectionCreate,
    session: DbSession,
    driver: Driver,
) -> PaymentRead:
    return collect_cash(session, delivery_id, driver, request.amount)
