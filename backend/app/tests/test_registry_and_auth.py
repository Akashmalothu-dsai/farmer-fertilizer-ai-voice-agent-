from app.core.config import get_settings
from app.integrations.otp.otp_client import OtpClient


def test_registered_mobile_lookup(client):
    resp = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "+91 98765-43210"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "FOUND_SINGLE"
    assert data["otp_required"] is True
    assert data["farmer"]["farmer_registration_id"] == "FR-2026-0001"


def test_unregistered_mobile_lookup(client):
    resp = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9999999999"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "NOT_FOUND"
    assert data["farmer"] is None
    assert "not linked" in data["message"].lower()


def test_inactive_farmer_lookup(client):
    resp = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543214"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "INACTIVE"
    assert data["farmer"] is None


def test_multiple_records_on_one_mobile(client):
    resp1 = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543215"})
    assert resp1.status_code == 200
    d1 = resp1.json()
    assert d1["status"] == "FOUND_MULTIPLE"
    assert d1["requires_registration_id"] is True
    assert d1["farmer"] is None  # Never reveal private info before identification

    resp2 = client.post(
        "/api/v1/registry/lookup-mobile",
        json={"mobile_number": "9876543215", "farmer_registration_id": "FR-2026-0007"},
    )
    assert resp2.status_code == 200
    d2 = resp2.json()
    assert d2["status"] == "FOUND_SINGLE"
    assert d2["farmer"]["farmer_registration_id"] == "FR-2026-0007"


def test_otp_success_and_failure_and_prod_guard(client, monkeypatch):
    lookup = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543210"}).json()
    farmer_id = lookup["farmer"]["id"]

    send_resp = client.post(
        "/api/v1/auth/send-otp",
        json={"farmer_id": farmer_id, "mobile_number": "9876543210"},
    )
    assert send_resp.status_code == 200
    assert send_resp.json()["dev_otp"] == "123456"

    bad_resp = client.post(
        "/api/v1/auth/verify-otp",
        json={"farmer_id": farmer_id, "otp": "000000"},
    )
    assert bad_resp.status_code == 200
    assert bad_resp.json()["verified"] is False

    ok_resp = client.post(
        "/api/v1/auth/verify-otp",
        json={"farmer_id": farmer_id, "otp": "123456"},
    )
    assert ok_resp.status_code == 200
    assert ok_resp.json()["verified"] is True

    # Ensure fixed OTP is disabled in production mode
    monkeypatch.setenv("APP_ENV", "production")
    get_settings.cache_clear()
    try:
        otp_client = OtpClient()
        prod_dispatch = otp_client.generate_otp("9876543210")
        assert prod_dispatch.mode == "live"
        assert prod_dispatch.dev_hint is None
        assert otp_client.verify_code(expected_code=prod_dispatch.otp_code, submitted_code="123456") is (
            prod_dispatch.otp_code == "123456"
        )
    finally:
        monkeypatch.setenv("APP_ENV", "development")
        get_settings.cache_clear()


def test_multiple_land_parcels_and_unauthorized_access(client):
    lookup = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543210"}).json()
    farmer_id = lookup["farmer"]["id"]
    lands_resp = client.get(f"/api/v1/farmers/{farmer_id}/lands")
    assert lands_resp.status_code == 200
    lands = lands_resp.json()
    assert len(lands) == 2
    assert {l["survey_number"] for l in lands} == {"101", "202"}

    # Farmer 2 trying to access Farmer 1's land parcel must fail with 403
    f2 = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543211"}).json()["farmer"]
    forbidden_resp = client.get(f"/api/v1/lands/{lands[0]['id']}?farmer_id={f2['id']}")
    assert forbidden_resp.status_code == 403
