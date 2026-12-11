from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.models import Category, Inventory, Product, User, VendorProfile


def test_catalog_is_public_paginated_and_hides_inactive(
    client: TestClient, test_sessions: sessionmaker[Session]
) -> None:
    with test_sessions.begin() as session:
        vendor_user = User(
            email="catalog-vendor@example.com",
            password_hash="not-used",
            name="Catalog Vendor",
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
        active_category = Category(
            name="Maison",
            slug="maison",
            active=True,
        )
        inactive_category = Category(
            name="Ancienne",
            slug="ancienne",
            active=False,
        )
        session.add_all([vendor, active_category, inactive_category])
        session.flush()
        active_product = Product(
            vendor_id=vendor.id,
            category_id=active_category.id,
            name="Lampe de table",
            vendor_display_name="Atelier Atlas",
            description="Lampe artisanale",
            image_url="/placeholder.svg",
            price_minor=123456,
            currency="DZD",
            active=True,
            low_stock_threshold=5,
        )
        inactive_product = Product(
            vendor_id=vendor.id,
            category_id=inactive_category.id,
            name="Produit caché",
            vendor_display_name="Atelier Atlas",
            description="Inactive category",
            image_url="/placeholder.svg",
            price_minor=100,
            currency="DZD",
            active=True,
        )
        session.add_all([active_product, inactive_product])
        session.flush()
        session.add_all(
            [
                Inventory(product_id=active_product.id, on_hand=10, reserved=3),
                Inventory(product_id=inactive_product.id, on_hand=7, reserved=0),
            ]
        )
        active_product_id = active_product.id
        inactive_product_id = inactive_product.id

    products = client.get("/api/v1/products?limit=1")
    assert products.status_code == 200
    data = products.json()
    assert data["total"] == 1
    assert data["items"][0]["price"] == "1234.56"
    assert data["items"][0]["stock"] == 10
    assert data["items"][0]["available"] == 7

    filtered = client.get("/api/v1/products?search=Lampe&category=maison")
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1

    assert client.get(f"/api/v1/products/{active_product_id}").status_code == 200
    assert client.get(f"/api/v1/products/{inactive_product_id}").status_code == 404
    categories = client.get("/api/v1/categories")
    assert [item["slug"] for item in categories.json()["items"]] == ["maison"]
