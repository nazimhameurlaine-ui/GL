from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.models import User

SHOPPER = {
    "name": "Amine Client",
    "email": "client@example.com",
    "password": "demo1234",
    "phone": "0555000000",
    "role": "shopper",
    "address": "18 rue Didouche Mourad, Alger",
}


def register(client: TestClient, payload: dict | None = None):
    return client.post("/api/v1/auth/register", json=payload or SHOPPER)


def access_token(client: TestClient, email: str, password: str) -> str:
    response = client.post(
        "/api/v1/auth/token",
        data={"username": email, "password": password},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_shopper_registration_and_login(client: TestClient) -> None:
    response = register(client)
    assert response.status_code == 201, response.text
    assert response.json()["account_status"] == "approved"
    assert "password_hash" not in response.json()

    token = access_token(client, SHOPPER["email"], SHOPPER["password"])
    profile = client.get("/api/v1/me", headers={"Authorization": f"Bearer {token}"})
    assert profile.status_code == 200
    assert profile.json()["email"] == SHOPPER["email"]


def test_vendor_is_pending_but_can_read_profile(client: TestClient) -> None:
    request = {
        **SHOPPER,
        "email": "vendor@example.com",
        "role": "vendor",
    }
    response = register(client, request)
    assert response.status_code == 201, response.text
    assert response.json()["account_status"] == "pending"

    token = access_token(client, request["email"], request["password"])
    profile = client.get("/api/v1/me", headers={"Authorization": f"Bearer {token}"})
    assert profile.status_code == 200
    assert profile.json()["account_status"] == "pending"


def test_blocked_account_token_is_rejected(
    client: TestClient, test_sessions: sessionmaker[Session]
) -> None:
    register(client)
    token = access_token(client, SHOPPER["email"], SHOPPER["password"])
    with test_sessions.begin() as session:
        user = session.query(User).filter_by(email=SHOPPER["email"]).one()
        user.account_status = "blocked"

    response = client.get("/api/v1/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "account_blocked"


def test_public_registration_rejects_staff_role(client: TestClient) -> None:
    response = register(client, {**SHOPPER, "role": "admin"})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
