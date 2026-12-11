from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.core.security import create_access_token
from app.models import Category, User, VendorProfile


def create_vendor(test_sessions: sessionmaker[Session], email: str, name: str) -> UUID:
    with test_sessions.begin() as session:
        user = User(
            email=email,
            password_hash="unused",
            name=name,
            role="vendor",
            account_status="approved",
        )
        session.add(user)
        session.flush()
        profile = VendorProfile(
            user_id=user.id,
            approval_status="approved",
            pickup_address="Alger",
        )
        session.add(profile)
        session.flush()
        return user.id


def test_vendor_can_manage_only_owned_products(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    vendor_id = create_vendor(test_sessions, "seller@example.com", "Seller")
    other_vendor_id = create_vendor(
        test_sessions, "other-seller@example.com", "Other Seller"
    )
    with test_sessions.begin() as session:
        category = Category(name="Vendor category", slug="vendor-category", active=True)
        session.add(category)
        session.flush()
        category_id = category.id

    headers = {"Authorization": f"Bearer {create_access_token(vendor_id)}"}
    other_headers = {"Authorization": f"Bearer {create_access_token(other_vendor_id)}"}
    product_data = {
        "category_id": str(category_id),
        "name": "Vendor item",
        "description": "Owned product",
        "image_url": "/vendor.png",
        "price": "1400.50",
        "low_stock_threshold": 4,
        "active": True,
    }
    created = client.post(
        "/api/v1/vendor/products",
        json=product_data,
        headers=headers,
    )
    assert created.status_code == 201, created.text
    assert created.json()["price"] == "1400.50"
    assert created.json()["stock"] == 0
    product_id = created.json()["id"]

    listing = client.get("/api/v1/vendor/products", headers=headers)
    assert listing.status_code == 200
    assert listing.json()["total"] == 1

    forbidden = client.put(
        f"/api/v1/vendor/products/{product_id}",
        json={**product_data, "name": "Taken over"},
        headers=other_headers,
    )
    assert forbidden.status_code == 404

    updated = client.put(
        f"/api/v1/vendor/products/{product_id}",
        json={**product_data, "price": "1500.00", "active": False},
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["price"] == "1500.00"
    assert client.get(f"/api/v1/products/{product_id}").status_code == 404
