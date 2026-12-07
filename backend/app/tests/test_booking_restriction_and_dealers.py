from sqlalchemy import select

from app.models.fertilizer import Dealer, DealerInventory, FertilizerProduct
from app.models.registry import RegistryFarmer, RegistryLandParcel
from app.services.dealer_assignment_service import DealerAssignmentService


def test_fifteen_day_booking_restriction_and_post_restriction_booking(client):
    # FR-2026-0003 has a recent booking (5 days ago) -> restricted
    f3 = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543212"}).json()["farmer"]
    land_401 = client.get(f"/api/v1/farmers/{f3['id']}/lands").json()[0]
    urea = next(f for f in client.get("/api/v1/fertilizers").json() if f["code"] == "UREA")

    val_restricted = client.post(
        "/api/v1/bookings/validate",
        json={
            "farmer_id": f3["id"],
            "land_parcel_id": land_401["id"],
            "fertilizer_id": urea["id"],
            "quantity_bags": 2,
        },
    )
    assert val_restricted.status_code == 200
    assert val_restricted.json()["valid"] is False
    assert val_restricted.json()["restriction_active"] is True
    assert val_restricted.json()["next_eligible_booking_date"] is not None

    create_restricted = client.post(
        "/api/v1/bookings",
        json={
            "farmer_id": f3["id"],
            "land_parcel_id": land_401["id"],
            "fertilizer_id": urea["id"],
            "quantity_bags": 2,
            "idempotency_key": "test-restricted-fr0003",
            "confirmed": True,
        },
    )
    assert create_restricted.status_code == 409
    assert create_restricted.json()["error_code"] == "BOOKING_RESTRICTED_15_DAYS"

    # FR-2026-0004 booked 25 days ago -> allowed to book again!
    f4 = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543213"}).json()["farmer"]
    land_501 = client.get(f"/api/v1/farmers/{f4['id']}/lands").json()[0]
    book_ok = client.post(
        "/api/v1/bookings",
        json={
            "farmer_id": f4["id"],
            "land_parcel_id": land_501["id"],
            "fertilizer_id": urea["id"],
            "quantity_bags": 3,
            "idempotency_key": "test-allowed-after-15d-fr0004",
            "confirmed": True,
        },
    )
    assert book_ok.status_code == 200
    assert book_ok.json()["status"] == "CONFIRMED"


def test_dealer_distance_workload_stock_and_no_suitable_dealer(client, db):
    farmer = db.scalar(select(RegistryFarmer).where(RegistryFarmer.farmer_registration_id == "FR-2026-0002"))
    land_301 = db.scalar(
        select(RegistryLandParcel).where(
            RegistryLandParcel.farmer_id == farmer.id,
            RegistryLandParcel.survey_number == "301",
        )
    )
    urea = db.scalar(select(FertilizerProduct).where(FertilizerProduct.code == "UREA"))

    svc = DealerAssignmentService()
    ranked = svc.rank_eligible_dealers(db, land_301, urea.id, quantity_bags=5)
    assert len(ranked) >= 2
    # DLR-002 is right in Sattenapalli (~0.85 km from Survey 301) with 0 active bookings
    assert ranked[0].dealer.dealer_code == "DLR-002"

    # If DLR-002 stock drops below requested quantity, it must be excluded
    inv_d2 = db.scalar(
        select(DealerInventory).where(
            DealerInventory.dealer_id == ranked[0].dealer.id,
            DealerInventory.fertilizer_id == urea.id,
        )
    )
    inv_d2.total_stock = 2
    inv_d2.reserved_stock = 0
    inv_d2.available_stock = 2
    db.add(inv_d2)
    db.commit()

    ranked_after_stock = svc.rank_eligible_dealers(db, land_301, urea.id, quantity_bags=5)
    assert all(c.dealer.dealer_code != "DLR-002" for c in ranked_after_stock)

    # Test workload tie-breaking: set all dealers inactive except two equidistant dealers
    dealers = list(db.scalars(select(Dealer)))
    for d in dealers:
        d.is_active = False
        db.add(d)
    db.commit()

    # No suitable dealer left
    assert svc.rank_eligible_dealers(db, land_301, urea.id, quantity_bags=5) == []
    resp_none = client.post(
        "/api/v1/bookings",
        json={
            "farmer_id": farmer.id,
            "land_parcel_id": land_301.id,
            "fertilizer_id": urea.id,
            "quantity_bags": 5,
            "idempotency_key": "test-no-dealer",
            "confirmed": True,
        },
    )
    assert resp_none.status_code == 409
    assert resp_none.json()["error_code"] == "NO_SUITABLE_DEALER"


def test_dealer_workload_ranking_and_cancellation_releases_stock_and_restriction(client, db):
    # Create two equidistant active dealers with identical stock, one with higher workload
    from datetime import date

    from app.models.bookings import Booking
    from app.models.fertilizer import EligibilityCalculation, EligibilityPolicy

    farmer = db.scalar(select(RegistryFarmer).where(RegistryFarmer.farmer_registration_id == "FR-2026-0002"))
    land_301 = db.scalar(
        select(RegistryLandParcel).where(
            RegistryLandParcel.farmer_id == farmer.id, RegistryLandParcel.survey_number == "301"
        )
    )
    urea = db.scalar(select(FertilizerProduct).where(FertilizerProduct.code == "UREA"))

    for d in db.scalars(select(Dealer)):
        d.is_active = d.dealer_code in ("DLR-001", "DLR-003")
        if d.is_active:
            d.latitude = land_301.latitude
            d.longitude = land_301.longitude
            d.service_radius_km = 25.0
        db.add(d)
    db.commit()

    # DLR-003 has 2 seeded confirmed bookings while DLR-001 has 0 -> DLR-001 must rank first
    ranked = DealerAssignmentService().rank_eligible_dealers(db, land_301, urea.id, quantity_bags=3)
    assert len(ranked) == 2
    assert ranked[0].dealer.dealer_code == "DLR-001"
    assert ranked[0].active_bookings < ranked[1].active_bookings

    # Book for FR-2026-0002, verify 15-day restriction triggers, then cancel and verify stock + restriction released
    book = client.post(
        "/api/v1/bookings",
        json={
            "farmer_id": farmer.id,
            "land_parcel_id": land_301.id,
            "fertilizer_id": urea.id,
            "quantity_bags": 5,
            "idempotency_key": "cancel-release-test-001",
            "confirmed": True,
        },
    ).json()
    assert book["status"] == "CONFIRMED"

    inv_after_book = client.get(f"/api/v1/dealers/{book['dealer_id']}/inventory").json()
    urea_after_book = next(i for i in inv_after_book if i["fertilizer_id"] == urea.id)
    assert urea_after_book["reserved_stock"] == 5

    # Blocked by 15-day restriction before cancellation
    val_blocked = client.post(
        "/api/v1/bookings/validate",
        json={
            "farmer_id": farmer.id,
            "land_parcel_id": land_301.id,
            "fertilizer_id": urea.id,
            "quantity_bags": 2,
        },
    ).json()
    assert val_blocked["restriction_active"] is True

    # Cancel booking -> releases stock AND removes 15-day restriction!
    cancelled = client.post(f"/api/v1/bookings/{book['id']}/cancel", json={"reason": "Test cancel"}).json()
    assert cancelled["status"] == "CANCELLED"

    inv_after_cancel = client.get(f"/api/v1/dealers/{book['dealer_id']}/inventory").json()
    urea_after_cancel = next(i for i in inv_after_cancel if i["fertilizer_id"] == urea.id)
    assert urea_after_cancel["reserved_stock"] == 0

    val_after_cancel = client.post(
        "/api/v1/bookings/validate",
        json={
            "farmer_id": farmer.id,
            "land_parcel_id": land_301.id,
            "fertilizer_id": urea.id,
            "quantity_bags": 2,
        },
    ).json()
    assert val_after_cancel["restriction_active"] is False
    assert val_after_cancel["valid"] is True
