from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.core.security import create_access_token
from app.models import User, VendorProfile
from tests.test_auth import SHOPPER, access_token, register


def create_admin(test_sessions: sessionmaker[Session]) -> UUID:
    with test_sessions.begin() as session:
        admin = User(
            email="admin-account@example.com",
            password_hash="unused",
            name="Admin Account",
            role="admin",
            account_status="approved",
        )
        session.add(admin)
        session.flush()
        return admin.id


def test_admin_approves_and_blocks_accounts_and_creates_staff(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    vendor_data = {**SHOPPER, "email": "approval-vendor@example.com", "role": "vendor"}
    register(client, vendor_data)
    vendor_token = access_token(client, vendor_data["email"], vendor_data["password"])
    vendor_headers = {"Authorization": f"Bearer {vendor_token}"}
    admin_id = create_admin(test_sessions)
    admin_headers = {"Authorization": f"Bearer {create_access_token(admin_id)}"}

    pending = client.get(
        "/api/v1/admin/users?role=vendor&account_status=pending",
        headers=admin_headers,
    )
    assert pending.status_code == 200
    assert pending.json()["total"] == 1
    vendor_id = pending.json()["items"][0]["id"]

    approved = client.post(
        f"/api/v1/admin/users/{vendor_id}/approve",
        headers=admin_headers,
    )
    assert approved.status_code == 200
    assert approved.json()["account_status"] == "approved"
    assert (
        client.get("/api/v1/vendor/products", headers=vendor_headers).status_code == 200
    )
    with test_sessions() as session:
        profile = session.scalar(
            select(VendorProfile).where(VendorProfile.user_id == UUID(vendor_id))
        )
        assert profile.approval_status == "approved"

    blocked = client.post(
        f"/api/v1/admin/users/{vendor_id}/block",
        headers=admin_headers,
    )
    assert blocked.status_code == 200
    rejected = client.get("/api/v1/me", headers=vendor_headers)
    assert rejected.status_code == 403
    assert rejected.json()["error"]["code"] == "account_blocked"
    self_block = client.post(
        f"/api/v1/admin/users/{admin_id}/block",
        headers=admin_headers,
    )
    assert self_block.status_code == 409

    staff = client.post(
        "/api/v1/admin/staff",
        json={
            "name": "Warehouse Staff",
            "email": "warehouse-staff@example.com",
            "phone": "0555000001",
            "password": "staff-password-1",
            "role": "warehouse",
        },
        headers=admin_headers,
    )
    assert staff.status_code == 201
    assert staff.json()["account_status"] == "approved"
    assert staff.json()["role"] == "warehouse"


def test_admin_manages_catalog_and_views_sales_summary(
    client: TestClient,
    test_sessions: sessionmaker[Session],
) -> None:
    admin_id = create_admin(test_sessions)
    headers = {"Authorization": f"Bearer {create_access_token(admin_id)}"}
    vendor_data = {
        **SHOPPER,
        "email": "catalog-admin-vendor@example.com",
        "role": "vendor",
    }
    register(client, vendor_data)
    with test_sessions() as session:
        vendor_user = session.scalar(
            select(User).where(User.email == vendor_data["email"])
        )
        vendor_profile = session.scalar(
            select(VendorProfile).where(VendorProfile.user_id == vendor_user.id)
        )

    category_response = client.post(
        "/api/v1/admin/categories",
        json={"name": "Admin category", "slug": "admin-category", "active": True},
        headers=headers,
    )
    assert category_response.status_code == 201, category_response.text
    category_id = category_response.json()["id"]
    duplicate = client.post(
        "/api/v1/admin/categories",
        json={"name": "Admin category", "slug": "admin-category", "active": True},
        headers=headers,
    )
    assert duplicate.status_code == 409

    product = client.post(
        "/api/v1/admin/products",
        json={
            "vendor_id": str(vendor_profile.id),
            "category_id": category_id,
            "name": "Admin product",
            "vendor_display_name": "Seller Shop",
            "description": "Admin-managed product",
            "image_url": "/admin-product.png",
            "price": "250.75",
            "active": True,
        },
        headers=headers,
    )
    assert product.status_code == 201, product.text
    assert product.json()["price"] == "250.75"

    changed = client.put(
        f"/api/v1/admin/categories/{category_id}",
        json={
            "name": "Disabled category",
            "slug": "disabled-category",
            "active": False,
        },
        headers=headers,
    )
    assert changed.status_code == 200
    public_list = client.get("/api/v1/products")
    assert public_list.json()["total"] == 0

    product_list = client.get("/api/v1/admin/products", headers=headers)
    assert product_list.status_code == 200
    assert product_list.json()["total"] == 1
    summary = client.get("/api/v1/admin/reports/sales", headers=headers)
    assert summary.status_code == 200
    assert summary.json() == {
        "delivered_orders": 0,
        "gross_sales": "0.00",
        "currency": "DZD",
    }
