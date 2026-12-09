from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import select

from app.core.exceptions import ConflictError
from app.models.bookings import Booking, Notification
from app.models.fertilizer import Dealer, DealerInventory, FertilizerProduct
from app.models.registry import RegistryFarmer, RegistryLandParcel
from app.schemas.bookings import BookingCreateRequest
from app.services.booking_service import BookingService
from app.services.notification_service import NotificationService
from app.tests.conftest import TestSessionLocal


class FailingSmsClient:
    def send_sms(self, to_mobile: str, body: str):
        raise RuntimeError("Simulated Exotel SMS outage")


def test_idempotency_duplicate_webhook_and_transaction_rollback(client, db):
    farmer = db.scalar(select(RegistryFarmer).where(RegistryFarmer.farmer_registration_id == "FR-2026-0002"))
    land_301 = db.scalar(
        select(RegistryLandParcel).where(
            RegistryLandParcel.farmer_id == farmer.id, RegistryLandParcel.survey_number == "301"
        )
    )
    urea = db.scalar(select(FertilizerProduct).where(FertilizerProduct.code == "UREA"))

    payload = {
        "farmer_id": farmer.id,
        "land_parcel_id": land_301.id,
        "fertilizer_id": urea.id,
        "quantity_bags": 5,
        "idempotency_key": "idem-duplicate-test-001",
        "confirmed": True,
    }
    r1 = client.post("/api/v1/bookings", json=payload)
    r2 = client.post("/api/v1/bookings", json=payload)
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r1.json()["booking_reference"] == r2.json()["booking_reference"]
    assert r1.json()["id"] == r2.json()["id"]

    # Booking rollback on invalid state (confirmed=False) does not alter stock
    inv_before = db.scalar(
        select(DealerInventory).where(
            DealerInventory.dealer_id == r1.json()["dealer_id"],
            DealerInventory.fertilizer_id == urea.id,
        )
    ).available_stock
    bad_book = client.post(
        "/api/v1/bookings",
        json={**payload, "idempotency_key": "idem-unconfirmed", "confirmed": False},
    )
    assert bad_book.status_code == 422
    db.expire_all()
    inv_after = db.scalar(
        select(DealerInventory).where(
            DealerInventory.dealer_id == r1.json()["dealer_id"],
            DealerInventory.fertilizer_id == urea.id,
        )
    ).available_stock
    assert inv_after == inv_before


def test_sms_failure_does_not_rollback_booking(db):
    farmer = db.scalar(select(RegistryFarmer).where(RegistryFarmer.farmer_registration_id == "FR-2026-0002"))
    land_301 = db.scalar(
        select(RegistryLandParcel).where(
            RegistryLandParcel.farmer_id == farmer.id, RegistryLandParcel.survey_number == "301"
        )
    )
    urea = db.scalar(select(FertilizerProduct).where(FertilizerProduct.code == "UREA"))

    svc = BookingService(notification_service=NotificationService(sms_client=FailingSmsClient()))
    booking = svc.create_booking(
        db,
        BookingCreateRequest(
            farmer_id=farmer.id,
            land_parcel_id=land_301.id,
            fertilizer_id=urea.id,
            quantity_bags=4,
            idempotency_key="sms-failure-resilient-001",
            confirmed=True,
        ),
    )
    assert booking.status == "CONFIRMED"
    notifs = list(db.scalars(select(Notification).where(Notification.booking_id == booking.id)))
    assert len(notifs) == 2
    assert all(n.status == "FAILED" for n in notifs)


def test_concurrent_eligibility_reservations(db):
    # Same farmer (FR-2026-0002) tries two concurrent bookings with different idempotency keys
    farmer = db.scalar(select(RegistryFarmer).where(RegistryFarmer.farmer_registration_id == "FR-2026-0002"))
    land_301 = db.scalar(
        select(RegistryLandParcel).where(
            RegistryLandParcel.farmer_id == farmer.id, RegistryLandParcel.survey_number == "301"
        )
    )
    urea = db.scalar(select(FertilizerProduct).where(FertilizerProduct.code == "UREA"))

    def worker(idx: int):
        with TestSessionLocal() as s:
            svc = BookingService()
            try:
                b = svc.create_booking(
                    s,
                    BookingCreateRequest(
                        farmer_id=farmer.id,
                        land_parcel_id=land_301.id,
                        fertilizer_id=urea.id,
                        quantity_bags=8,
                        idempotency_key=f"concurrent-elig-{idx}",
                        confirmed=True,
                    ),
                )
                return ("ok", b.id)
            except ConflictError as exc:
                return ("conflict", exc.error_code)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(worker, [1, 2]))

    oks = [r for r in results if r[0] == "ok"]
    conflicts = [r for r in results if r[0] == "conflict"]
    assert len(oks) == 1
    assert len(conflicts) == 1


def test_concurrent_stock_reservations(db):
    # Two different farmers compete for the last 6 bags at the only active dealer
    f2 = db.scalar(select(RegistryFarmer).where(RegistryFarmer.farmer_registration_id == "FR-2026-0002"))
    f4 = db.scalar(select(RegistryFarmer).where(RegistryFarmer.farmer_registration_id == "FR-2026-0004"))
    land_f2 = db.scalar(
        select(RegistryLandParcel).where(
            RegistryLandParcel.farmer_id == f2.id, RegistryLandParcel.survey_number == "301"
        )
    )
    land_f4 = db.scalar(
        select(RegistryLandParcel).where(
            RegistryLandParcel.farmer_id == f4.id, RegistryLandParcel.survey_number == "501"
        )
    )
    urea = db.scalar(select(FertilizerProduct).where(FertilizerProduct.code == "UREA"))

    # Keep only DLR-003 active with 6 available bags of Urea
    for d in db.scalars(select(Dealer)):
        d.is_active = d.dealer_code == "DLR-003"
        d.service_radius_km = 50.0
        db.add(d)
    d3 = db.scalar(select(Dealer).where(Dealer.dealer_code == "DLR-003"))
    inv = db.scalar(
        select(DealerInventory).where(
            DealerInventory.dealer_id == d3.id, DealerInventory.fertilizer_id == urea.id
        )
    )
    inv.total_stock = inv.reserved_stock + 6
    inv.available_stock = 6
    db.add(inv)
    db.commit()

    def worker(arg):
        farmer_id, land_id, idx = arg
        with TestSessionLocal() as s:
            svc = BookingService()
            try:
                b = svc.create_booking(
                    s,
                    BookingCreateRequest(
                        farmer_id=farmer_id,
                        land_parcel_id=land_id,
                        fertilizer_id=urea.id,
                        quantity_bags=5,
                        idempotency_key=f"concurrent-stock-{idx}",
                        confirmed=True,
                    ),
                )
                return ("ok", b.id)
            except ConflictError as exc:
                return ("conflict", exc.error_code)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(worker, [(f2.id, land_f2.id, 1), (f4.id, land_f4.id, 2)]))

    oks = [r for r in results if r[0] == "ok"]
    conflicts = [r for r in results if r[0] == "conflict"]
    assert len(oks) == 1
    assert len(conflicts) == 1


def test_end_to_end_simulator_first_call_second_call_crop_memory_and_15day_block(client):
    # FIRST CALL: Farmer 1 (9876543210), Survey 101 has no crop declared yet
    start1 = client.post("/api/v1/demo/calls/start", json={"caller_mobile": "9876543210"}).json()
    call1_id = start1["id"]
    assert start1["state"] == "LANGUAGE_SELECTION"

    # Press 2 for English -> prompts OTP
    s = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "2"}).json()
    assert s["state"] == "OTP_VERIFICATION"
    assert s["dev_otp_hint"] == "123456"

    # Enter OTP 123456 -> prompts land parcels
    s = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "123456"}).json()
    assert s["state"] == "LAND_SELECTION"

    # Press 1 for Survey 101 -> asks crop declaration (since none in KHARIF_2026)
    s = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "1"}).json()
    assert s["state"] == "CROP_DECLARATION"

    # Press 1 for Paddy -> asks fertilizer
    s = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "1"}).json()
    assert s["state"] == "FERTILIZER_SELECTION"

    # Press 1 for Urea -> reports 20 eligible bags, asks quantity
    s = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "1"}).json()
    assert s["state"] == "QUANTITY_INPUT"
    assert s["context_json"]["eligibility"]["eligible_bags"] == 20

    # Enter 8 bags -> reads summary, asks confirmation
    s = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "8"}).json()
    assert s["state"] == "BOOKING_CONFIRMATION"

    # Press 1 to confirm -> booking created!
    s = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "1"}).json()
    assert s["state"] == "CALL_COMPLETED"
    assert s["booking_id"] is not None
    assert "FB-" in s["context_json"]["booking_reference"]

    # SECOND CALL: Same farmer calls again -> crop is REMEMBERED, then 15-day restriction blocks booking
    start2 = client.post("/api/v1/demo/calls/start", json={"caller_mobile": "9876543210"}).json()
    call2_id = start2["id"]
    client.post(f"/api/v1/demo/calls/{call2_id}/input", json={"digits": "2"})
    client.post(f"/api/v1/demo/calls/{call2_id}/input", json={"digits": "123456"})
    s2 = client.post(f"/api/v1/demo/calls/{call2_id}/input", json={"digits": "1"}).json()
    assert s2["state"] == "CROP_CONFIRM_OR_CORRECT"
    assert "Paddy" in s2["prompt_text"]

    # Press 1 to continue with remembered Paddy -> blocked by 15-day restriction!
    s2_end = client.post(f"/api/v1/demo/calls/{call2_id}/input", json={"digits": "1"}).json()
    assert s2_end["state"] == "CALL_ENDED"
    assert s2_end["status"] == "REJECTED"
    assert "next booking" in s2_end["prompt_text"].lower()


def test_exotel_webhook_and_voicebot_websocket_poc(client):
    inc = client.post(
        "/api/v1/telephony/incoming",
        json={"CallSid": "EXO-POC-001", "From": "9876543210", "To": "0801234567"},
    )
    assert inc.status_code == 200
    assert inc.json()["state"] == "LANGUAGE_SELECTION"

    dtmf = client.post(
        "/api/v1/telephony/dtmf",
        json={"CallSid": "EXO-POC-001", "From": "9876543210", "Digits": "2"},
    )
    assert dtmf.status_code == 200
    assert dtmf.json()["state"] == "OTP_VERIFICATION"

    with client.websocket_connect("/api/v1/telephony/ws/voicebot") as ws:
        ws.send_json({"event": "start", "start": {"call_sid": "EXO-WS-001", "from": "9876543210"}})
        msg1 = ws.receive_json()
        assert msg1["event"] == "prompt"
        assert msg1["state"] == "LANGUAGE_SELECTION"
        ws.send_json({"event": "dtmf", "dtmf": {"digit": "2"}})
        msg2 = ws.receive_json()
        assert msg2["state"] == "OTP_VERIFICATION"
        ws.send_json({"event": "stop"})


def test_multilingual_prompts_and_chosen_language_call_flow(client):
    from app.integrations.elevenlabs.elevenlabs_client import MULTILINGUAL_PROMPTS

    en_keys = set(MULTILINGUAL_PROMPTS["en"].keys())
    assert set(MULTILINGUAL_PROMPTS["te"].keys()) == en_keys
    assert set(MULTILINGUAL_PROMPTS["hi"].keys()) == en_keys

    # Farmer chooses Telugu (1) and completes full flow in Telugu
    start_te = client.post("/api/v1/demo/calls/start", json={"caller_mobile": "9876543210"}).json()
    call_te_id = start_te["id"]

    s = client.post(f"/api/v1/demo/calls/{call_te_id}/input", json={"digits": "1"}).json()
    assert s["language"] == "te"
    assert s["state"] == "OTP_VERIFICATION"
    assert "ఓటీపీ" in s["prompt_text"]

    # Correct OTP -> Land selection in Telugu
    s = client.post(f"/api/v1/demo/calls/{call_te_id}/input", json={"digits": "123456"}).json()
    assert s["state"] == "LAND_SELECTION"
    assert "సర్వే నంబర్" in s["prompt_text"]

    # Land 1 -> Crop declaration in Telugu with Telugu crop names (వరి, పత్తి...)
    s = client.post(f"/api/v1/demo/calls/{call_te_id}/input", json={"digits": "1"}).json()
    assert s["state"] == "CROP_DECLARATION"
    assert "వరి" in s["prompt_text"]
    assert "Press " not in s["prompt_text"]

    # Crop 1 (Paddy) -> Fertilizer selection in Telugu
    s = client.post(f"/api/v1/demo/calls/{call_te_id}/input", json={"digits": "1"}).json()
    assert s["state"] == "FERTILIZER_SELECTION"
    assert "యూరియా" in s["prompt_text"]
    assert "Press " not in s["prompt_text"]

    # Fertilizer 1 (Urea) -> Quantity prompt in Telugu
    s = client.post(f"/api/v1/demo/calls/{call_te_id}/input", json={"digits": "1"}).json()
    assert s["state"] == "QUANTITY_INPUT"
    assert "బస్తాలు" in s["prompt_text"]

    # Invalid quantity -> error in Telugu
    s_bad_qty = client.post(f"/api/v1/demo/calls/{call_te_id}/input", json={"digits": "0"}).json()
    assert s_bad_qty["state"] == "QUANTITY_INPUT"
    assert "సున్నా" in s_bad_qty["prompt_text"]

    # Valid quantity -> booking summary in Telugu
    s = client.post(f"/api/v1/demo/calls/{call_te_id}/input", json={"digits": "5"}).json()
    assert s["state"] == "BOOKING_CONFIRMATION"
    assert "బుకింగ్ సారాంశం" in s["prompt_text"]

    # Confirm -> final confirmation in Telugu
    s = client.post(f"/api/v1/demo/calls/{call_te_id}/input", json={"digits": "1"}).json()
    assert s["state"] == "CALL_COMPLETED"
    assert "విజయవంతంగా పూర్తయింది" in s["prompt_text"]

    # Farmer chooses Hindi (3) on restricted farmer (9876543212) -> restriction message in Hindi
    start_hi = client.post("/api/v1/demo/calls/start", json={"caller_mobile": "9876543212"}).json()
    call_hi_id = start_hi["id"]
    s_hi = client.post(f"/api/v1/demo/calls/{call_hi_id}/input", json={"digits": "3"}).json()
    assert s_hi["language"] == "hi"
    assert "ओटीपी" in s_hi["prompt_text"]

    s_hi = client.post(f"/api/v1/demo/calls/{call_hi_id}/input", json={"digits": "123456"}).json()
    assert s_hi["state"] == "LAND_SELECTION"
    assert "सर्वे नंबर" in s_hi["prompt_text"]

    s_hi = client.post(f"/api/v1/demo/calls/{call_hi_id}/input", json={"digits": "1"}).json()
    assert s_hi["state"] == "CROP_CONFIRM_OR_CORRECT"
    assert "धान" in s_hi["prompt_text"]

    s_hi = client.post(f"/api/v1/demo/calls/{call_hi_id}/input", json={"digits": "1"}).json()
    assert s_hi["state"] == "CALL_ENDED"
    assert s_hi["status"] == "REJECTED"
    assert "अगली बुकिंग" in s_hi["prompt_text"]


def test_otp_two_extra_chances_and_call_exit_on_third_failure(client):
    # Start call in Hindi (3), fail OTP 3 times -> 2 retries then call exit
    start1 = client.post("/api/v1/demo/calls/start", json={"caller_mobile": "9876543210"}).json()
    call1_id = start1["id"]
    s = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "3"}).json()
    assert s["state"] == "OTP_VERIFICATION"
    assert s["otp_attempts"] == 0

    # 1st wrong OTP -> 2 chances remaining
    s1 = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "000001"}).json()
    assert s1["state"] == "OTP_VERIFICATION"
    assert s1["status"] == "ACTIVE"
    assert s1["otp_attempts"] == 1
    assert s1["context_json"]["otp_attempts_remaining"] == 2
    assert "2 प्रयास शेष" in s1["prompt_text"]

    # 2nd wrong OTP -> 1 chance remaining
    s2 = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "000002"}).json()
    assert s2["state"] == "OTP_VERIFICATION"
    assert s2["status"] == "ACTIVE"
    assert s2["otp_attempts"] == 2
    assert s2["context_json"]["otp_attempts_remaining"] == 1
    assert "1 प्रयास शेष" in s2["prompt_text"]

    # 3rd wrong OTP -> exits call
    s3 = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "000003"}).json()
    assert s3["state"] == "CALL_ENDED"
    assert s3["status"] == "REJECTED"
    assert s3["ended_at"] is not None
    assert s3["otp_attempts"] == 3
    assert s3["context_json"]["otp_attempts_remaining"] == 0
    assert "कॉल समाप्त" in s3["prompt_text"]

    # Subsequent correct OTP cannot revive ended call
    s4 = client.post(f"/api/v1/demo/calls/{call1_id}/input", json={"digits": "123456"}).json()
    assert s4["state"] == "CALL_ENDED"
    assert s4["status"] == "REJECTED"
    assert s4["otp_verified"] is False

    # Verify farmer CAN still succeed on the 3rd (last) chance in English (2)
    start2 = client.post("/api/v1/demo/calls/start", json={"caller_mobile": "9876543210"}).json()
    call2_id = start2["id"]
    client.post(f"/api/v1/demo/calls/{call2_id}/input", json={"digits": "2"})

    r1 = client.post(f"/api/v1/demo/calls/{call2_id}/input", json={"digits": "999991"}).json()
    assert r1["state"] == "OTP_VERIFICATION"
    assert "2 attempts remaining" in r1["prompt_text"]

    r2 = client.post(f"/api/v1/demo/calls/{call2_id}/input", json={"digits": "999992"}).json()
    assert r2["state"] == "OTP_VERIFICATION"
    assert "1 attempt remaining" in r2["prompt_text"]

    r3 = client.post(f"/api/v1/demo/calls/{call2_id}/input", json={"digits": "123456"}).json()
    assert r3["state"] == "LAND_SELECTION"
    assert r3["status"] == "ACTIVE"
    assert r3["otp_verified"] is True


def test_tts_endpoint_and_elevenlabs_telugu_fallback(client, monkeypatch):
    from app.core.config import get_settings
    from app.integrations.elevenlabs import elevenlabs_client as el_module

    # Mock mode TTS endpoint returns clean metadata
    resp = client.post(
        "/api/v1/telephony/tts",
        json={"text": "తెలుగు కోసం 1 నొక్కండి", "language": "te"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["voice_mode"] == "mock"
    assert body["language"] == "te"
    assert body["content_type"] == "audio/mpeg"

    # Verify ElevenLabs Telugu uses eleven_v3 + language_code=te + premade fallback on 402
    el_module._TTS_CACHE.clear()
    monkeypatch.setenv("VOICE_MODE", "elevenlabs")
    monkeypatch.setenv("ELEVENLABS_API_KEY", "test-key")
    monkeypatch.setenv("ELEVENLABS_VOICE_ID", "library_voice_402")
    get_settings.cache_clear()

    calls = []

    class DummyResponse:
        def __init__(self, status_code: int, content: bytes = b"", text: str = ""):
            self.status_code = status_code
            self.content = content
            self.text = text

    class DummyHttpxClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def post(self, url, headers=None, json=None):
            calls.append((url, json))
            if "library_voice_402" in url:
                return DummyResponse(402, text="paid_plan_required")
            return DummyResponse(200, content=b"ID3-telugu-mp3")

    monkeypatch.setattr(el_module.httpx, "Client", DummyHttpxClient)

    result = el_module.ElevenLabsClient().synthesize_speech("రైతు   స్వాగతం", language="te")
    assert result.mode == "elevenlabs"
    assert result.audio_base64 is not None
    assert len(calls) == 2
    assert el_module.DEFAULT_PREMADE_VOICE_ID in calls[1][0]
    assert calls[1][1]["model_id"] == "eleven_v3"
    assert calls[1][1]["language_code"] == "te"
    assert calls[1][1]["voice_settings"]["use_speaker_boost"] is True

    get_settings.cache_clear()

