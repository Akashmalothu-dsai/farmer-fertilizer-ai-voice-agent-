from sqlalchemy import select

from app.models.crops import CropCatalog, CropDeclarationHistory, Season


def test_crop_declaration_retrieval_new_season_and_correction_history(client, db):
    farmer = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543210"}).json()["farmer"]
    lands = client.get(f"/api/v1/farmers/{farmer['id']}/lands").json()
    land_101 = next(l for l in lands if l["survey_number"] == "101")
    crops = client.get("/api/v1/crops").json()
    paddy = next(c for c in crops if c["code"] == "PADDY")
    cotton = next(c for c in crops if c["code"] == "COTTON")

    # 1. First crop declaration
    decl_resp = client.post(
        f"/api/v1/lands/{land_101['id']}/crop-declaration",
        json={"farmer_id": farmer["id"], "crop_id": paddy["id"]},
    )
    assert decl_resp.status_code == 200
    decl = decl_resp.json()
    assert decl["crop"]["code"] == "PADDY"
    assert decl["source"] == "FARMER_DECLARED"
    assert decl["version"] == 1

    # Duplicate declaration in same season rejected
    dup_resp = client.post(
        f"/api/v1/lands/{land_101['id']}/crop-declaration",
        json={"farmer_id": farmer["id"], "crop_id": cotton["id"]},
    )
    assert dup_resp.status_code == 409

    # 2. Existing crop retrieval
    get_resp = client.get(f"/api/v1/lands/{land_101['id']}/crop-declaration?farmer_id={farmer['id']}")
    assert get_resp.status_code == 200
    assert get_resp.json()["crop"]["code"] == "PADDY"

    # 3. New season allows fresh crop declaration on same land
    rabi = db.scalar(select(Season).where(Season.code == "RABI_2025"))
    rabi_resp = client.post(
        f"/api/v1/lands/{land_101['id']}/crop-declaration",
        json={"farmer_id": farmer["id"], "crop_id": cotton["id"], "season_id": rabi.id},
    )
    assert rabi_resp.status_code == 200
    assert rabi_resp.json()["crop"]["code"] == "COTTON"

    # 4. Crop correction preserves history without silently overwriting
    corr_resp = client.post(
        f"/api/v1/lands/{land_101['id']}/crop-correction",
        json={"farmer_id": farmer["id"], "crop_id": cotton["id"]},
    )
    assert corr_resp.status_code == 200
    corr = corr_resp.json()
    assert corr["version"] == 2
    assert corr["crop"]["code"] == "COTTON"
    assert len(corr["history"]) == 2
    actions = [h["action"] for h in sorted(corr["history"], key=lambda x: x["version"])]
    assert actions == ["INITIAL", "CORRECTION"]
    history_rows = list(
        db.scalars(select(CropDeclarationHistory).where(CropDeclarationHistory.crop_declaration_id == corr["id"]))
    )
    assert len(history_rows) == 2


def test_eligibility_calculation_and_above_eligibility_rejection(client, db):
    farmer = client.post("/api/v1/registry/lookup-mobile", json={"mobile_number": "9876543211"}).json()["farmer"]
    lands = client.get(f"/api/v1/farmers/{farmer['id']}/lands").json()
    land_301 = next(l for l in lands if l["survey_number"] == "301")  # 3.00 acres, PADDY declared
    ferts = client.get("/api/v1/fertilizers").json()
    urea = next(f for f in ferts if f["code"] == "UREA")

    calc_resp = client.post(
        "/api/v1/eligibility/calculate",
        json={
            "farmer_id": farmer["id"],
            "land_parcel_id": land_301["id"],
            "fertilizer_id": urea["id"],
        },
    )
    assert calc_resp.status_code == 200
    calc = calc_resp.json()
    # 3.00 acres * 5.00 bags/acre = 15 bags
    assert calc["eligible_bags"] == 15
    assert calc["confirmed_booked_bags"] == 0
    assert calc["remaining_bags"] == 15
    assert calc["is_illustrative"] is True

    # Quantity above eligibility (16 > 15) must fail validation
    val_resp = client.post(
        "/api/v1/bookings/validate",
        json={
            "farmer_id": farmer["id"],
            "land_parcel_id": land_301["id"],
            "fertilizer_id": urea["id"],
            "quantity_bags": 16,
        },
    )
    assert val_resp.status_code == 200
    assert val_resp.json()["valid"] is False
    assert "exceeds" in val_resp.json()["reason"].lower()

    # Missing eligibility configuration for a new crop without policy must fail (never invent a value)
    new_crop = CropCatalog(
        code="TURMERIC", name_en="Turmeric", name_te="పసుపు", name_hi="हल्दी", dtmf_option=9, is_active=True
    )
    db.add(new_crop)
    db.commit()
    missing_policy_resp = client.post(
        "/api/v1/eligibility/calculate",
        json={
            "farmer_id": farmer["id"],
            "land_parcel_id": land_301["id"],
            "fertilizer_id": urea["id"],
            "crop_id": new_crop.id,
        },
    )
    assert missing_policy_resp.status_code == 404
