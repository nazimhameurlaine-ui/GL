from datetime import date, timedelta
from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.core.security import create_access_token
from app.models import (
    Delivery,
    DriverProfile,
    Inventory,
    InventoryReservation,
    Order,
    OrderStatusHistory,
    Payment,
    StockMovement,
    User,
    VendorFulfillment,
    VendorProfile,
)
from tests.test_auth import SHOPPER, access_token, register
from tests.test_orders import add_product


def create_staff(test_sessions: sessionmaker[Session], role: str, suffix: str = ""):
    with test_sessions.begin() as session:
        email_suffix = f"-{suffix}" if suffix else ""
        user = User(
            email=f"{role}{email_suffix}-staff@example.com",
            password_hash="unused",
            name=f"{role.title()} Staff",
            role=role,
            account_status="approved",
        )
        session.add(user)
        session.flush()
        profile = None
        if role == "driver":
            profile = DriverProfile(
                user_id=user.id,
                approval_status="approved",
                available=True,
            )
            session.add(profile)
            session.flush()
        elif role == "vendor":
            profile = VendorProfile(
                user_id=user.id,
                approval_status="approved",
                pickup_address="Alger",
            )
            session.add(profile)
            session.flush()
        return user.id, profile.id if profile else None


def token_for(user_id: UUID) -> str:
    return create_access_token(user_id)


def test_warehouse_vendor_driver_and_cash_delivery_flow(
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
            "payment_method": "cash",
        },
        headers={**shopper_headers, "Idempotency-Key": "workflow-order-1"},
    )
    assert checkout.status_code == 201, checkout.text
    order_id = checkout.json()["id"]

    warehouse_id, _ = create_staff(test_sessions, "warehouse")
    driver_user_id, driver_profile_id = create_staff(test_sessions, "driver")
    warehouse_headers = {"Authorization": f"Bearer {token_for(warehouse_id)}"}
    driver_headers = {"Authorization": f"Bearer {token_for(driver_user_id)}"}
    driver_response = client.get("/api/v1/warehouse/drivers", headers=warehouse_headers)
    assert driver_response.status_code == 200
    assert driver_response.json()["total"] == 1

    confirmed = client.post(
        f"/api/v1/warehouse/orders/{order_id}/confirm",
        headers=warehouse_headers,
    )
    assert confirmed.status_code == 200
    assert confirmed.json()["status"] == "confirmed"

    assigned = client.put(
        f"/api/v1/orders/{order_id}/delivery",
        json={
            "driver_id": str(driver_profile_id),
            "planned_date": (date.today() + timedelta(days=1)).isoformat(),
        },
        headers=warehouse_headers,
    )
    assert assigned.status_code == 200, assigned.text
    delivery_id = assigned.json()["id"]

    other_driver_id, _ = create_staff(test_sessions, "driver", "other")
    other_driver_headers = {"Authorization": f"Bearer {token_for(other_driver_id)}"}
    hidden = client.patch(
        f"/api/v1/driver/deliveries/{delivery_id}/status",
        json={"status": "shipped"},
        headers=other_driver_headers,
    )
    assert hidden.status_code == 404

    deliveries = client.get("/api/v1/driver/deliveries", headers=driver_headers)
    assert deliveries.status_code == 200
    assert deliveries.json()["total"] == 1

    shipped = client.patch(
        f"/api/v1/driver/deliveries/{delivery_id}/status",
        json={"status": "shipped"},
        headers=driver_headers,
    )
    assert shipped.status_code == 200, shipped.text
    assert shipped.json()["order"]["status"] == "shipped"

    wrong_cash = client.post(
        f"/api/v1/driver/deliveries/{delivery_id}/cash-collection",
        json={"amount": "523.44"},
        headers=driver_headers,
    )
    assert wrong_cash.status_code == 409
    collected = client.post(
        f"/api/v1/driver/deliveries/{delivery_id}/cash-collection",
        json={"amount": "523.45"},
        headers=driver_headers,
    )
    assert collected.status_code == 200
    assert collected.json()["status"] == "collected"

    delivered = client.patch(
        f"/api/v1/driver/deliveries/{delivery_id}/status",
        json={"status": "delivered"},
        headers=driver_headers,
    )
    assert delivered.status_code == 200
    assert delivered.json()["order"]["status"] == "delivered"

    with test_sessions() as session:
        inventory = session.get(Inventory, product_id)
        order = session.get(Order, UUID(order_id))
        payment = session.scalar(select(Payment).where(Payment.order_id == order.id))
        delivery = session.scalar(select(Delivery).where(Delivery.order_id == order.id))
        reservation = session.scalar(select(InventoryReservation))
        movement = session.scalar(
            select(StockMovement).where(StockMovement.order_id == order.id)
        )
        history = list(
            session.scalars(
                select(OrderStatusHistory)
                .where(OrderStatusHistory.order_id == order.id)
                .order_by(OrderStatusHistory.changed_at, OrderStatusHistory.id)
            )
        )
        driver = session.get(DriverProfile, driver_profile_id)
        assert inventory.on_hand == 1
        assert inventory.reserved == 0
        assert order.status == "delivered"
        assert payment.status == "collected"
        assert payment.collected_by == driver_user_id
        assert delivery.delivered_at is not None
        assert reservation.status == "consumed"
        assert movement.quantity_delta == -1
        assert [row.status for row in history] == [
            "pending",
            "confirmed",
            "shipped",
            "delivered",
        ]
        assert driver.available is True


def test_vendor_fulfillment_is_owned_and_does_not_block_confirmation(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    product_id = add_product(test_sessions)
    register(client)
    shopper_headers = {
        "Authorization": f"Bearer {access_token(client, SHOPPER['email'], SHOPPER['password'])}"
    }
    checkout = client.post(
        "/api/v1/orders",
        json={
            "items": [{"product_id": str(product_id), "quantity": 1}],
            "address": "18 rue Didouche Mourad, Alger",
            "payment_method": "cash",
        },
        headers={**shopper_headers, "Idempotency-Key": "vendor-order-1"},
    )
    order_id = checkout.json()["id"]

    with test_sessions() as session:
        vendor_id = session.scalar(
            select(User.id).where(User.email == "order-vendor@example.com")
        )
    vendor_headers = {"Authorization": f"Bearer {token_for(vendor_id)}"}
    orders = client.get("/api/v1/vendor/orders", headers=vendor_headers)
    assert orders.status_code == 200
    assert orders.json()["total"] == 1
    fulfillment_id = orders.json()["items"][0]["fulfillment_id"]
    ready = client.patch(
        f"/api/v1/vendor/fulfillments/{fulfillment_id}",
        json={"status": "ready"},
        headers=vendor_headers,
    )
    assert ready.status_code == 200
    assert ready.json()["fulfillment_status"] == "ready"

    other_vendor_id, _ = create_staff(test_sessions, "vendor")
    other_headers = {"Authorization": f"Bearer {token_for(other_vendor_id)}"}
    hidden = client.patch(
        f"/api/v1/vendor/fulfillments/{fulfillment_id}",
        json={"status": "ready"},
        headers=other_headers,
    )
    assert hidden.status_code == 404

    warehouse_id, _ = create_staff(test_sessions, "warehouse")
    confirmed = client.post(
        f"/api/v1/warehouse/orders/{order_id}/confirm",
        headers={"Authorization": f"Bearer {token_for(warehouse_id)}"},
    )
    assert confirmed.status_code == 200
    with test_sessions() as session:
        fulfillment = session.get(VendorFulfillment, UUID(fulfillment_id))
        assert fulfillment.status == "ready"


def test_pending_vendor_cannot_perform_vendor_actions(client: TestClient) -> None:
    vendor_data = {**SHOPPER, "email": "pending-vendor@example.com", "role": "vendor"}
    register(client, vendor_data)
    token = access_token(client, vendor_data["email"], vendor_data["password"])
    response = client.get(
        "/api/v1/vendor/products",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "account_pending"
