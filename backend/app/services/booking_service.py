from datetime import datetime, timezone
from typing import Optional
import uuid
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.models.admin import AuditLog
from app.models.bookings import Booking
from app.models.crops import CropDeclaration
from app.models.fertilizer import DealerInventory
from app.models.registry import RegistryFarmer
from app.schemas.bookings import (
    BookingCreateRequest,
    BookingValidateRequest,
    BookingValidateResponse,
)
from app.services.crop_declaration_service import CropDeclarationService
from app.services.dealer_assignment_service import DealerAssignmentService
from app.services.eligibility_service import FertilizerEligibilityService
from app.services.notification_service import NotificationService
from app.services.registry_service import RegistryService
from app.services.restriction_service import BookingRestrictionService


class BookingService:
    """Transactional booking creation, validation, concurrency locking, and cancellation."""

    def __init__(self, notification_service: Optional[NotificationService] = None) -> None:
        self.registry_service = RegistryService()
        self.crop_service = CropDeclarationService()
        self.eligibility_service = FertilizerEligibilityService()
        self.restriction_service = BookingRestrictionService()
        self.dealer_service = DealerAssignmentService()
        self.notification_service = notification_service or NotificationService()

    def validate_booking(
        self, db: Session, req: BookingValidateRequest
    ) -> BookingValidateResponse:
        farmer = self.registry_service.get_active_farmer(db, req.farmer_id)
        land = self.registry_service.get_land_parcel(
            db, req.land_parcel_id, farmer_id=farmer.id
        )
        season = self.crop_service.get_season(db, req.season_id)

        restriction = self.restriction_service.check_farmer_restriction(db, farmer.id)
        calc = self.eligibility_service.calculate(
            db=db,
            farmer_id=farmer.id,
            land_parcel_id=land.id,
            fertilizer_id=req.fertilizer_id,
            season_id=season.id,
            persist=True,
        )

        if restriction.restricted:
            db.commit()
            return BookingValidateResponse(
                valid=False,
                reason=restriction.message,
                eligible_bags=calc.eligible_bags,
                confirmed_booked_bags=calc.confirmed_booked_bags,
                remaining_bags=calc.remaining_bags,
                restriction_active=True,
                next_eligible_booking_date=restriction.next_eligible_booking_date,
                eligibility_calculation_id=calc.id,
            )

        if req.quantity_bags > calc.remaining_bags:
            db.commit()
            return BookingValidateResponse(
                valid=False,
                reason=(
                    f"Requested {req.quantity_bags} bags exceeds remaining eligibility "
                    f"of {calc.remaining_bags} bags."
                ),
                eligible_bags=calc.eligible_bags,
                confirmed_booked_bags=calc.confirmed_booked_bags,
                remaining_bags=calc.remaining_bags,
                restriction_active=False,
                eligibility_calculation_id=calc.id,
            )

        candidates = self.dealer_service.rank_eligible_dealers(
            db, land, req.fertilizer_id, req.quantity_bags
        )
        if not candidates:
            db.commit()
            return BookingValidateResponse(
                valid=False,
                reason="No eligible active dealer with sufficient stock found within service radius.",
                eligible_bags=calc.eligible_bags,
                confirmed_booked_bags=calc.confirmed_booked_bags,
                remaining_bags=calc.remaining_bags,
                restriction_active=False,
                eligibility_calculation_id=calc.id,
            )

        best = candidates[0]
        db.commit()
        return BookingValidateResponse(
            valid=True,
            eligible_bags=calc.eligible_bags,
            confirmed_booked_bags=calc.confirmed_booked_bags,
            remaining_bags=calc.remaining_bags,
            restriction_active=False,
            assigned_dealer_id=best.dealer.id,
            assigned_dealer_name=best.dealer.shop_name,
            assigned_dealer_distance_km=best.distance_km,
            eligibility_calculation_id=calc.id,
        )

    def create_booking(self, db: Session, req: BookingCreateRequest) -> Booking:
        if not req.confirmed:
            raise ValidationError(
                "Explicit booking confirmation is required before creating a booking.",
                error_code="CONFIRMATION_REQUIRED",
            )

        # Idempotency check
        existing = db.scalar(
            select(Booking)
            .options(
                joinedload(Booking.farmer),
                joinedload(Booking.land_parcel),
                joinedload(Booking.fertilizer),
                joinedload(Booking.dealer),
            )
            .where(Booking.idempotency_key == req.idempotency_key)
        )
        if existing:
            return existing

        settings = get_settings()
        ist = ZoneInfo(settings.APP_TIMEZONE)

        try:
            # Lock the farmer row to serialize concurrent eligibility/15-day checks
            farmer = db.scalar(
                select(RegistryFarmer)
                .where(RegistryFarmer.id == req.farmer_id)
                .with_for_update()
            )
            if not farmer:
                raise NotFoundError("Farmer not found", error_code="FARMER_NOT_FOUND")
            if farmer.status.upper() != "ACTIVE":
                raise ValidationError("Farmer registration is inactive", error_code="FARMER_INACTIVE")

            land = self.registry_service.get_land_parcel(
                db, req.land_parcel_id, farmer_id=farmer.id
            )
            season = self.crop_service.get_season(db, req.season_id)

            declaration = db.scalar(
                select(CropDeclaration).where(
                    CropDeclaration.farmer_id == farmer.id,
                    CropDeclaration.land_parcel_id == land.id,
                    CropDeclaration.season_id == season.id,
                )
            )
            if not declaration:
                raise ValidationError(
                    "Crop must be declared for this land parcel and season.",
                    error_code="CROP_DECLARATION_REQUIRED",
                )

            restriction = self.restriction_service.check_farmer_restriction(db, farmer.id)
            if restriction.restricted:
                raise ConflictError(
                    restriction.message,
                    error_code="BOOKING_RESTRICTED_15_DAYS",
                    details={"next_eligible_booking_date": restriction.next_eligible_booking_date},
                )

            calc = self.eligibility_service.calculate(
                db=db,
                farmer_id=farmer.id,
                land_parcel_id=land.id,
                fertilizer_id=req.fertilizer_id,
                season_id=season.id,
                crop_id=declaration.crop_id,
                persist=True,
            )

            if req.quantity_bags > calc.remaining_bags:
                raise ConflictError(
                    f"Requested quantity ({req.quantity_bags}) exceeds remaining eligibility ({calc.remaining_bags}).",
                    error_code="EXCEEDS_ELIGIBILITY",
                    details={"remaining_bags": calc.remaining_bags},
                )

            candidates = self.dealer_service.rank_eligible_dealers(
                db, land, req.fertilizer_id, req.quantity_bags
            )
            if not candidates:
                raise ConflictError(
                    "No eligible active dealer with sufficient stock found within service radius.",
                    error_code="NO_SUITABLE_DEALER",
                )

            selected_inventory: Optional[DealerInventory] = None
            selected_dealer_id: Optional[int] = None

            # Acquire row-level lock on dealer inventory in score priority order
            for candidate in candidates:
                inv = db.scalar(
                    select(DealerInventory)
                    .where(
                        DealerInventory.dealer_id == candidate.dealer.id,
                        DealerInventory.fertilizer_id == req.fertilizer_id,
                    )
                    .with_for_update()
                )
                if inv and inv.available_stock >= req.quantity_bags:
                    selected_inventory = inv
                    selected_dealer_id = candidate.dealer.id
                    break

            if not selected_inventory or selected_dealer_id is None:
                raise ConflictError(
                    "Insufficient dealer stock under concurrent reservation.",
                    error_code="INSUFFICIENT_DEALER_STOCK",
                )

            selected_inventory.reserved_stock += req.quantity_bags
            selected_inventory.available_stock = (
                selected_inventory.total_stock - selected_inventory.reserved_stock
            )
            db.add(selected_inventory)

            now_utc = datetime.now(timezone.utc)
            date_part = now_utc.astimezone(ist).strftime("%Y%m%d")
            temp_ref = f"TMP-{uuid.uuid4().hex[:16]}"

            booking = Booking(
                booking_reference=temp_ref,
                idempotency_key=req.idempotency_key,
                farmer_id=farmer.id,
                land_parcel_id=land.id,
                crop_declaration_id=declaration.id,
                season_id=season.id,
                fertilizer_id=req.fertilizer_id,
                quantity_bags=req.quantity_bags,
                dealer_id=selected_dealer_id,
                eligibility_calculation_id=calc.id,
                call_session_id=req.call_session_id,
                status="CONFIRMED",
                booked_at=now_utc,
            )
            db.add(booking)
            db.flush()

            booking.booking_reference = f"FB-{date_part}-{booking.id:06d}"
            db.add(booking)

            db.add(
                AuditLog(
                    actor_type="FARMER",
                    actor_id=farmer.farmer_registration_id,
                    action="BOOKING_CREATED",
                    entity_type="bookings",
                    entity_id=str(booking.id),
                    details_json={
                        "booking_reference": booking.booking_reference,
                        "dealer_id": selected_dealer_id,
                        "fertilizer_id": req.fertilizer_id,
                        "quantity_bags": req.quantity_bags,
                    },
                )
            )
            db.commit()
        except Exception:
            db.rollback()
            raise

        booking_loaded = self.get_booking(db, booking.id)

        # Dispatch SMS notifications outside booking transaction so SMS failure never rolls back booking
        try:
            self.notification_service.dispatch_booking_notifications(db, booking_loaded)
        except Exception:
            # NotificationService records FAILED state internally; never fail the committed booking
            db.rollback()

        return self.get_booking(db, booking.id)

    def get_booking(self, db: Session, booking_id: int) -> Booking:
        booking = db.scalar(
            select(Booking)
            .options(
                joinedload(Booking.farmer),
                joinedload(Booking.land_parcel),
                joinedload(Booking.fertilizer),
                joinedload(Booking.dealer),
            )
            .where(Booking.id == booking_id)
        )
        if not booking:
            raise NotFoundError("Booking not found", error_code="BOOKING_NOT_FOUND")
        return booking

    def cancel_booking(
        self, db: Session, booking_id: int, reason: str = "Cancelled"
    ) -> Booking:
        try:
            booking = db.scalar(
                select(Booking).where(Booking.id == booking_id).with_for_update()
            )
            if not booking:
                raise NotFoundError("Booking not found", error_code="BOOKING_NOT_FOUND")
            if booking.status == "CANCELLED":
                return self.get_booking(db, booking.id)
            if booking.status != "CONFIRMED":
                raise ConflictError(
                    f"Cannot cancel booking with status {booking.status}",
                    error_code="INVALID_BOOKING_STATE",
                )

            inv = db.scalar(
                select(DealerInventory)
                .where(
                    DealerInventory.dealer_id == booking.dealer_id,
                    DealerInventory.fertilizer_id == booking.fertilizer_id,
                )
                .with_for_update()
            )
            if inv:
                inv.reserved_stock = max(0, inv.reserved_stock - booking.quantity_bags)
                inv.available_stock = inv.total_stock - inv.reserved_stock
                db.add(inv)

            booking.status = "CANCELLED"
            booking.cancelled_at = datetime.now(timezone.utc)
            booking.cancellation_reason = reason
            db.add(booking)

            db.add(
                AuditLog(
                    actor_type="ADMIN",
                    actor_id="system",
                    action="BOOKING_CANCELLED",
                    entity_type="bookings",
                    entity_id=str(booking.id),
                    details_json={"reason": reason, "released_bags": booking.quantity_bags},
                )
            )
            db.commit()
        except Exception:
            db.rollback()
            raise

        return self.get_booking(db, booking_id)
