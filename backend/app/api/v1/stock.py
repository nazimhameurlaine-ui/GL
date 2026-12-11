from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import DbSession, require_roles
from app.models import User
from app.schemas.stock import (
    StockAdjustmentCreate,
    StockAdjustmentRead,
    StockMovementPage,
    StockPage,
)
from app.services.stock import adjust_stock, list_movements, list_stock

router = APIRouter(prefix="/stock", tags=["stock"])
StockReader = Annotated[User, Depends(require_roles("stock_manager", "admin"))]
StockManager = Annotated[User, Depends(require_roles("stock_manager"))]


@router.get("", response_model=StockPage)
def get_stock(
    session: DbSession,
    _reader: StockReader,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    search: str | None = Query(default=None, max_length=160),
) -> StockPage:
    return list_stock(session, limit, offset, search)


@router.get("/movements", response_model=StockMovementPage)
def get_stock_movements(
    session: DbSession,
    _reader: StockReader,
    product_id: UUID | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> StockMovementPage:
    return list_movements(session, limit, offset, product_id)


@router.post("/movements", response_model=StockAdjustmentRead, status_code=201)
def post_stock_movement(
    request: StockAdjustmentCreate,
    session: DbSession,
    manager: StockManager,
) -> StockAdjustmentRead:
    return adjust_stock(session, manager, request)
