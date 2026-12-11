import hashlib
import hmac
import json
from datetime import UTC, datetime
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.security import create_access_token
from app.models import Order, Payment, ProcessedWebhookEvent, User
from app.payments import PaymentProviderError
from app.services import payments as payment_service
from tests.test_auth import SHOPPER, access_token, register
from tests.test_orders import add_product


def signed_headers(body: bytes, timestamp: int | None = None) -> dict[str, str]:
    sent_at = timestamp or int(datetime.now(UTC).timestamp())
    signature = hmac.new(
        get_settings().webhook_secret.encode(),
        body,
        hashlib.sha256,
    ).hexdigest()
    return {
        "Content-Type": "application/json",
        "X-Payment-Signature": signature,
        "X-Payment-Timestamp": str(sent_at),
    }


def create_staff(test_sessions: sessionmaker[Session], role: str, email: str) -> UUID:
    with test_sessions.begin() as session:
        user = User(
            email=email,
            password_hash="unused",
            name=f"{role} staff",
            role=role,
            account_status="approved",
        )
        session.add(user)
        session.flush()
        return user.id


def card_order(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> tuple[dict, dict[str, str]]:
    product_id = add_product(test_sessions, stock=2)
    register(client)
    shopper_token = access_token(client, SHOPPER["email"], SHOPPER["password"])
    headers = {"Authorization": f"Bearer {shopper_token}"}
    response = client.post(
        "/api/v1/orders",
        json={
            "items": [{"product_id": str(product_id), "quantity": 1}],
            "address": "18 rue Didouche Mourad, Alger",
            "payment_method": "card",
        },
        headers={**headers, "Idempotency-Key": "card-order-1"},
    )
    assert response.status_code == 201, response.text
    return response.json(), headers


def test_webhook_signature_amount_and_duplicate_event(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    order, _headers = card_order(client, test_sessions)
    payment = order["payment"]
    assert payment["provider_reference"].startswith("mock_")

    event = {
        "event_id": "evt-card-1",
        "provider_reference": payment["provider_reference"],
        "status": "paid",
        "amount": "523.45",
        "currency": "DZD",
    }
    body = json.dumps(event, separators=(",", ":")).encode()
    timestamp = str(int(datetime.now(UTC).timestamp()))

    invalid_signature = client.post(
        "/api/v1/webhooks/payments",
        content=body,
        headers={
            "Content-Type": "application/json",
            "X-Payment-Signature": "0" * 64,
            "X-Payment-Timestamp": timestamp,
        },
    )
    assert invalid_signature.status_code == 401

    wrong_amount_event = {**event, "event_id": "evt-wrong-amount", "amount": "523.44"}
    wrong_body = json.dumps(wrong_amount_event, separators=(",", ":")).encode()
    wrong_amount = client.post(
        "/api/v1/webhooks/payments",
        content=wrong_body,
        headers=signed_headers(wrong_body),
    )
    assert wrong_amount.status_code == 409
    with test_sessions() as session:
        assert (
            session.scalar(select(func.count()).select_from(ProcessedWebhookEvent)) == 0
        )

    accepted = client.post(
        "/api/v1/webhooks/payments",
        content=body,
        headers=signed_headers(body),
    )
    assert accepted.status_code == 200
    assert accepted.json()["duplicate"] is False
    duplicate = client.post(
        "/api/v1/webhooks/payments",
        content=body,
        headers=signed_headers(body),
    )
    assert duplicate.status_code == 200
    assert duplicate.json()["duplicate"] is True

    conflicting_event = {**event, "status": "failed"}
    conflict_body = json.dumps(conflicting_event, separators=(",", ":")).encode()
    conflict = client.post(
        "/api/v1/webhooks/payments",
        content=conflict_body,
        headers=signed_headers(conflict_body),
    )
    assert conflict.status_code == 409
    with test_sessions() as session:
        payment_row = session.get(Payment, UUID(payment["id"]))
        assert payment_row.status == "paid"
        assert (
            session.scalar(select(func.count()).select_from(ProcessedWebhookEvent)) == 1
        )


def test_card_payment_retry_creates_new_attempt(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    order, shopper_headers = card_order(client, test_sessions)
    payment = order["payment"]
    failed_event = {
        "event_id": "evt-card-failed",
        "provider_reference": payment["provider_reference"],
        "status": "failed",
        "amount": "523.45",
        "currency": "DZD",
    }
    body = json.dumps(failed_event, separators=(",", ":")).encode()
    failed = client.post(
        "/api/v1/webhooks/payments",
        content=body,
        headers=signed_headers(body),
    )
    assert failed.status_code == 200

    retried = client.post(
        f"/api/v1/orders/{order['id']}/payments",
        headers=shopper_headers,
    )
    assert retried.status_code == 201, retried.text
    assert retried.json()["status"] == "pending"
    assert retried.json()["provider_reference"] != payment["provider_reference"]

    with test_sessions() as session:
        payments = list(
            session.scalars(
                select(Payment)
                .where(Payment.order_id == UUID(order["id"]))
                .order_by(Payment.created_at, Payment.id)
            )
        )
        assert len(payments) == 2
        assert [row.status for row in payments] == ["failed", "pending"]


def test_bank_transfer_verification_and_manual_refund(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    product_id = add_product(test_sessions, stock=2)
    register(client)
    shopper_token = access_token(client, SHOPPER["email"], SHOPPER["password"])
    shopper_headers = {"Authorization": f"Bearer {shopper_token}"}
    checkout = client.post(
        "/api/v1/orders",
        json={
            "items": [{"product_id": str(product_id), "quantity": 1}],
            "address": "18 rue Didouche Mourad, Alger",
            "payment_method": "transfer",
        },
        headers={**shopper_headers, "Idempotency-Key": "transfer-order-1"},
    )
    assert checkout.status_code == 201
    order_id = checkout.json()["id"]
    payment_id = checkout.json()["payment"]["id"]
    warehouse_id = create_staff(
        test_sessions, "warehouse", "payments-warehouse@example.com"
    )
    admin_id = create_staff(test_sessions, "admin", "payments-admin@example.com")
    warehouse_headers = {"Authorization": f"Bearer {create_access_token(warehouse_id)}"}
    admin_headers = {"Authorization": f"Bearer {create_access_token(admin_id)}"}

    blocked = client.post(
        f"/api/v1/warehouse/orders/{order_id}/confirm",
        headers=warehouse_headers,
    )
    assert blocked.status_code == 409
    verified = client.post(
        f"/api/v1/admin/payments/{payment_id}/verify-transfer",
        headers=admin_headers,
    )
    assert verified.status_code == 200
    assert verified.json()["status"] == "paid"
    confirmed = client.post(
        f"/api/v1/warehouse/orders/{order_id}/confirm",
        headers=warehouse_headers,
    )
    assert confirmed.status_code == 200

    cancelled = client.post(
        f"/api/v1/warehouse/orders/{order_id}/cancel",
        headers=warehouse_headers,
    )
    assert cancelled.status_code == 200
    with test_sessions() as session:
        payment_row = session.get(Payment, UUID(payment_id))
        assert payment_row.status == "paid"
        assert payment_row.refunded_at is None

    refunded = client.post(
        f"/api/v1/admin/payments/{payment_id}/refund",
        json={"reason": "Order cancelled"},
        headers=admin_headers,
    )
    assert refunded.status_code == 200
    assert refunded.json()["status"] == "refunded"
    with test_sessions() as session:
        payment_row = session.get(Payment, UUID(payment_id))
        assert payment_row.refunded_by == admin_id
        assert payment_row.refund_reason == "Order cancelled"


def test_provider_failure_keeps_order_pending_and_idempotent_retry_is_safe(
    client: TestClient,
    test_sessions: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    product_id = add_product(test_sessions, stock=2)
    register(client)
    shopper_token = access_token(client, SHOPPER["email"], SHOPPER["password"])
    headers = {
        "Authorization": f"Bearer {shopper_token}",
        "Idempotency-Key": "provider-failure-order",
    }
    payload = {
        "items": [{"product_id": str(product_id), "quantity": 1}],
        "address": "18 rue Didouche Mourad, Alger",
        "payment_method": "card",
    }

    class FailedProvider:
        def create_payment_intent(self, payment_id, amount_minor, currency):
            raise PaymentProviderError("mock outage")

    with monkeypatch.context() as patch:
        patch.setattr(payment_service, "get_payment_provider", lambda: FailedProvider())
        failure = client.post("/api/v1/orders", json=payload, headers=headers)
    assert failure.status_code == 502

    with test_sessions() as session:
        order = session.scalar(select(Order))
        payment = session.scalar(select(Payment))
        assert order.status == "pending"
        assert payment.status == "pending"
        assert payment.provider_reference is None

    retried = client.post("/api/v1/orders", json=payload, headers=headers)
    assert retried.status_code == 201, retried.text
    assert retried.json()["payment"]["provider_reference"].startswith("mock_")
