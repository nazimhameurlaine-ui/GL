from fastapi.testclient import TestClient

from tests.test_auth import SHOPPER, access_token, register


def test_address_crud_and_owner_scope(client: TestClient) -> None:
    register(client)
    owner_token = access_token(client, SHOPPER["email"], SHOPPER["password"])
    owner_headers = {"Authorization": f"Bearer {owner_token}"}
    payload = {
        "label": "Maison",
        "recipient_name": "Amine Client",
        "phone": "0555000000",
        "address_text": "18 rue Didouche Mourad, Alger",
        "city": "Alger",
        "postal_code": "16000",
        "is_default": True,
    }

    created = client.post("/api/v1/me/addresses", json=payload, headers=owner_headers)
    assert created.status_code == 201, created.text
    address_id = created.json()["id"]

    listing = client.get("/api/v1/me/addresses", headers=owner_headers)
    assert listing.status_code == 200
    assert len(listing.json()["items"]) == 2
    assert listing.json()["items"][0]["is_default"] is True

    changed = client.put(
        f"/api/v1/me/addresses/{address_id}",
        json={**payload, "label": "Bureau"},
        headers=owner_headers,
    )
    assert changed.status_code == 200
    assert changed.json()["label"] == "Bureau"

    register(client, {**SHOPPER, "email": "other@example.com"})
    other_token = access_token(client, "other@example.com", SHOPPER["password"])
    other_headers = {"Authorization": f"Bearer {other_token}"}
    hidden = client.put(
        f"/api/v1/me/addresses/{address_id}",
        json=payload,
        headers=other_headers,
    )
    assert hidden.status_code == 404

    deleted = client.delete(f"/api/v1/me/addresses/{address_id}", headers=owner_headers)
    assert deleted.status_code == 204
