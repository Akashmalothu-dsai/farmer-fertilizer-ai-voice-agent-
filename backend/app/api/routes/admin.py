from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.dependencies import get_current_user, require_roles
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.core.security import get_password_hash
from app.database.session import get_db
from app.models.admin import AuditLog, Role, User
from app.models.bookings import Booking, CallSession, Notification, NotificationOutbox
from app.models.crops import CropCatalog, CropDeclaration, CropDeclarationHistory, Season
from app.models.fertilizer import (
    Dealer,
    DealerInventory,
    EligibilityPolicy,
    FertilizerProduct,
)
from app.models.registry import RegistryFarmer, RegistryLandParcel
from app.schemas.admin import (
    CropCreate,
    DashboardStats,
    DealerCreate,
    DealerUpdate,
    EligibilityPolicyCreate,
    FarmerCreate,
    FarmerUpdate,
    FertilizerCreate,
    InventoryUpdateRequest,
    LandParcelCreate,
    LandParcelUpdate,
    UserCreate,
)
from app.schemas.bookings import BookingRead, NotificationRead
from app.schemas.crops import CropCatalogRead, CropDeclarationRead
from app.schemas.dealers import DealerInventoryRead, DealerRead, FertilizerProductRead
from app.schemas.registry import FarmerRead, LandParcelRead
from app.services.admin_service import AdminService
from app.services.registry_service import normalize_mobile_number

router = APIRouter(prefix="/admin", tags=["Admin"])
admin_service = AdminService()

ADMIN_STAFF = ("SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR")
ALL_DASHBOARD_ROLES = ("SUPER_ADMIN", "DEPARTMENT_ADMIN", "DEALER", "OPERATOR")


@router.get("/stats", response_model=DashboardStats)
def get_stats(
    current_user: User = Depends(require_roles(*ALL_DASHBOARD_ROLES)),
    db: Session = Depends(get_db),
):
    if current_user.role.name == "DEALER":
        if current_user.dealer_id is None:
            raise ForbiddenError("Dealer account is not assigned to a dealer")
        dealer_scope = current_user.dealer_id
    else:
        dealer_scope = None
    return admin_service.get_dashboard_stats(db, dealer_id=dealer_scope)


# --- Farmers ---
@router.get("/farmers", response_model=list[FarmerRead])
def list_farmers(
    _: User = Depends(require_roles(*ADMIN_STAFF)),
    db: Session = Depends(get_db),
):
    return list(db.scalars(select(RegistryFarmer).order_by(RegistryFarmer.id.asc())))


@router.post("/farmers", response_model=FarmerRead)
def create_farmer(
    payload: FarmerCreate,
    current_user: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    existing = db.scalar(
        select(RegistryFarmer).where(
            RegistryFarmer.farmer_registration_id == payload.farmer_registration_id
        )
    )
    if existing:
        raise ConflictError("Farmer registration ID already exists")
    normalized = normalize_mobile_number(payload.mobile_number)
    if not normalized:
        raise ValidationError("Mobile number must be a valid 10-digit number")
    status = payload.status.strip().upper()
    if status not in ("ACTIVE", "INACTIVE"):
        raise ValidationError("Status must be ACTIVE or INACTIVE")
    farmer = RegistryFarmer(
        farmer_registration_id=payload.farmer_registration_id,
        full_name=payload.full_name,
        mobile_number=normalized,
        village=payload.village,
        mandal=payload.mandal,
        district=payload.district,
        status=status,
        registration_date=payload.registration_date,
    )
    db.add(farmer)
    db.flush()
    db.add(
        AuditLog(
            actor_type=current_user.role.name,
            actor_id=current_user.username,
            action="FARMER_CREATED",
            entity_type="registry_farmers",
            entity_id=str(farmer.id),
            details_json={"farmer_registration_id": farmer.farmer_registration_id},
        )
    )
    db.commit()
    db.refresh(farmer)
    return farmer


@router.put("/farmers/{farmer_id}", response_model=FarmerRead)
def update_farmer(
    farmer_id: int,
    payload: FarmerUpdate,
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    farmer = db.get(RegistryFarmer, farmer_id)
    if not farmer:
        raise NotFoundError("Farmer not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        if field == "mobile_number" and value is not None:
            normalized = normalize_mobile_number(value)
            if not normalized:
                raise ValidationError("Mobile number must be a valid 10-digit number")
            value = normalized
        elif field == "status" and value is not None:
            value = value.strip().upper()
            if value not in ("ACTIVE", "INACTIVE"):
                raise ValidationError("Status must be ACTIVE or INACTIVE")
        setattr(farmer, field, value)
    db.add(farmer)
    db.commit()
    db.refresh(farmer)
    return farmer


# --- Lands ---
@router.get("/lands", response_model=list[LandParcelRead])
def list_lands(
    _: User = Depends(require_roles(*ADMIN_STAFF)),
    db: Session = Depends(get_db),
):
    return list(
        db.scalars(
            select(RegistryLandParcel)
            .options(joinedload(RegistryLandParcel.history_records))
            .order_by(RegistryLandParcel.id.asc())
        ).unique()
    )


@router.post("/lands", response_model=LandParcelRead)
def create_land(
    payload: LandParcelCreate,
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    farmer = db.get(RegistryFarmer, payload.farmer_id)
    if not farmer:
        raise NotFoundError("Farmer not found")
    dup_land = db.scalar(
        select(RegistryLandParcel).where(
            RegistryLandParcel.farmer_id == payload.farmer_id,
            RegistryLandParcel.survey_number == payload.survey_number,
        )
    )
    if dup_land:
        raise ConflictError("Survey number already exists for this farmer")
    land = RegistryLandParcel(**payload.model_dump())
    db.add(land)
    db.commit()
    db.refresh(land)
    return land


@router.put("/lands/{land_id}", response_model=LandParcelRead)
def update_land(
    land_id: int,
    payload: LandParcelUpdate,
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    land = db.get(RegistryLandParcel, land_id)
    if not land:
        raise NotFoundError("Land parcel not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(land, field, value)
    db.add(land)
    db.commit()
    db.refresh(land)
    return land


# --- Crop Declarations & Catalog ---
@router.get("/crop-declarations", response_model=list[CropDeclarationRead])
def list_crop_declarations(
    _: User = Depends(require_roles(*ADMIN_STAFF)),
    db: Session = Depends(get_db),
):
    return list(
        db.scalars(
            select(CropDeclaration)
            .options(
                joinedload(CropDeclaration.crop),
                joinedload(CropDeclaration.season),
                joinedload(CropDeclaration.history).joinedload(CropDeclarationHistory.crop),
            )
            .order_by(CropDeclaration.declared_at.desc())
        ).unique()
    )


@router.post("/crops", response_model=CropCatalogRead)
def create_crop(
    payload: CropCreate,
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    if db.scalar(select(CropCatalog).where(CropCatalog.code == payload.code)):
        raise ConflictError("Crop code already exists")
    if db.scalar(select(CropCatalog).where(CropCatalog.dtmf_option == payload.dtmf_option)):
        raise ConflictError("Crop DTMF option is already assigned")
    crop = CropCatalog(**payload.model_dump())
    db.add(crop)
    db.commit()
    db.refresh(crop)
    return crop


# --- Fertilizers & Eligibility Policies ---
@router.get("/fertilizers", response_model=list[FertilizerProductRead])
def list_all_fertilizers(
    _: User = Depends(require_roles(*ALL_DASHBOARD_ROLES)),
    db: Session = Depends(get_db),
):
    return list(
        db.scalars(select(FertilizerProduct).order_by(FertilizerProduct.dtmf_option.asc()))
    )


@router.post("/fertilizers", response_model=FertilizerProductRead)
def create_fertilizer(
    payload: FertilizerCreate,
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    if db.scalar(select(FertilizerProduct).where(FertilizerProduct.code == payload.code)):
        raise ConflictError("Fertilizer code already exists")
    if db.scalar(select(FertilizerProduct).where(FertilizerProduct.dtmf_option == payload.dtmf_option)):
        raise ConflictError("Fertilizer DTMF option is already assigned")
    product = FertilizerProduct(**payload.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/eligibility-policies")
def list_eligibility_policies(
    _: User = Depends(require_roles(*ADMIN_STAFF)),
    db: Session = Depends(get_db),
):
    policies = list(
        db.scalars(
            select(EligibilityPolicy)
            .options(
                joinedload(EligibilityPolicy.crop),
                joinedload(EligibilityPolicy.season),
                joinedload(EligibilityPolicy.fertilizer),
            )
            .order_by(EligibilityPolicy.id.asc())
        )
    )
    return [
        {
            "id": p.id,
            "policy_version": p.policy_version,
            "crop_id": p.crop_id,
            "crop_name": p.crop.name_en,
            "season_id": p.season_id,
            "season_code": p.season.code,
            "fertilizer_id": p.fertilizer_id,
            "fertilizer_name": p.fertilizer.name,
            "bags_per_acre": float(p.bags_per_acre),
            "max_bags_per_parcel": p.max_bags_per_parcel,
            "is_illustrative": p.is_illustrative,
            "description": p.description,
            "is_active": p.is_active,
        }
        for p in policies
    ]


@router.post("/eligibility-policies")
def create_eligibility_policy(
    payload: EligibilityPolicyCreate,
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    if not db.get(CropCatalog, payload.crop_id):
        raise NotFoundError("Crop not found")
    if not db.get(Season, payload.season_id):
        raise NotFoundError("Season not found")
    if not db.get(FertilizerProduct, payload.fertilizer_id):
        raise NotFoundError("Fertilizer product not found")
    dup_policy = db.scalar(
        select(EligibilityPolicy).where(
            EligibilityPolicy.crop_id == payload.crop_id,
            EligibilityPolicy.season_id == payload.season_id,
            EligibilityPolicy.fertilizer_id == payload.fertilizer_id,
            EligibilityPolicy.policy_version == payload.policy_version,
        )
    )
    if dup_policy:
        raise ConflictError("Eligibility policy with this version already exists for the selected crop, season, and fertilizer")
    policy = EligibilityPolicy(**payload.model_dump(), is_illustrative=True)
    db.add(policy)
    db.commit()
    db.refresh(policy)
    return {"id": policy.id, "policy_version": policy.policy_version, "is_illustrative": True}


# --- Dealers & Inventory ---
@router.get("/dealers", response_model=list[DealerRead])
def list_dealers(
    current_user: User = Depends(require_roles(*ALL_DASHBOARD_ROLES)),
    db: Session = Depends(get_db),
):
    stmt = select(Dealer).order_by(Dealer.id.asc())
    if current_user.role.name == "DEALER":
        if current_user.dealer_id is None:
            return []
        stmt = stmt.where(Dealer.id == current_user.dealer_id)
    return list(db.scalars(stmt))


@router.post("/dealers", response_model=DealerRead)
def create_dealer(
    payload: DealerCreate,
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    if db.scalar(select(Dealer).where(Dealer.dealer_code == payload.dealer_code)):
        raise ConflictError("Dealer code already exists")
    normalized_mobile = normalize_mobile_number(payload.mobile_number)
    if not normalized_mobile:
        raise ValidationError("Mobile number must be a valid 10-digit number")
    data = payload.model_dump()
    data["mobile_number"] = normalized_mobile
    dealer = Dealer(**data)
    db.add(dealer)
    db.commit()
    db.refresh(dealer)
    return dealer


@router.put("/dealers/{dealer_id}", response_model=DealerRead)
def update_dealer(
    dealer_id: int,
    payload: DealerUpdate,
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    dealer = db.get(Dealer, dealer_id)
    if not dealer:
        raise NotFoundError("Dealer not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        if field == "mobile_number" and value is not None:
            normalized_mobile = normalize_mobile_number(value)
            if not normalized_mobile:
                raise ValidationError("Mobile number must be a valid 10-digit number")
            value = normalized_mobile
        setattr(dealer, field, value)
    db.add(dealer)
    db.commit()
    db.refresh(dealer)
    return dealer


@router.get("/inventory", response_model=list[DealerInventoryRead])
def list_inventory(
    current_user: User = Depends(require_roles(*ALL_DASHBOARD_ROLES)),
    db: Session = Depends(get_db),
):
    stmt = (
        select(DealerInventory)
        .options(joinedload(DealerInventory.fertilizer))
        .order_by(DealerInventory.dealer_id.asc(), DealerInventory.fertilizer_id.asc())
    )
    if current_user.role.name == "DEALER":
        if current_user.dealer_id is None:
            return []
        stmt = stmt.where(DealerInventory.dealer_id == current_user.dealer_id)
    return list(db.scalars(stmt))


@router.put("/inventory", response_model=DealerInventoryRead)
def upsert_inventory(
    payload: InventoryUpdateRequest,
    current_user: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN", "DEALER")),
    db: Session = Depends(get_db),
):
    if current_user.role.name == "DEALER" and current_user.dealer_id != payload.dealer_id:
        raise ForbiddenError("Dealers may only update their own inventory")
    if not db.get(Dealer, payload.dealer_id):
        raise NotFoundError("Dealer not found")
    if not db.get(FertilizerProduct, payload.fertilizer_id):
        raise NotFoundError("Fertilizer product not found")
    inv = db.scalar(
        select(DealerInventory).where(
            DealerInventory.dealer_id == payload.dealer_id,
            DealerInventory.fertilizer_id == payload.fertilizer_id,
        )
    )
    if not inv:
        inv = DealerInventory(
            dealer_id=payload.dealer_id,
            fertilizer_id=payload.fertilizer_id,
            total_stock=payload.total_stock,
            reserved_stock=0,
            available_stock=payload.total_stock,
        )
    else:
        if payload.total_stock < inv.reserved_stock:
            raise ConflictError(
                f"Total stock ({payload.total_stock}) cannot be less than reserved stock ({inv.reserved_stock})."
            )
        inv.total_stock = payload.total_stock
        inv.available_stock = payload.total_stock - inv.reserved_stock
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return inv


# --- Bookings (Dealer-scoped for DEALER role) ---
@router.get("/bookings", response_model=list[BookingRead])
def list_bookings(
    current_user: User = Depends(require_roles(*ALL_DASHBOARD_ROLES)),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Booking)
        .options(
            joinedload(Booking.farmer),
            joinedload(Booking.land_parcel),
            joinedload(Booking.fertilizer),
            joinedload(Booking.dealer),
        )
        .order_by(Booking.booked_at.desc())
    )
    if current_user.role.name == "DEALER":
        if current_user.dealer_id is None:
            return []
        stmt = stmt.where(Booking.dealer_id == current_user.dealer_id)
    bookings = list(db.scalars(stmt))
    notifs_by_booking: dict[int, list[Notification]] = {}
    if bookings:
        all_notifs = list(
            db.scalars(
                select(Notification)
                .where(Notification.booking_id.in_([b.id for b in bookings]))
                .order_by(Notification.id.asc())
            )
        )
        for n in all_notifs:
            notifs_by_booking.setdefault(n.booking_id, []).append(n)

    results: list[BookingRead] = []
    for b in bookings:
        notifs = notifs_by_booking.get(b.id, [])
        results.append(
            BookingRead(
                id=b.id,
                booking_reference=b.booking_reference,
                idempotency_key=b.idempotency_key,
                farmer_id=b.farmer_id,
                land_parcel_id=b.land_parcel_id,
                crop_declaration_id=b.crop_declaration_id,
                season_id=b.season_id,
                fertilizer_id=b.fertilizer_id,
                quantity_bags=b.quantity_bags,
                dealer_id=b.dealer_id,
                eligibility_calculation_id=b.eligibility_calculation_id,
                call_session_id=b.call_session_id,
                status=b.status,
                booked_at=b.booked_at,
                cancelled_at=b.cancelled_at,
                cancellation_reason=b.cancellation_reason,
                farmer_name=b.farmer.full_name if b.farmer else None,
                dealer_name=b.dealer.shop_name if b.dealer else None,
                fertilizer_name=b.fertilizer.name if b.fertilizer else None,
                survey_number=b.land_parcel.survey_number if b.land_parcel else None,
                notifications=[NotificationRead.model_validate(n) for n in notifs],
            )
        )
    return results


# --- Notifications & Outbox ---
@router.get("/notifications", response_model=list[NotificationRead])
def list_notifications(
    _: User = Depends(require_roles(*ADMIN_STAFF)),
    db: Session = Depends(get_db),
):
    return list(
        db.scalars(select(Notification).order_by(Notification.created_at.desc()).limit(100))
    )


@router.get("/notification-outbox")
def list_notification_outbox(
    _: User = Depends(require_roles(*ADMIN_STAFF)),
    db: Session = Depends(get_db),
):
    entries = list(
        db.scalars(
            select(NotificationOutbox)
            .order_by(NotificationOutbox.created_at.desc())
            .limit(100)
        )
    )
    return [
        {
            "id": e.id,
            "notification_id": e.notification_id,
            "recipient_type": e.recipient_type,
            "recipient_mobile": e.recipient_mobile,
            "message_text": e.message_text,
            "mode": e.mode,
            "status": e.status,
            "created_at": e.created_at,
        }
        for e in entries
    ]


# --- Call History ---
@router.get("/call-sessions")
def list_call_sessions(
    _: User = Depends(require_roles(*ADMIN_STAFF)),
    db: Session = Depends(get_db),
):
    sessions = list(
        db.scalars(select(CallSession).order_by(CallSession.started_at.desc()).limit(100))
    )
    return [
        {
            "id": s.id,
            "call_sid": s.call_sid,
            "channel": s.channel,
            "caller_mobile": s.caller_mobile,
            "language": s.language,
            "state": s.state,
            "status": s.status,
            "authenticated_farmer_id": s.authenticated_farmer_id,
            "booking_id": s.booking_id,
            "otp_verified": s.otp_verified,
            "started_at": s.started_at,
            "ended_at": s.ended_at,
            "transcript_json": s.transcript_json,
        }
        for s in sessions
    ]


# --- Users & Roles ---
@router.get("/roles")
def list_roles(
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    roles = list(db.scalars(select(Role).order_by(Role.id.asc())))
    return [{"id": r.id, "name": r.name, "description": r.description} for r in roles]


@router.get("/users")
def list_users(
    _: User = Depends(require_roles("SUPER_ADMIN", "DEPARTMENT_ADMIN")),
    db: Session = Depends(get_db),
):
    users = list(
        db.scalars(select(User).options(joinedload(User.role)).order_by(User.id.asc()))
    )
    return [
        {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role.name,
            "role_id": u.role_id,
            "dealer_id": u.dealer_id,
            "is_active": u.is_active,
            "created_at": u.created_at,
        }
        for u in users
    ]


@router.post("/users")
def create_user(
    payload: UserCreate,
    _: User = Depends(require_roles("SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    if db.scalar(select(User).where(User.username == payload.username)):
        raise ConflictError("Username already exists")
    if db.scalar(select(User).where(User.email == payload.email)):
        raise ConflictError("Email already exists")
    role = db.get(Role, payload.role_id)
    if not role:
        raise NotFoundError("Role not found")
    if role.name == "DEALER" and payload.dealer_id is None:
        raise ValidationError("Dealer role users must be assigned to a dealer")
    if payload.dealer_id is not None and not db.get(Dealer, payload.dealer_id):
        raise NotFoundError("Dealer not found")
    user = User(
        username=payload.username,
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=get_password_hash(payload.password),
        role_id=payload.role_id,
        dealer_id=payload.dealer_id,
        is_active=payload.is_active,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id, "username": user.username, "is_active": user.is_active}
