from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.security import create_access_token
from app.models import Inventory, StockMovement, User
from tests.test_auth import SHOPPER, access_token, register
from tests.test_orders import add_product, checkout_payload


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


def test_stock_adjustment_respects_reservations_and_audits_changes(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    product_id = add_product(test_sessions, stock=10)
    register(client)
    shopper_token = access_token(client, SHOPPER["email"], SHOPPER["password"])
    order = client.post(
        "/api/v1/orders",
        json=checkout_payload(product_id),
        headers={
            "Authorization": f"Bearer {shopper_token}",
            "Idempotency-Key": "reserved-stock-order",
        },
    )
    assert order.status_code == 201
    stock_user_id = create_staff(
        test_sessions, "stock_manager", "stock-manager@example.com"
    )
    stock_headers = {"Authorization": f"Bearer {create_access_token(stock_user_id)}"}

    rejected = client.post(
        "/api/v1/stock/movements",
        json={
            "product_id": str(product_id),
            "quantity_delta": -8,
            "reason": "Loss",
        },
        headers=stock_headers,
    )
    assert rejected.status_code == 409
    with test_sessions() as session:
        inventory = session.get(Inventory, product_id)
        assert inventory.on_hand == 10
        assert inventory.reserved == 3
        assert session.scalar(select(func.count()).select_from(StockMovement)) == 0

    accepted = client.post(
        "/api/v1/stock/movements",
        json={
            "product_id": str(product_id),
            "quantity_delta": -7,
            "reason": "Inventory count correction",
        },
        headers=stock_headers,
    )
    assert accepted.status_code == 201, accepted.text
    assert accepted.json()["inventory"]["on_hand"] == 3
    assert accepted.json()["inventory"]["reserved"] == 3
    assert accepted.json()["movement"]["author"] == "stock_manager staff"

    history = client.get(
        f"/api/v1/stock/movements?product_id={product_id}",
        headers=stock_headers,
    )
    assert history.status_code == 200
    assert history.json()["total"] == 1
    assert history.json()["items"][0]["quantity_delta"] == -7


def test_admin_can_read_stock_but_cannot_adjust_it(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    product_id = add_product(test_sessions, stock=4)
    admin_id = create_staff(test_sessions, "admin", "stock-admin@example.com")
    headers = {"Authorization": f"Bearer {create_access_token(admin_id)}"}

    read = client.get("/api/v1/stock", headers=headers)
    assert read.status_code == 200
    assert read.json()["items"][0]["on_hand"] == 4
    write = client.post(
        "/api/v1/stock/movements",
        json={
            "product_id": str(product_id),
            "quantity_delta": 1,
            "reason": "Not allowed",
        },
        headers=headers,
    )
    assert write.status_code == 403
