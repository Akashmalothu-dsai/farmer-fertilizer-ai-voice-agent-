import argparse
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select, text  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.core.security import get_password_hash  # noqa: E402
from app.database.session import SessionLocal  # noqa: E402
from app.models.admin import AuditLog, Role, User  # noqa: E402
from app.models.bookings import (  # noqa: E402
    Booking,
    CallSession,
    Notification,
    NotificationOutbox,
)
from app.models.crops import (  # noqa: E402
    CropCatalog,
    CropDeclaration,
    CropDeclarationHistory,
    Season,
)
from app.models.fertilizer import (  # noqa: E402
    Dealer,
    DealerInventory,
    EligibilityCalculation,
    EligibilityPolicy,
    FertilizerProduct,
)
from app.models.registry import (  # noqa: E402
    RegistryFarmer,
    RegistryLandHistory,
    RegistryLandParcel,
)


def reset_all_tables(db: Session) -> None:
    tables = [
        "audit_logs",
        "notification_outbox",
        "notifications",
        "bookings",
        "call_sessions",
        "eligibility_calculations",
        "eligibility_policies",
        "dealer_inventory",
        "crop_declaration_history",
        "crop_declarations",
        "registry_land_history",
        "registry_land_parcels",
        "registry_farmers",
        "fertilizer_products",
        "crop_catalog",
        "seasons",
        "users",
        "roles",
        "dealers",
    ]
    db.execute(text(f"TRUNCATE TABLE {', '.join(tables)} RESTART IDENTITY CASCADE"))
    db.commit()


def seed_roles_and_users(db: Session, dealers_by_code: dict[str, Dealer]) -> None:
    roles_spec = [
        ("SUPER_ADMIN", "Full system administration"),
        ("DEPARTMENT_ADMIN", "Agriculture department management"),
        ("DEALER", "Fertilizer dealer portal access"),
        ("OPERATOR", "Call center and simulator operator"),
    ]
    roles_by_name: dict[str, Role] = {}
    for name, desc in roles_spec:
        role = db.scalar(select(Role).where(Role.name == name))
        if not role:
            role = Role(name=name, description=desc)
            db.add(role)
            db.flush()
        roles_by_name[name] = role

    users_spec = [
        ("superadmin", "superadmin@agri.demo", "System Super Admin", "Admin@123", "SUPER_ADMIN", None),
        ("deptadmin", "deptadmin@agri.demo", "District Agriculture Officer", "Dept@123", "DEPARTMENT_ADMIN", None),
        ("dealer1", "dealer1@agri.demo", "Sri Sai Dealer Manager", "Dealer@123", "DEALER", dealers_by_code["DLR-001"].id),
        ("operator1", "operator1@agri.demo", "Helpline Operator", "Operator@123", "OPERATOR", None),
    ]
    for username, email, full_name, password, role_name, dealer_id in users_spec:
        user = db.scalar(select(User).where(User.username == username))
        if not user:
            user = User(
                username=username,
                email=email,
                full_name=full_name,
                hashed_password=get_password_hash(password),
                role_id=roles_by_name[role_name].id,
                dealer_id=dealer_id,
                is_active=True,
            )
            db.add(user)
    db.flush()


def seed_catalog_and_seasons(db: Session):
    seasons_spec = [
        ("RABI_2025", "Rabi 2025-26", date(2025, 10, 15), date(2026, 3, 31), False),
        ("KHARIF_2026", "Kharif 2026", date(2026, 6, 1), date(2026, 12, 31), True),
    ]
    seasons_by_code: dict[str, Season] = {}
    for code, name, start_d, end_d, is_cur in seasons_spec:
        season = db.scalar(select(Season).where(Season.code == code))
        if not season:
            season = Season(
                code=code, name=name, start_date=start_d, end_date=end_d, is_current=is_cur
            )
            db.add(season)
            db.flush()
        seasons_by_code[code] = season

    crops_spec = [
        ("PADDY", "Paddy", "వరి", "धान", 1),
        ("COTTON", "Cotton", "పత్తి", "कपास", 2),
        ("MAIZE", "Maize", "మొక్కజొన్న", "मक्का", 3),
        ("GROUNDNUT", "Groundnut", "వేరుశనగ", "मूंगफली", 4),
        ("CHILLI", "Chilli", "మిరప", "मिर्च", 5),
        ("OTHER", "Other Crops", "ఇతర పంటలు", "अन्य फसलें", 6),
    ]
    crops_by_code: dict[str, CropCatalog] = {}
    for code, en, te, hi, dtmf in crops_spec:
        crop = db.scalar(select(CropCatalog).where(CropCatalog.code == code))
        if not crop:
            crop = CropCatalog(
                code=code,
                name_en=en,
                name_te=te,
                name_hi=hi,
                dtmf_option=dtmf,
                is_active=True,
            )
            db.add(crop)
            db.flush()
        crops_by_code[code] = crop

    ferts_spec = [
        ("UREA", "Urea", "bag", Decimal("45.00"), 1),
        ("DAP", "DAP", "bag", Decimal("50.00"), 2),
        ("MOP", "MOP Potash", "bag", Decimal("50.00"), 3),
    ]
    ferts_by_code: dict[str, FertilizerProduct] = {}
    for code, name, unit, wt, dtmf in ferts_spec:
        fert = db.scalar(select(FertilizerProduct).where(FertilizerProduct.code == code))
        if not fert:
            fert = FertilizerProduct(
                code=code, name=name, unit=unit, bag_weight_kg=wt, dtmf_option=dtmf, is_active=True
            )
            db.add(fert)
            db.flush()
        ferts_by_code[code] = fert

    rates = {
        "PADDY": {"UREA": Decimal("5.00"), "DAP": Decimal("2.00"), "MOP": Decimal("1.50")},
        "COTTON": {"UREA": Decimal("4.00"), "DAP": Decimal("2.50"), "MOP": Decimal("1.50")},
        "MAIZE": {"UREA": Decimal("3.50"), "DAP": Decimal("2.00"), "MOP": Decimal("1.00")},
        "GROUNDNUT": {"UREA": Decimal("2.00"), "DAP": Decimal("2.50"), "MOP": Decimal("1.50")},
        "CHILLI": {"UREA": Decimal("4.00"), "DAP": Decimal("3.00"), "MOP": Decimal("2.00")},
        "OTHER": {"UREA": Decimal("2.00"), "DAP": Decimal("1.50"), "MOP": Decimal("1.00")},
    }
    for season_code in ("RABI_2025", "KHARIF_2026"):
        season = seasons_by_code[season_code]
        for crop_code, fert_map in rates.items():
            for fert_code, bpa in fert_map.items():
                crop = crops_by_code[crop_code]
                fert = ferts_by_code[fert_code]
                exists = db.scalar(
                    select(EligibilityPolicy).where(
                        EligibilityPolicy.crop_id == crop.id,
                        EligibilityPolicy.season_id == season.id,
                        EligibilityPolicy.fertilizer_id == fert.id,
                        EligibilityPolicy.policy_version == "DEMO-ILLUS-V1",
                    )
                )
                if not exists:
                    db.add(
                        EligibilityPolicy(
                            policy_version="DEMO-ILLUS-V1",
                            crop_id=crop.id,
                            season_id=season.id,
                            fertilizer_id=fert.id,
                            bags_per_acre=bpa,
                            max_bags_per_parcel=40,
                            is_illustrative=True,
                            description=f"Illustrative demo policy for {crop.name_en} / {fert.name}",
                            is_active=True,
                        )
                    )
    db.flush()
    return seasons_by_code, crops_by_code, ferts_by_code


def seed_farmers_and_lands(db: Session):
    farmers_spec = [
        (
            "FR-2026-0001",
            "Rama Rao Kandula",
            "9876543210",
            "Pedakurapadu",
            "Pedakurapadu",
            "Palnadu",
            "ACTIVE",
            date(2024, 5, 12),
            [
                ("101", Decimal("4.00"), "Pedakurapadu", 16.4300, 80.2600, "Black Cotton", "Canal", "Paddy", "Rabi 2025-26"),
                ("202", Decimal("2.50"), "Pedakurapadu", 16.4320, 80.2650, "Red Loam", "Borewell", "Cotton", "Kharif 2025"),
            ],
        ),
        (
            "FR-2026-0002",
            "Lakshmi Devi Muppala",
            "9876543211",
            "Sattenapalli",
            "Sattenapalli",
            "Palnadu",
            "ACTIVE",
            date(2024, 6, 18),
            [
                ("301", Decimal("3.00"), "Sattenapalli", 16.3950, 80.1500, "Alluvial", "Canal", "Paddy", "Rabi 2025-26"),
                ("302", Decimal("2.00"), "Sattenapalli", 16.3980, 80.1550, "Black Soil", "Rainfed", "Maize", "Kharif 2025"),
            ],
        ),
        (
            "FR-2026-0003",
            "Srinivasulu Reddy",
            "9876543212",
            "Tadikonda",
            "Tadikonda",
            "Guntur",
            "ACTIVE",
            date(2023, 11, 4),
            [
                ("401", Decimal("4.00"), "Tadikonda", 16.4150, 80.4450, "Clay Loam", "Canal", "Paddy", "Rabi 2025-26"),
            ],
        ),
        (
            "FR-2026-0004",
            "Venkateswara Swamy",
            "9876543213",
            "Mangalagiri",
            "Mangalagiri",
            "Guntur",
            "ACTIVE",
            date(2024, 1, 20),
            [
                ("501", Decimal("3.00"), "Mangalagiri", 16.4305, 80.5680, "Red Soil", "Drip", "Cotton", "Kharif 2025"),
            ],
        ),
        (
            "FR-2026-0005",
            "Padmavathi Goli",
            "9876543214",
            "Amaravati",
            "Amaravati",
            "Palnadu",
            "INACTIVE",
            date(2022, 8, 15),
            [
                ("601", Decimal("2.00"), "Amaravati", 16.5730, 80.3575, "Sandy Loam", "Rainfed", "Groundnut", "Kharif 2024"),
            ],
        ),
        (
            "FR-2026-0006",
            "Subba Rao Nallamothu",
            "9876543215",
            "Phirangipuram",
            "Phirangipuram",
            "Guntur",
            "ACTIVE",
            date(2024, 3, 9),
            [
                ("701", Decimal("2.50"), "Phirangipuram", 16.2900, 80.2800, "Black Cotton", "Borewell", "Chilli", "Kharif 2025"),
            ],
        ),
        (
            "FR-2026-0007",
            "Anjaneyulu Nallamothu",
            "9876543215",
            "Phirangipuram",
            "Phirangipuram",
            "Guntur",
            "ACTIVE",
            date(2024, 4, 22),
            [
                ("702", Decimal("1.50"), "Phirangipuram", 16.2920, 80.2830, "Red Loam", "Borewell", "Maize", "Kharif 2025"),
            ],
        ),
    ]

    farmers_by_reg: dict[str, RegistryFarmer] = {}
    lands_by_key: dict[tuple[str, str], RegistryLandParcel] = {}

    for reg_id, name, mobile, village, mandal, district, status, reg_date, parcels in farmers_spec:
        farmer = db.scalar(
            select(RegistryFarmer).where(RegistryFarmer.farmer_registration_id == reg_id)
        )
        if not farmer:
            farmer = RegistryFarmer(
                farmer_registration_id=reg_id,
                full_name=name,
                mobile_number=mobile,
                village=village,
                mandal=mandal,
                district=district,
                status=status,
                registration_date=reg_date,
            )
            db.add(farmer)
            db.flush()
        farmers_by_reg[reg_id] = farmer

        for survey, acreage, lvillage, lat, lon, soil, irrig, prev_crop, hist_season in parcels:
            land = db.scalar(
                select(RegistryLandParcel).where(
                    RegistryLandParcel.farmer_id == farmer.id,
                    RegistryLandParcel.survey_number == survey,
                )
            )
            if not land:
                land = RegistryLandParcel(
                    farmer_id=farmer.id,
                    survey_number=survey,
                    acreage=acreage,
                    village=lvillage,
                    latitude=lat,
                    longitude=lon,
                    soil_type=soil,
                    irrigation_type=irrig,
                )
                db.add(land)
                db.flush()

                db.add(
                    RegistryLandHistory(
                        land_parcel_id=land.id,
                        previous_crop=prev_crop,
                        agricultural_season=hist_season,
                        record_date=date(2026, 2, 15),
                        source="OFFICIAL_REGISTRY",
                    )
                )
            lands_by_key[(reg_id, survey)] = land

    db.flush()
    return farmers_by_reg, lands_by_key


def seed_dealers_and_inventory(db: Session, ferts_by_code: dict[str, FertilizerProduct]):
    dealers_spec = [
        ("DLR-001", "Sri Sai Rythu Agro Kendra", "Koteswara Rao", "9000011111", "Main Road, Pedakurapadu", "Pedakurapadu", "Palnadu", 16.4350, 80.2700, 30.0, True),
        ("DLR-002", "Green Valley Fertilizer Depot", "Prasad Babu", "9000022222", "Market Yard, Sattenapalli", "Sattenapalli", "Palnadu", 16.3920, 80.1580, 35.0, True),
        ("DLR-003", "Kisan Seva Kendra", "Nagesh Kumar", "9000033333", "Station Road, Tadikonda", "Tadikonda", "Guntur", 16.4180, 80.4500, 30.0, True),
        ("DLR-004", "Rural Agri Hub", "Suresh Reddy", "9000044444", "NH-16 Bypass, Chilakaluripet", "Chilakaluripet", "Palnadu", 16.0890, 80.1670, 20.0, True),
    ]
    dealers_by_code: dict[str, Dealer] = {}
    for code, shop, contact, mob, addr, vil, dist, lat, lon, rad, active in dealers_spec:
        dealer = db.scalar(select(Dealer).where(Dealer.dealer_code == code))
        if not dealer:
            dealer = Dealer(
                dealer_code=code,
                shop_name=shop,
                contact_name=contact,
                mobile_number=mob,
                address=addr,
                village=vil,
                district=dist,
                latitude=lat,
                longitude=lon,
                service_radius_km=rad,
                is_active=active,
            )
            db.add(dealer)
            db.flush()
        dealers_by_code[code] = dealer

    stock_matrix = {
        "DLR-001": {"UREA": 120, "DAP": 80, "MOP": 60},
        "DLR-002": {"UREA": 180, "DAP": 100, "MOP": 90},
        "DLR-003": {"UREA": 140, "DAP": 70, "MOP": 50},
        "DLR-004": {"UREA": 90, "DAP": 50, "MOP": 40},
    }
    for dcode, fmap in stock_matrix.items():
        dealer = dealers_by_code[dcode]
        for fcode, qty in fmap.items():
            fert = ferts_by_code[fcode]
            inv = db.scalar(
                select(DealerInventory).where(
                    DealerInventory.dealer_id == dealer.id,
                    DealerInventory.fertilizer_id == fert.id,
                )
            )
            if not inv:
                db.add(
                    DealerInventory(
                        dealer_id=dealer.id,
                        fertilizer_id=fert.id,
                        total_stock=qty,
                        reserved_stock=0,
                        available_stock=qty,
                    )
                )
    db.flush()
    return dealers_by_code


def seed_declarations_and_bookings(
    db: Session,
    farmers_by_reg: dict[str, RegistryFarmer],
    lands_by_key: dict[tuple[str, str], RegistryLandParcel],
    seasons_by_code: dict[str, Season],
    crops_by_code: dict[str, CropCatalog],
    ferts_by_code: dict[str, FertilizerProduct],
    dealers_by_code: dict[str, Dealer],
) -> None:
    season = seasons_by_code["KHARIF_2026"]

    def ensure_decl(reg_id: str, survey: str, crop_code: str) -> CropDeclaration:
        farmer = farmers_by_reg[reg_id]
        land = lands_by_key[(reg_id, survey)]
        crop = crops_by_code[crop_code]
        decl = db.scalar(
            select(CropDeclaration).where(
                CropDeclaration.farmer_id == farmer.id,
                CropDeclaration.land_parcel_id == land.id,
                CropDeclaration.season_id == season.id,
            )
        )
        if not decl:
            now = datetime.now(timezone.utc) - timedelta(days=20)
            decl = CropDeclaration(
                farmer_id=farmer.id,
                land_parcel_id=land.id,
                season_id=season.id,
                crop_id=crop.id,
                declared_at=now,
                source="FARMER_DECLARED",
                version=1,
            )
            db.add(decl)
            db.flush()
            db.add(
                CropDeclarationHistory(
                    crop_declaration_id=decl.id,
                    farmer_id=farmer.id,
                    land_parcel_id=land.id,
                    season_id=season.id,
                    crop_id=crop.id,
                    version=1,
                    source="FARMER_DECLARED",
                    action="INITIAL",
                    recorded_at=now,
                )
            )
            db.flush()
        return decl

    # FR-2026-0002 has pre-existing crop declaration (PADDY on Survey 301)
    ensure_decl("FR-2026-0002", "301", "PADDY")
    # FR-2026-0003 has PADDY declared + recent booking (within 15 days)
    decl3 = ensure_decl("FR-2026-0003", "401", "PADDY")
    # FR-2026-0004 has COTTON declared + older booking (25 days ago)
    decl4 = ensure_decl("FR-2026-0004", "501", "COTTON")

    now = datetime.now(timezone.utc)
    seed_bookings = [
        (
            "seed-booking-recent-fr0003",
            "FB-20261202-000001",
            farmers_by_reg["FR-2026-0003"],
            lands_by_key[("FR-2026-0003", "401")],
            decl3,
            crops_by_code["PADDY"],
            ferts_by_code["UREA"],
            dealers_by_code["DLR-003"],
            5,
            20,
            now - timedelta(days=5),
        ),
        (
            "seed-booking-older-fr0004",
            "FB-20261112-000002",
            farmers_by_reg["FR-2026-0004"],
            lands_by_key[("FR-2026-0004", "501")],
            decl4,
            crops_by_code["COTTON"],
            ferts_by_code["UREA"],
            dealers_by_code["DLR-003"],
            4,
            12,
            now - timedelta(days=25),
        ),
    ]

    for idem_key, ref, farmer, land, decl, crop, fert, dealer, qty, elig_total, booked_at in seed_bookings:
        existing = db.scalar(select(Booking).where(Booking.idempotency_key == idem_key))
        if existing:
            continue

        policy = db.scalar(
            select(EligibilityPolicy).where(
                EligibilityPolicy.crop_id == crop.id,
                EligibilityPolicy.season_id == season.id,
                EligibilityPolicy.fertilizer_id == fert.id,
                EligibilityPolicy.policy_version == "DEMO-ILLUS-V1",
            )
        )
        calc = EligibilityCalculation(
            farmer_id=farmer.id,
            land_parcel_id=land.id,
            season_id=season.id,
            crop_id=crop.id,
            fertilizer_id=fert.id,
            policy_id=policy.id,
            policy_version="DEMO-ILLUS-V1",
            acreage_used=land.acreage,
            eligible_bags=elig_total,
            confirmed_booked_bags=0,
            remaining_bags=elig_total,
            calculated_at=booked_at,
        )
        db.add(calc)
        db.flush()

        inv = db.scalar(
            select(DealerInventory).where(
                DealerInventory.dealer_id == dealer.id,
                DealerInventory.fertilizer_id == fert.id,
            )
        )
        if inv:
            inv.reserved_stock += qty
            inv.available_stock = inv.total_stock - inv.reserved_stock
            db.add(inv)

        booking = Booking(
            booking_reference=ref,
            idempotency_key=idem_key,
            farmer_id=farmer.id,
            land_parcel_id=land.id,
            crop_declaration_id=decl.id,
            season_id=season.id,
            fertilizer_id=fert.id,
            quantity_bags=qty,
            dealer_id=dealer.id,
            eligibility_calculation_id=calc.id,
            status="CONFIRMED",
            booked_at=booked_at,
        )
        db.add(booking)
        db.flush()

        for rtype, mob, msg in [
            (
                "FARMER",
                farmer.mobile_number,
                (
                    f"Your fertilizer booking is successful.\n\nBooking ID: {ref}\n"
                    f"Fertilizer: {fert.name}\nBags: {qty}\nDealer: {dealer.shop_name}\n\n"
                    "Please visit the dealer with your booking ID."
                ),
            ),
            (
                "DEALER",
                dealer.mobile_number,
                (
                    f"New fertilizer booking received.\n\nBooking ID: {ref}\n"
                    f"Fertilizer: {fert.name}\nNumber of bags: {qty}\n\n"
                    "Please prepare the fertilizer for collection."
                ),
            ),
        ]:
            notif = Notification(
                booking_id=booking.id,
                recipient_type=rtype,
                recipient_mobile=mob,
                channel="SMS",
                message_text=msg,
                status="SENT",
                provider_message_id=f"SEED-{ref}-{rtype}",
                sent_at=booked_at,
            )
            db.add(notif)
            db.flush()
            db.add(
                NotificationOutbox(
                    notification_id=notif.id,
                    recipient_type=rtype,
                    recipient_mobile=mob,
                    message_text=msg,
                    mode="mock",
                    status="SENT",
                    payload_json={"seeded": True},
                )
            )
    db.flush()


def seed_all(reset: bool = False) -> None:
    with SessionLocal() as db:
        if reset:
            reset_all_tables(db)
        seasons_by_code, crops_by_code, ferts_by_code = seed_catalog_and_seasons(db)
        farmers_by_reg, lands_by_key = seed_farmers_and_lands(db)
        dealers_by_code = seed_dealers_and_inventory(db, ferts_by_code)
        seed_roles_and_users(db, dealers_by_code)
        seed_declarations_and_bookings(
            db,
            farmers_by_reg,
            lands_by_key,
            seasons_by_code,
            crops_by_code,
            ferts_by_code,
            dealers_by_code,
        )
        db.add(
            AuditLog(
                actor_type="SYSTEM",
                actor_id="seed_demo_data",
                action="DEMO_DATA_SEEDED",
                entity_type="system",
                details_json={"reset": reset},
            )
        )
        db.commit()
    print("Seed completed successfully (idempotent).")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed synthetic farmer fertilizer demo data.")
    parser.add_argument("--reset", action="store_true", help="Truncate and re-seed all tables.")
    args = parser.parse_args()
    seed_all(reset=args.reset)
