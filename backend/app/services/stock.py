from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.errors import api_error
from app.db.session import begin_immediate
from app.models import Category, Inventory, Product, StockMovement, User
from app.schemas.stock import (
    StockAdjustmentCreate,
    StockAdjustmentRead,
    StockLevelRead,
    StockMovementPage,
    StockMovementRead,
    StockPage,
)


def _stock_level(
    product: Product,
    category: Category,
    inventory: Inventory,
) -> StockLevelRead:
    return StockLevelRead(
        product_id=product.id,
        product_name=product.name,
        category_name=category.name,
        on_hand=inventory.on_hand,
        reserved=inventory.reserved,
        available=inventory.on_hand - inventory.reserved,
        low_stock_threshold=product.low_stock_threshold,
    )


def list_stock(
    session: Session,
    limit: int,
    offset: int,
    search: str | None,
) -> StockPage:
    filters = []
    if search:
        filters.append(Product.name.ilike(f"%{search.strip()}%"))
    query = (
        select(Product, Category, Inventory)
        .join(Category, Product.category_id == Category.id)
        .join(Inventory, Product.id == Inventory.product_id)
        .where(*filters)
    )
    rows = session.execute(
        query.order_by(Product.name, Product.id).limit(limit).offset(offset)
    ).all()
    total = session.scalar(
        select(func.count())
        .select_from(Product)
        .join(Inventory, Product.id == Inventory.product_id)
        .where(*filters)
    )
    return StockPage(
        items=[
            _stock_level(product, category, inventory)
            for product, category, inventory in rows
        ],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def list_movements(
    session: Session,
    limit: int,
    offset: int,
    product_id: UUID | None,
) -> StockMovementPage:
    filters = []
    if product_id is not None:
        filters.append(StockMovement.product_id == product_id)
    query = (
        select(StockMovement, Product, User)
        .join(Product, StockMovement.product_id == Product.id)
        .outerjoin(User, StockMovement.changed_by == User.id)
        .where(*filters)
    )
    rows = session.execute(
        query.order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    total = session.scalar(
        select(func.count()).select_from(StockMovement).where(*filters)
    )
    return StockMovementPage(
        items=[
            StockMovementRead(
                id=movement.id,
                product_id=product.id,
                product_name=product.name,
                changed_by=movement.changed_by,
                author=user.name if user is not None else "Système",
                quantity_delta=movement.quantity_delta,
                reason=movement.reason,
                order_id=movement.order_id,
                created_at=movement.created_at,
            )
            for movement, product, user in rows
        ],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def adjust_stock(
    session: Session,
    actor: User,
    request: StockAdjustmentCreate,
) -> StockAdjustmentRead:
    if not request.reason.strip():
        raise api_error(422, "invalid_reason", "A stock movement reason is required.")
    begin_immediate(session)
    product = session.get(Product, request.product_id)
    inventory = session.get(Inventory, request.product_id)
    if product is None or inventory is None:
        session.rollback()
        raise api_error(404, "not_found", "Product inventory not found.")
    category = session.get(Category, product.category_id)
    now = datetime.now(UTC)
    result = session.execute(
        update(Inventory)
        .where(
            Inventory.product_id == product.id,
            Inventory.on_hand + request.quantity_delta >= Inventory.reserved,
            Inventory.on_hand + request.quantity_delta >= 0,
        )
        .values(
            on_hand=Inventory.on_hand + request.quantity_delta,
            updated_at=now,
        )
    )
    if result.rowcount != 1:
        session.rollback()
        raise api_error(
            409,
            "insufficient_unreserved_stock",
            "The adjustment cannot reduce on-hand stock below reserved stock.",
        )
    movement = StockMovement(
        product_id=product.id,
        changed_by=actor.id,
        quantity_delta=request.quantity_delta,
        reason=request.reason.strip(),
    )
    session.add(movement)
    session.commit()
    session.refresh(inventory)
    session.refresh(movement)
    category = session.get(Category, product.category_id)
    return StockAdjustmentRead(
        movement=StockMovementRead(
            id=movement.id,
            product_id=product.id,
            product_name=product.name,
            changed_by=actor.id,
            author=actor.name,
            quantity_delta=movement.quantity_delta,
            reason=movement.reason,
            order_id=movement.order_id,
            created_at=movement.created_at,
        ),
        inventory=_stock_level(product, category, inventory),
    )
