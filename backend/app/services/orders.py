import hashlib
import json
from collections import defaultdict
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import api_error
from app.db.session import begin_immediate
from app.models import (
    Category,
    Delivery,
    Inventory,
    InventoryReservation,
    Order,
    OrderItem,
    OrderStatusHistory,
    Payment,
    Product,
    User,
    VendorFulfillment,
)
from app.schemas.money import format_minor_units
from app.schemas.orders import (
    OrderCreate,
    OrderItemRead,
    OrderPage,
    OrderRead,
    PaymentRead,
)

ALLOWED_TRANSITIONS = {
    ("pending", "confirmed"),
    ("confirmed", "shipped"),
    ("shipped", "delivered"),
    ("pending", "cancelled"),
    ("confirmed", "cancelled"),
}


def _normalized_lines(request: OrderCreate) -> list[tuple[UUID, int]]:
    quantities: defaultdict[UUID, int] = defaultdict(int)
    for line in request.items:
        quantities[line.product_id] += line.quantity
        if quantities[line.product_id] > 10000:
            raise api_error(
                422, "invalid_cart", "Combined product quantity is too large."
            )
    return sorted(quantities.items(), key=lambda item: str(item[0]))


def _request_hash(request: OrderCreate, lines: list[tuple[UUID, int]]) -> str:
    canonical = {
        "items": [(str(product_id), quantity) for product_id, quantity in lines],
        "address": request.address.strip(),
        "payment_method": request.payment_method,
    }
    return hashlib.sha256(
        json.dumps(canonical, ensure_ascii=False, separators=(",", ":")).encode()
    ).hexdigest()


def _payment_for_order(session: Session, order_id: UUID) -> Payment | None:
    return session.scalar(
        select(Payment)
        .where(Payment.order_id == order_id)
        .order_by(Payment.created_at.desc(), Payment.id.desc())
    )


def _order_read(session: Session, order: Order) -> OrderRead:
    items = list(
        session.scalars(
            select(OrderItem)
            .where(OrderItem.order_id == order.id)
            .order_by(OrderItem.id)
        )
    )
    payments = list(
        session.scalars(
            select(Payment)
            .where(Payment.order_id == order.id)
            .order_by(Payment.created_at.desc(), Payment.id.desc())
        )
    )
    delivery = session.scalar(select(Delivery).where(Delivery.order_id == order.id))
    payment = payments[0]
    return OrderRead(
        id=order.id,
        shopper_id=order.shopper_id,
        customer=order.recipient_name_snapshot,
        address=order.delivery_address_snapshot,
        status=order.status,
        items=[
            OrderItemRead(
                id=item.id,
                product_id=item.product_id,
                product_name=item.product_name_snapshot,
                description=item.product_description_snapshot,
                image=item.image_url_snapshot,
                quantity=item.quantity,
                unit_price=format_minor_units(item.unit_price_minor),
                line_total=format_minor_units(item.line_total_minor),
            )
            for item in items
        ],
        subtotal=format_minor_units(order.subtotal_minor),
        fee=format_minor_units(order.delivery_fee_minor),
        total=format_minor_units(order.total_minor),
        currency=order.currency,
        payment=PaymentRead(
            id=payment.id,
            method=payment.method,
            status=payment.status,
            amount=format_minor_units(payment.amount_minor),
            currency=payment.currency,
            provider_reference=payment.provider_reference,
        ),
        driver_id=delivery.driver_id if delivery else None,
        planned_date=delivery.planned_date.isoformat() if delivery else None,
        created_at=order.created_at,
    )


def create_order(
    session: Session,
    shopper: User,
    request: OrderCreate,
    idempotency_key: str,
) -> tuple[OrderRead, bool]:
    if not idempotency_key or len(idempotency_key) > 255:
        raise api_error(422, "invalid_idempotency_key", "Idempotency-Key is required.")

    lines = _normalized_lines(request)
    request_hash = _request_hash(request, lines)
    begin_immediate(session)

    existing = session.scalar(
        select(Order).where(
            Order.shopper_id == shopper.id,
            Order.idempotency_key == idempotency_key,
        )
    )
    if existing is not None:
        if existing.request_hash != request_hash:
            session.rollback()
            raise api_error(
                409,
                "idempotency_conflict",
                "This Idempotency-Key was already used for a different request.",
            )
        existing_id = existing.id
        previous_payment = _payment_for_order(session, existing.id)
        payment_to_retry = None
        if (
            previous_payment is not None
            and previous_payment.method == "card"
            and previous_payment.status == "pending"
            and previous_payment.provider_reference is None
        ):
            payment_to_retry = (
                previous_payment.id,
                previous_payment.amount_minor,
                previous_payment.currency,
            )
        session.rollback()
        if payment_to_retry is not None:
            from app.services.payments import _start_card_intent

            _start_card_intent(
                session,
                payment_to_retry[0],
                payment_to_retry[1],
                payment_to_retry[2],
            )
        return _order_read(session, session.get(Order, existing_id)), True

    product_ids = [product_id for product_id, _ in lines]
    products = session.execute(
        select(Product, Category)
        .join(Category, Product.category_id == Category.id)
        .where(Product.id.in_(product_ids))
    ).all()
    products_by_id = {product.id: (product, category) for product, category in products}
    if len(products_by_id) != len(product_ids):
        session.rollback()
        raise api_error(
            409, "product_unavailable", "One or more products are unavailable."
        )

    for product_id, _quantity in lines:
        product, category = products_by_id[product_id]
        if not product.active or not category.active:
            session.rollback()
            raise api_error(
                409,
                "product_unavailable",
                "One or more products are unavailable.",
            )

    fee = get_settings().delivery_fee_minor_units
    subtotal = sum(
        products_by_id[product_id][0].price_minor * quantity
        for product_id, quantity in lines
    )
    order = Order(
        shopper_id=shopper.id,
        idempotency_key=idempotency_key,
        request_hash=request_hash,
        status="pending",
        delivery_address_snapshot=request.address.strip(),
        recipient_name_snapshot=shopper.name,
        phone_snapshot=shopper.phone,
        subtotal_minor=subtotal,
        delivery_fee_minor=fee,
        total_minor=subtotal + fee,
        currency=get_settings().currency,
    )
    session.add(order)
    session.flush()

    fulfillment_by_vendor: dict[UUID, VendorFulfillment] = {}
    for product_id, quantity in lines:
        product, _category = products_by_id[product_id]
        result = session.execute(
            update(Inventory)
            .where(
                Inventory.product_id == product_id,
                Inventory.on_hand - Inventory.reserved >= quantity,
            )
            .values(reserved=Inventory.reserved + quantity)
        )
        if result.rowcount != 1:
            session.rollback()
            raise api_error(409, "insufficient_stock", "Available stock has changed.")

        fulfillment = fulfillment_by_vendor.get(product.vendor_id)
        if fulfillment is None:
            fulfillment = VendorFulfillment(
                order_id=order.id,
                vendor_id=product.vendor_id,
                status="pending",
            )
            session.add(fulfillment)
            session.flush()
            fulfillment_by_vendor[product.vendor_id] = fulfillment

        item = OrderItem(
            order_id=order.id,
            product_id=product.id,
            vendor_fulfillment_id=fulfillment.id,
            quantity=quantity,
            unit_price_minor=product.price_minor,
            line_total_minor=product.price_minor * quantity,
            product_name_snapshot=product.name,
            product_description_snapshot=product.description,
            image_url_snapshot=product.image_url,
        )
        session.add(item)
        session.flush()
        session.add(
            InventoryReservation(
                order_item_id=item.id,
                quantity=quantity,
                status="reserved",
            )
        )

    payment = Payment(
        order_id=order.id,
        method=request.payment_method,
        status="pending",
        amount_minor=order.total_minor,
        currency=order.currency,
    )
    session.add(payment)
    session.add(
        OrderStatusHistory(
            order_id=order.id,
            changed_by=shopper.id,
            status="pending",
            note="Order created",
        )
    )
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        existing = session.scalar(
            select(Order).where(
                Order.shopper_id == shopper.id,
                Order.idempotency_key == idempotency_key,
            )
        )
        if existing is not None and existing.request_hash == request_hash:
            return _order_read(session, existing), True
        if existing is not None:
            raise api_error(
                409,
                "idempotency_conflict",
                "This Idempotency-Key was already used for a different request.",
            ) from exc
        raise
    if payment.method == "card":
        from app.services.payments import _start_card_intent

        _start_card_intent(
            session,
            payment.id,
            payment.amount_minor,
            payment.currency,
        )
    session.refresh(order)
    return _order_read(session, order), False


def list_orders(
    session: Session, shopper_id: UUID, limit: int, offset: int
) -> OrderPage:
    orders = list(
        session.scalars(
            select(Order)
            .where(Order.shopper_id == shopper_id)
            .order_by(Order.created_at.desc(), Order.id.desc())
            .limit(limit)
            .offset(offset)
        )
    )
    total = session.scalar(
        select(func.count()).select_from(Order).where(Order.shopper_id == shopper_id)
    )
    return OrderPage(
        items=[_order_read(session, order) for order in orders],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def get_order_for_shopper(
    session: Session, shopper_id: UUID, order_id: UUID
) -> OrderRead:
    order = session.scalar(
        select(Order).where(Order.id == order_id, Order.shopper_id == shopper_id)
    )
    if order is None:
        raise api_error(404, "not_found", "Order not found.")
    return _order_read(session, order)


def cancel_order(session: Session, shopper: User, order_id: UUID) -> OrderRead:
    begin_immediate(session)
    order = session.scalar(
        select(Order).where(Order.id == order_id, Order.shopper_id == shopper.id)
    )
    if order is None:
        session.rollback()
        raise api_error(404, "not_found", "Order not found.")
    if ("pending", "cancelled") not in ALLOWED_TRANSITIONS or order.status != "pending":
        session.rollback()
        raise api_error(409, "invalid_transition", "This order cannot be cancelled.")

    reservations = list(
        session.scalars(
            select(InventoryReservation)
            .join(OrderItem, InventoryReservation.order_item_id == OrderItem.id)
            .where(
                OrderItem.order_id == order.id,
                InventoryReservation.status == "reserved",
            )
        )
    )
    for reservation in reservations:
        item = session.get(OrderItem, reservation.order_item_id)
        result = session.execute(
            update(Inventory)
            .where(
                Inventory.product_id == item.product_id,
                Inventory.reserved >= reservation.quantity,
            )
            .values(reserved=Inventory.reserved - reservation.quantity)
        )
        if result.rowcount != 1:
            session.rollback()
            raise api_error(
                409, "inventory_conflict", "The order reservation is inconsistent."
            )
        reservation.status = "released"

    result = session.execute(
        update(Order)
        .where(Order.id == order.id, Order.status == "pending")
        .values(status="cancelled", updated_at=datetime.now(UTC))
    )
    if result.rowcount != 1:
        session.rollback()
        raise api_error(409, "invalid_transition", "This order cannot be cancelled.")
    order.status = "cancelled"
    session.add(
        OrderStatusHistory(
            order_id=order.id,
            changed_by=shopper.id,
            status="cancelled",
            note="Cancelled by shopper",
        )
    )
    session.commit()
    session.refresh(order)
    return _order_read(session, order)
