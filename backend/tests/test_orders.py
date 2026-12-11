from concurrent.futures import ThreadPoolExecutor
from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session, sessionmaker

from app.models import (
    Category,
    Inventory,
    InventoryReservation,
    Order,
    OrderItem,
    Product,
    User,
    VendorProfile,
)
from tests.test_auth import SHOPPER, access_token, register


def add_product(test_sessions: sessionmaker[Session], stock: int = 10) -> UUID:
    with test_sessions.begin() as session:
        vendor_user = User(
            email="order-vendor@example.com",
            password_hash="unused",
            name="Order Vendor",
            role="vendor",
            account_status="approved",
        )
        session.add(vendor_user)
        session.flush()
        vendor = VendorProfile(
            user_id=vendor_user.id,
            approval_status="approved",
            pickup_address="Alger",
        )
        category = Category(name="Order category", slug="order-category", active=True)
        session.add_all([vendor, category])
        session.flush()
        product = Product(
            vendor_id=vendor.id,
            category_id=category.id,
            name="Order item",
            vendor_display_name="Order shop",
            description="Original description",
            image_url="/original.png",
            price_minor=12345,
            currency="DZD",
            active=True,
        )
        session.add(product)
        session.flush()
        session.add(Inventory(product_id=product.id, on_hand=stock, reserved=0))
        product_id = product.id
    return product_id


def checkout_payload(product_id: UUID) -> dict:
    return {
        "items": [
            {"product_id": str(product_id), "quantity": 1},
            {"product_id": str(product_id), "quantity": 2},
        ],
        "address": "18 rue Didouche Mourad, Alger",
        "payment_method": "cash",
    }


def shopper_headers(client: TestClient) -> dict[str, str]:
    register(client)
    token = access_token(client, SHOPPER["email"], SHOPPER["password"])
    return {"Authorization": f"Bearer {token}"}


def test_checkout_calculates_snapshots_and_is_idempotent(
    client: TestClient, test_sessions: sessionmaker[Session]
) -> None:
    product_id = add_product(test_sessions)
    headers = shopper_headers(client)
    payload = checkout_payload(product_id)

    created = client.post(
        "/api/v1/orders",
        json=payload,
        headers={**headers, "Idempotency-Key": "order-retry-1"},
    )
    assert created.status_code == 201, created.text
    data = created.json()
    assert data["subtotal"] == "370.35"
    assert data["fee"] == "400.00"
    assert data["total"] == "770.35"
    assert len(data["items"]) == 1
    assert data["items"][0]["quantity"] == 3

    replay = client.post(
        "/api/v1/orders",
        json=payload,
        headers={**headers, "Idempotency-Key": "order-retry-1"},
    )
    assert replay.status_code == 201
    assert replay.json()["id"] == data["id"]

    with test_sessions.begin() as session:
        product = session.get(Product, product_id)
        product.price_minor = 99999
        inventory = session.get(Inventory, product_id)
        assert inventory.reserved == 3

    saved = client.get(f"/api/v1/orders/{data['id']}", headers=headers)
    assert saved.status_code == 200
    assert saved.json()["total"] == "770.35"
    assert saved.json()["items"][0]["unit_price"] == "123.45"

    reused = client.post(
        "/api/v1/orders",
        json={**payload, "address": "27 avenue Souidani Boudjemaa, Alger"},
        headers={**headers, "Idempotency-Key": "order-retry-1"},
    )
    assert reused.status_code == 409
    assert reused.json()["error"]["code"] == "idempotency_conflict"

    with test_sessions() as session:
        assert session.scalar(select(func.count()).select_from(Order)) == 1
        assert session.scalar(select(func.count()).select_from(OrderItem)) == 1
        assert (
            session.scalar(select(func.count()).select_from(InventoryReservation)) == 1
        )


def test_concurrent_checkouts_for_last_unit_have_one_winner(
    client: TestClient, test_sessions: sessionmaker[Session]
) -> None:
    product_id = add_product(test_sessions, stock=1)
    headers = shopper_headers(client)
    payload = {
        "items": [{"product_id": str(product_id), "quantity": 1}],
        "address": "18 rue Didouche Mourad, Alger",
        "payment_method": "cash",
    }

    def submit(key: str):
        return client.post(
            "/api/v1/orders",
            json=payload,
            headers={**headers, "Idempotency-Key": key},
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(submit, ["last-unit-a", "last-unit-b"]))

    assert sorted(response.status_code for response in responses) == [201, 409]
    with test_sessions() as session:
        inventory = session.get(Inventory, product_id)
        assert inventory.on_hand == 1
        assert inventory.reserved == 1
        assert session.scalar(select(func.count()).select_from(Order)) == 1


def test_failed_checkout_rolls_back_all_rows_and_cancel_releases_stock(
    client: TestClient, test_sessions: sessionmaker[Session]
) -> None:
    product_id = add_product(test_sessions, stock=0)
    headers = shopper_headers(client)
    payload = {
        "items": [{"product_id": str(product_id), "quantity": 1}],
        "address": "18 rue Didouche Mourad, Alger",
        "payment_method": "cash",
    }
    failed = client.post(
        "/api/v1/orders",
        json=payload,
        headers={**headers, "Idempotency-Key": "empty-stock-1"},
    )
    assert failed.status_code == 409
    with test_sessions() as session:
        assert session.scalar(select(func.count()).select_from(Order)) == 0
        assert session.scalar(select(func.count()).select_from(OrderItem)) == 0
        assert (
            session.scalar(select(func.count()).select_from(InventoryReservation)) == 0
        )

    with test_sessions.begin() as session:
        inventory = session.get(Inventory, product_id)
        inventory.on_hand = 3
    payload = checkout_payload(product_id)
    created = client.post(
        "/api/v1/orders",
        json=payload,
        headers={**headers, "Idempotency-Key": "cancel-order-1"},
    )
    assert created.status_code == 201, created.text
    order_id = created.json()["id"]
    cancelled = client.post(f"/api/v1/orders/{order_id}/cancel", headers=headers)
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    conflict = client.post(f"/api/v1/orders/{order_id}/cancel", headers=headers)
    assert conflict.status_code == 409
    with test_sessions() as session:
        inventory = session.get(Inventory, product_id)
        reservation = session.scalar(select(InventoryReservation))
        assert inventory.reserved == 0
        assert reservation.status == "released"


def test_checkout_rejects_client_totals_and_other_shoppers_cannot_read_order(
    client: TestClient, test_sessions: sessionmaker[Session]
) -> None:
    product_id = add_product(test_sessions)
    headers = shopper_headers(client)
    payload = checkout_payload(product_id)
    rejected = client.post(
        "/api/v1/orders",
        json={**payload, "total": 0},
        headers={**headers, "Idempotency-Key": "client-total-1"},
    )
    assert rejected.status_code == 422

    created = client.post(
        "/api/v1/orders",
        json=payload,
        headers={**headers, "Idempotency-Key": "owner-order-1"},
    )
    register(client, {**SHOPPER, "email": "other-shopper@example.com"})
    other_token = access_token(client, "other-shopper@example.com", SHOPPER["password"])
    hidden = client.get(
        f"/api/v1/orders/{created.json()['id']}",
        headers={"Authorization": f"Bearer {other_token}"},
    )
    assert hidden.status_code == 404
