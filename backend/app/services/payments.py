import hashlib
import hmac
from datetime import UTC, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import api_error
from app.db.session import begin_immediate
from app.models import Order, Payment, ProcessedWebhookEvent, User
from app.payments import MockPaymentProvider, PaymentProvider, PaymentProviderError
from app.schemas.money import format_minor_units
from app.schemas.orders import PaymentRead
from app.schemas.payments import PaymentWebhookEvent

_provider: PaymentProvider = MockPaymentProvider()


def get_payment_provider() -> PaymentProvider:
    return _provider


def _payment_for_order(session: Session, order_id: UUID) -> Payment | None:
    return session.scalar(
        select(Payment)
        .where(Payment.order_id == order_id)
        .order_by(Payment.created_at.desc(), Payment.id.desc())
    )


def _payment_read(payment: Payment) -> PaymentRead:
    return PaymentRead(
        id=payment.id,
        method=payment.method,
        status=payment.status,
        amount=format_minor_units(payment.amount_minor),
        currency=payment.currency,
        provider_reference=payment.provider_reference,
    )


def _start_card_intent(
    session: Session,
    payment_id: UUID,
    amount_minor: int,
    currency: str,
) -> PaymentRead:
    try:
        provider_reference = get_payment_provider().create_payment_intent(
            payment_id,
            amount_minor,
            currency,
        )
    except PaymentProviderError as exc:
        raise api_error(
            502,
            "payment_provider_unavailable",
            "The payment provider could not create an intent. Retry safely.",
        ) from exc

    begin_immediate(session)
    payment = session.get(Payment, payment_id)
    if payment is None or payment.status != "pending":
        session.rollback()
        raise api_error(
            409, "invalid_payment_state", "Payment attempt is no longer pending."
        )
    if payment.provider_reference is None:
        payment.provider_reference = provider_reference
        payment.updated_at = datetime.now(UTC)
    session.commit()
    session.refresh(payment)
    return _payment_read(payment)


def start_retry_payment(
    session: Session,
    shopper: User,
    order_id: UUID,
) -> PaymentRead:
    begin_immediate(session)
    order = session.scalar(
        select(Order).where(
            Order.id == order_id,
            Order.shopper_id == shopper.id,
        )
    )
    if order is None:
        session.rollback()
        raise api_error(404, "not_found", "Order not found.")
    if order.status != "pending":
        session.rollback()
        raise api_error(
            409, "invalid_payment_state", "Only pending orders can retry payment."
        )

    previous = _payment_for_order(session, order.id)
    if previous is None or previous.method == "cash":
        session.rollback()
        raise api_error(
            409, "payment_not_retryable", "This payment method cannot be retried."
        )
    if previous.status in {"paid", "collected", "refunded"}:
        session.rollback()
        raise api_error(
            409,
            "payment_already_successful",
            "The order already has a successful payment.",
        )
    if previous.status == "pending":
        previous.status = "failed"
        previous.updated_at = datetime.now(UTC)

    payment = Payment(
        order_id=order.id,
        method=previous.method,
        status="pending",
        amount_minor=order.total_minor,
        currency=order.currency,
    )
    session.add(payment)
    session.commit()
    session.refresh(payment)
    if payment.method == "card":
        return _start_card_intent(
            session,
            payment.id,
            payment.amount_minor,
            payment.currency,
        )
    return _payment_read(payment)


def process_payment_webhook(
    session: Session,
    event: PaymentWebhookEvent,
    payload_hash: str,
) -> bool:
    amount_minor = int(Decimal(event.amount) * 100)
    begin_immediate(session)
    existing_event = session.scalar(
        select(ProcessedWebhookEvent).where(
            ProcessedWebhookEvent.provider == "mock",
            ProcessedWebhookEvent.event_id == event.event_id,
        )
    )
    if existing_event is not None:
        if existing_event.payload_hash != payload_hash:
            session.rollback()
            raise api_error(
                409,
                "webhook_event_conflict",
                "The event ID was already used with a different payload.",
            )
        session.rollback()
        return True

    payment = session.scalar(
        select(Payment).where(Payment.provider_reference == event.provider_reference)
    )
    if payment is None:
        session.rollback()
        raise api_error(404, "not_found", "Payment attempt not found.")
    if payment.method != "card":
        session.rollback()
        raise api_error(
            409, "invalid_payment_method", "This webhook is not for a card payment."
        )
    if amount_minor != payment.amount_minor or event.currency != payment.currency:
        session.rollback()
        raise api_error(
            409, "payment_amount_mismatch", "Webhook amount or currency does not match."
        )
    if payment.status != "pending":
        session.rollback()
        raise api_error(
            409, "invalid_payment_state", "Payment attempt is no longer pending."
        )
    if event.status == "paid":
        successful = session.scalar(
            select(Payment.id).where(
                Payment.order_id == payment.order_id,
                Payment.id != payment.id,
                Payment.status.in_(["paid", "collected", "refunded"]),
            )
        )
        if successful is not None:
            session.rollback()
            raise api_error(
                409,
                "payment_already_successful",
                "The order already has a successful payment.",
            )

    payment.status = event.status
    payment.updated_at = datetime.now(UTC)
    session.add(
        ProcessedWebhookEvent(
            provider="mock",
            event_id=event.event_id,
            payload_hash=payload_hash,
        )
    )
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        existing_event = session.scalar(
            select(ProcessedWebhookEvent).where(
                ProcessedWebhookEvent.provider == "mock",
                ProcessedWebhookEvent.event_id == event.event_id,
            )
        )
        if existing_event is not None and existing_event.payload_hash == payload_hash:
            return True
        raise api_error(
            409, "webhook_conflict", "Webhook could not be processed."
        ) from exc
    return False


def verify_bank_transfer(
    session: Session,
    payment_id: UUID,
    admin: User,
) -> PaymentRead:
    begin_immediate(session)
    payment = session.get(Payment, payment_id)
    if payment is None:
        session.rollback()
        raise api_error(404, "not_found", "Payment not found.")
    order = session.get(Order, payment.order_id)
    if payment.method != "transfer" or payment.status != "pending":
        session.rollback()
        raise api_error(
            409, "invalid_payment_state", "This transfer cannot be verified."
        )
    if order.status == "delivered":
        session.rollback()
        raise api_error(
            409, "invalid_payment_state", "This order cannot accept a transfer."
        )
    successful = session.scalar(
        select(Payment.id).where(
            Payment.order_id == payment.order_id,
            Payment.id != payment.id,
            Payment.status.in_(["paid", "collected", "refunded"]),
        )
    )
    if successful is not None:
        session.rollback()
        raise api_error(
            409,
            "payment_already_successful",
            "The order already has a successful payment.",
        )
    payment.status = "paid"
    payment.verified_by = admin.id
    payment.verified_at = datetime.now(UTC)
    payment.updated_at = datetime.now(UTC)
    session.commit()
    session.refresh(payment)
    return _payment_read(payment)


def record_refund(
    session: Session,
    payment_id: UUID,
    admin: User,
    reason: str,
) -> PaymentRead:
    if not reason.strip():
        raise api_error(422, "invalid_reason", "A refund reason is required.")
    begin_immediate(session)
    payment = session.get(Payment, payment_id)
    if payment is None:
        session.rollback()
        raise api_error(404, "not_found", "Payment not found.")
    order = session.get(Order, payment.order_id)
    if order.status != "cancelled" or payment.status not in {"paid", "collected"}:
        session.rollback()
        raise api_error(
            409,
            "invalid_refund_state",
            "Only a paid cancelled order can be refunded.",
        )
    payment.status = "refunded"
    payment.refunded_by = admin.id
    payment.refunded_at = datetime.now(UTC)
    payment.refund_reason = reason.strip()
    payment.updated_at = datetime.now(UTC)
    session.commit()
    session.refresh(payment)
    return _payment_read(payment)


def verify_webhook_signature(
    raw_body: bytes,
    signature: str | None,
    timestamp_header: str | None,
) -> None:
    if not signature or not timestamp_header:
        raise api_error(
            401, "invalid_webhook_signature", "Webhook signature is required."
        )
    try:
        timestamp = int(timestamp_header)
    except ValueError as exc:
        raise api_error(
            401, "invalid_webhook_timestamp", "Webhook timestamp is invalid."
        ) from exc
    now = int(datetime.now(UTC).timestamp())
    if abs(now - timestamp) > get_settings().webhook_timestamp_tolerance_seconds:
        raise api_error(
            401, "stale_webhook", "Webhook timestamp is outside the accepted window."
        )

    expected = hmac.new(
        get_settings().webhook_secret.encode(),
        raw_body,
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise api_error(
            401, "invalid_webhook_signature", "Webhook signature is invalid."
        )
