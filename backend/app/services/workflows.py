from datetime import UTC, date, datetime
from decimal import Decimal, InvalidOperation
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.errors import api_error
from app.db.session import begin_immediate
from app.models import (
    Delivery,
    DriverProfile,
    Inventory,
    InventoryReservation,
    Order,
    OrderItem,
    OrderStatusHistory,
    Payment,
    StockMovement,
    User,
    VendorFulfillment,
    VendorProfile,
)
from app.schemas.money import format_minor_units
from app.schemas.orders import OrderPage, PaymentRead
from app.schemas.workflows import (
    DeliveryAssignment,
    DeliveryPage,
    DeliveryRead,
    DriverPage,
    DriverRead,
    VendorOrderPage,
    VendorOrderRead,
)
from app.services.orders import _order_read

ALLOWED_TRANSITIONS = {
    ("pending", "confirmed"),
    ("confirmed", "shipped"),
    ("shipped", "delivered"),
    ("pending", "cancelled"),
    ("confirmed", "cancelled"),
}


def _payment_for_order(session: Session, order_id: UUID) -> Payment | None:
    return session.scalar(
        select(Payment)
        .where(Payment.order_id == order_id)
        .order_by(Payment.created_at.desc(), Payment.id.desc())
    )


def _change_reservations(
    session: Session,
    order: Order,
    actor: User,
    consume: bool,
) -> None:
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
        if consume:
            statement = (
                update(Inventory)
                .where(
                    Inventory.product_id == item.product_id,
                    Inventory.on_hand >= reservation.quantity,
                    Inventory.reserved >= reservation.quantity,
                )
                .values(
                    on_hand=Inventory.on_hand - reservation.quantity,
                    reserved=Inventory.reserved - reservation.quantity,
                )
            )
        else:
            statement = (
                update(Inventory)
                .where(
                    Inventory.product_id == item.product_id,
                    Inventory.reserved >= reservation.quantity,
                )
                .values(reserved=Inventory.reserved - reservation.quantity)
            )
        if session.execute(statement).rowcount != 1:
            raise api_error(
                409,
                "inventory_conflict",
                "The order reservation is inconsistent.",
            )
        reservation.status = "consumed" if consume else "released"
        if consume:
            session.add(
                StockMovement(
                    product_id=item.product_id,
                    changed_by=actor.id,
                    quantity_delta=-reservation.quantity,
                    reason="Order shipped",
                    order_id=order.id,
                )
            )


def transition_order(
    session: Session,
    order_id: UUID,
    actor: User,
    new_status: str,
    shopper_owned: bool = False,
) -> Order:
    begin_immediate(session)
    order = session.get(Order, order_id)
    if order is None or (shopper_owned and order.shopper_id != actor.id):
        session.rollback()
        raise api_error(404, "not_found", "Order not found.")
    if (order.status, new_status) not in ALLOWED_TRANSITIONS:
        session.rollback()
        raise api_error(
            409, "invalid_transition", "This order status transition is not allowed."
        )

    if new_status == "confirmed" and actor.role != "warehouse":
        session.rollback()
        raise api_error(403, "forbidden", "Only warehouse staff can confirm orders.")
    if new_status in {"shipped", "delivered"} and actor.role != "driver":
        session.rollback()
        raise api_error(
            403, "forbidden", "Only the assigned driver can update delivery status."
        )
    if new_status == "cancelled":
        if order.status == "pending":
            allowed = actor.role in {"warehouse", "admin"} or (
                actor.role == "shopper" and order.shopper_id == actor.id
            )
        else:
            allowed = actor.role in {"warehouse", "admin"}
        if not allowed:
            session.rollback()
            raise api_error(403, "forbidden", "This role cannot cancel the order.")

    payment = _payment_for_order(session, order.id)
    if (
        new_status == "confirmed"
        and payment is not None
        and payment.method in {"card", "transfer"}
        and payment.status != "paid"
    ):
        session.rollback()
        raise api_error(
            409, "payment_required", "Online payment must be verified first."
        )
    if new_status == "delivered" and (
        payment is None
        or (payment.method == "cash" and payment.status != "collected")
        or (payment.method != "cash" and payment.status != "paid")
    ):
        session.rollback()
        raise api_error(
            409, "payment_required", "Payment must be recorded before delivery."
        )

    delivery = session.scalar(select(Delivery).where(Delivery.order_id == order.id))
    if new_status == "shipped":
        if delivery is None:
            session.rollback()
            raise api_error(
                409, "delivery_unassigned", "This order has no assigned delivery."
            )
        driver = session.scalar(
            select(DriverProfile).where(DriverProfile.user_id == actor.id)
        )
        if driver is None or driver.id != delivery.driver_id:
            session.rollback()
            raise api_error(404, "not_found", "Delivery not found.")
        _change_reservations(session, order, actor, consume=True)
        delivery.collected_at = datetime.now(UTC)
    elif new_status == "delivered":
        if delivery is None:
            session.rollback()
            raise api_error(404, "not_found", "Delivery not found.")
        driver = session.scalar(
            select(DriverProfile).where(DriverProfile.user_id == actor.id)
        )
        if driver is None or driver.id != delivery.driver_id:
            session.rollback()
            raise api_error(404, "not_found", "Delivery not found.")
        if delivery.collected_at is None:
            session.rollback()
            raise api_error(
                409, "invalid_transition", "The order must be collected first."
            )
        delivery.delivered_at = datetime.now(UTC)
        driver.available = True
    elif new_status == "cancelled":
        _change_reservations(session, order, actor, consume=False)
        if delivery is not None:
            assigned_driver = session.get(DriverProfile, delivery.driver_id)
            if assigned_driver is not None:
                assigned_driver.available = True

    result = session.execute(
        update(Order)
        .where(Order.id == order.id, Order.status == order.status)
        .values(status=new_status, updated_at=datetime.now(UTC))
    )
    if result.rowcount != 1:
        session.rollback()
        raise api_error(
            409, "invalid_transition", "This order status transition is not allowed."
        )
    order.status = new_status
    session.add(
        OrderStatusHistory(
            order_id=order.id,
            changed_by=actor.id,
            status=new_status,
            note=f"Status changed to {new_status}",
        )
    )
    session.commit()
    session.refresh(order)
    return order


def warehouse_orders(
    session: Session,
    limit: int,
    offset: int,
    status: str | None,
    order_date: date | None,
) -> OrderPage:
    filters = []
    if status:
        filters.append(Order.status == status)
    if order_date:
        start = datetime.combine(order_date, datetime.min.time(), tzinfo=UTC)
        end = datetime.combine(order_date, datetime.max.time(), tzinfo=UTC)
        filters.extend([Order.created_at >= start, Order.created_at <= end])
    orders = list(
        session.scalars(
            select(Order)
            .where(*filters)
            .order_by(Order.created_at.desc(), Order.id.desc())
            .limit(limit)
            .offset(offset)
        )
    )
    total = session.scalar(select(func.count()).select_from(Order).where(*filters))
    return OrderPage(
        items=[_order_read(session, order) for order in orders],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def available_drivers(session: Session, limit: int, offset: int) -> DriverPage:
    query = (
        select(DriverProfile, User)
        .join(User, DriverProfile.user_id == User.id)
        .where(
            DriverProfile.approval_status == "approved",
            DriverProfile.available.is_(True),
            User.account_status == "approved",
        )
    )
    rows = session.execute(
        query.order_by(User.name, User.id).limit(limit).offset(offset)
    ).all()
    total = session.scalar(
        select(func.count())
        .select_from(DriverProfile)
        .join(User, DriverProfile.user_id == User.id)
        .where(
            DriverProfile.approval_status == "approved",
            DriverProfile.available.is_(True),
            User.account_status == "approved",
        )
    )
    return DriverPage(
        items=[
            DriverRead(id=profile.id, name=user.name, available=profile.available)
            for profile, user in rows
        ],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def assign_delivery(
    session: Session,
    order_id: UUID,
    assignment: DeliveryAssignment,
) -> DeliveryRead:
    begin_immediate(session)
    order = session.get(Order, order_id)
    if order is None:
        session.rollback()
        raise api_error(404, "not_found", "Order not found.")
    if order.status != "confirmed":
        session.rollback()
        raise api_error(
            409, "invalid_transition", "Only confirmed orders can be dispatched."
        )
    if assignment.planned_date < date.today():
        session.rollback()
        raise api_error(
            422, "invalid_date", "The planned delivery date cannot be in the past."
        )

    driver = session.get(DriverProfile, assignment.driver_id)
    if driver is None:
        session.rollback()
        raise api_error(404, "not_found", "Driver not found.")
    driver_user = session.get(User, driver.user_id)
    if driver.approval_status != "approved" or driver_user.account_status != "approved":
        session.rollback()
        raise api_error(409, "driver_unavailable", "The driver is not approved.")

    delivery = session.scalar(select(Delivery).where(Delivery.order_id == order.id))
    if delivery is not None and delivery.driver_id != driver.id:
        previous_driver = session.get(DriverProfile, delivery.driver_id)
        if previous_driver is not None:
            previous_driver.available = True

    if not driver.available and (delivery is None or delivery.driver_id != driver.id):
        session.rollback()
        raise api_error(409, "driver_unavailable", "The driver is not available.")
    active_assignment = session.scalar(
        select(Delivery.id)
        .join(Order, Delivery.order_id == Order.id)
        .where(
            Delivery.driver_id == driver.id,
            Order.status.in_(["confirmed", "shipped"]),
            Delivery.order_id != order.id,
        )
    )
    if active_assignment is not None:
        session.rollback()
        raise api_error(
            409, "driver_unavailable", "The driver already has an active delivery."
        )

    if delivery is None:
        delivery = Delivery(
            order_id=order.id,
            driver_id=driver.id,
            planned_date=assignment.planned_date,
        )
        session.add(delivery)
    else:
        delivery.driver_id = driver.id
        delivery.planned_date = assignment.planned_date
    driver.available = False
    session.commit()
    session.refresh(delivery)
    order = session.get(Order, delivery.order_id)
    return DeliveryRead(id=delivery.id, order=_order_read(session, order))


def driver_deliveries(
    session: Session, user_id: UUID, limit: int, offset: int
) -> DeliveryPage:
    driver = session.scalar(
        select(DriverProfile).where(DriverProfile.user_id == user_id)
    )
    if driver is None:
        raise api_error(404, "not_found", "Driver profile not found.")
    deliveries = list(
        session.scalars(
            select(Delivery)
            .join(Order, Delivery.order_id == Order.id)
            .where(Delivery.driver_id == driver.id)
            .order_by(Order.created_at.desc(), Delivery.id)
            .limit(limit)
            .offset(offset)
        )
    )
    total = session.scalar(
        select(func.count())
        .select_from(Delivery)
        .where(Delivery.driver_id == driver.id)
    )
    return DeliveryPage(
        items=[
            DeliveryRead(
                id=delivery.id,
                order=_order_read(session, session.get(Order, delivery.order_id)),
            )
            for delivery in deliveries
        ],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def update_driver_delivery(
    session: Session,
    delivery_id: UUID,
    actor: User,
    new_status: str,
) -> DeliveryRead:
    begin_immediate(session)
    driver = session.scalar(
        select(DriverProfile).where(DriverProfile.user_id == actor.id)
    )
    delivery = session.get(Delivery, delivery_id)
    if driver is None or delivery is None or delivery.driver_id != driver.id:
        session.rollback()
        raise api_error(404, "not_found", "Delivery not found.")
    order = session.get(Order, delivery.order_id)
    if order is None:
        session.rollback()
        raise api_error(404, "not_found", "Delivery not found.")

    session.rollback()
    transitioned = transition_order(session, order.id, actor, new_status)
    return DeliveryRead(id=delivery_id, order=_order_read(session, transitioned))


def collect_cash(
    session: Session,
    delivery_id: UUID,
    actor: User,
    amount: str,
) -> PaymentRead:
    try:
        decimal_amount = Decimal(amount)
    except InvalidOperation as exc:
        raise api_error(
            422, "invalid_amount", "Cash amount must be a decimal string."
        ) from exc
    if decimal_amount < 0 or decimal_amount.as_tuple().exponent < -2:
        raise api_error(
            422, "invalid_amount", "Cash amount must have at most two decimals."
        )
    amount_minor = int(decimal_amount * 100)

    begin_immediate(session)
    driver = session.scalar(
        select(DriverProfile).where(DriverProfile.user_id == actor.id)
    )
    delivery = session.get(Delivery, delivery_id)
    if driver is None or delivery is None or delivery.driver_id != driver.id:
        session.rollback()
        raise api_error(404, "not_found", "Delivery not found.")
    order = session.get(Order, delivery.order_id)
    if order is None:
        session.rollback()
        raise api_error(404, "not_found", "Delivery not found.")
    payment = _payment_for_order(session, order.id)
    if order.status != "shipped" or payment is None or payment.method != "cash":
        session.rollback()
        raise api_error(
            409,
            "cash_collection_not_allowed",
            "Cash cannot be collected for this order.",
        )
    if amount_minor != order.total_minor:
        session.rollback()
        raise api_error(
            409, "amount_mismatch", "Collected amount must equal the order total."
        )
    if payment.status != "pending":
        session.rollback()
        raise api_error(
            409, "invalid_payment_state", "Cash collection is already recorded."
        )
    payment.status = "collected"
    payment.collected_by = actor.id
    payment.collected_at = datetime.now(UTC)
    session.commit()
    session.refresh(payment)
    return PaymentRead(
        id=payment.id,
        method=payment.method,
        status=payment.status,
        amount=format_minor_units(payment.amount_minor),
        currency=payment.currency,
    )


def vendor_orders(
    session: Session, user_id: UUID, limit: int, offset: int
) -> VendorOrderPage:
    vendor_profile = session.scalar(
        select(VendorProfile).where(VendorProfile.user_id == user_id)
    )
    if vendor_profile is None:
        raise api_error(404, "not_found", "Vendor profile not found.")
    query = (
        select(VendorFulfillment, Order)
        .join(Order, VendorFulfillment.order_id == Order.id)
        .where(VendorFulfillment.vendor_id == vendor_profile.id)
    )
    rows = session.execute(
        query.order_by(Order.created_at.desc(), VendorFulfillment.id)
        .limit(limit)
        .offset(offset)
    ).all()
    total = session.scalar(
        select(func.count())
        .select_from(VendorFulfillment)
        .where(VendorFulfillment.vendor_id == vendor_profile.id)
    )
    return VendorOrderPage(
        items=[
            _vendor_order_read(session, fulfillment, order)
            for fulfillment, order in rows
        ],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def _vendor_order_read(
    session: Session,
    fulfillment: VendorFulfillment,
    order: Order,
) -> VendorOrderRead:
    order_items = list(
        session.scalars(
            select(OrderItem)
            .where(
                OrderItem.order_id == order.id,
                OrderItem.vendor_fulfillment_id == fulfillment.id,
            )
            .order_by(OrderItem.id)
        )
    )
    return VendorOrderRead(
        fulfillment_id=fulfillment.id,
        order_id=order.id,
        order_status=order.status,
        fulfillment_status=fulfillment.status,
        customer=order.recipient_name_snapshot,
        address=order.delivery_address_snapshot,
        total=format_minor_units(order.total_minor),
        created_at=order.created_at,
        items=[
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_name": item.product_name_snapshot,
                "description": item.product_description_snapshot,
                "image": item.image_url_snapshot,
                "quantity": item.quantity,
                "unit_price": format_minor_units(item.unit_price_minor),
                "line_total": format_minor_units(item.line_total_minor),
            }
            for item in order_items
        ],
    )


def mark_vendor_fulfillment_ready(
    session: Session,
    user_id: UUID,
    fulfillment_id: UUID,
) -> VendorOrderRead:
    begin_immediate(session)
    vendor = session.scalar(
        select(VendorProfile).where(VendorProfile.user_id == user_id)
    )
    if vendor is None:
        session.rollback()
        raise api_error(404, "not_found", "Vendor profile not found.")
    fulfillment = session.scalar(
        select(VendorFulfillment).where(
            VendorFulfillment.id == fulfillment_id,
            VendorFulfillment.vendor_id == vendor.id,
        )
    )
    if fulfillment is None:
        session.rollback()
        raise api_error(404, "not_found", "Vendor fulfillment not found.")
    order = session.get(Order, fulfillment.order_id)
    if fulfillment.status != "pending" or order.status in {
        "shipped",
        "delivered",
        "cancelled",
    }:
        session.rollback()
        raise api_error(
            409, "invalid_transition", "This fulfillment cannot be marked ready."
        )
    fulfillment.status = "ready"
    fulfillment.ready_at = datetime.now(UTC)
    session.commit()
    session.refresh(fulfillment)
    order = session.get(Order, fulfillment.order_id)
    return _vendor_order_read(session, fulfillment, order)
