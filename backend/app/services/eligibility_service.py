from datetime import datetime, timezone
from decimal import Decimal
import math
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError, ValidationError
from app.models.bookings import Booking
from app.models.crops import CropDeclaration
from app.models.fertilizer import (
    EligibilityCalculation,
    EligibilityPolicy,
    FertilizerProduct,
)
from app.services.crop_declaration_service import CropDeclarationService
from app.services.registry_service import RegistryService


class FertilizerEligibilityService:
    """Calculates illustrative fertilizer eligibility from configurable backend policies."""

    def __init__(self) -> None:
        self.registry_service = RegistryService()
        self.crop_service = CropDeclarationService()

    def calculate(
        self,
        db: Session,
        farmer_id: int,
        land_parcel_id: int,
        fertilizer_id: int,
        season_id: Optional[int] = None,
        crop_id: Optional[int] = None,
        persist: bool = True,
    ) -> EligibilityCalculation:
        self.registry_service.get_active_farmer(db, farmer_id)
        land = self.registry_service.get_land_parcel(db, land_parcel_id, farmer_id=farmer_id)
        season = self.crop_service.get_season(db, season_id)

        fertilizer = db.get(FertilizerProduct, fertilizer_id)
        if not fertilizer or not fertilizer.is_active:
            raise NotFoundError(
                "Fertilizer product not found or inactive",
                error_code="FERTILIZER_NOT_FOUND",
            )

        resolved_crop_id = crop_id
        if resolved_crop_id is None:
            declaration = db.scalar(
                select(CropDeclaration).where(
                    CropDeclaration.farmer_id == farmer_id,
                    CropDeclaration.land_parcel_id == land_parcel_id,
                    CropDeclaration.season_id == season.id,
                )
            )
            if not declaration:
                raise ValidationError(
                    "Crop declaration is required for this land and season before calculating eligibility",
                    error_code="CROP_DECLARATION_REQUIRED",
                )
            resolved_crop_id = declaration.crop_id

        policy = db.scalar(
            select(EligibilityPolicy)
            .where(
                EligibilityPolicy.crop_id == resolved_crop_id,
                EligibilityPolicy.season_id == season.id,
                EligibilityPolicy.fertilizer_id == fertilizer_id,
                EligibilityPolicy.is_active.is_(True),
            )
            .order_by(EligibilityPolicy.id.desc())
        )
        if not policy:
            raise NotFoundError(
                "No eligibility configuration exists for this crop, season, and fertilizer",
                error_code="ELIGIBILITY_POLICY_MISSING",
            )

        raw_eligible = Decimal(land.acreage) * Decimal(policy.bags_per_acre)
        eligible_bags = int(math.floor(raw_eligible))
        if policy.max_bags_per_parcel is not None:
            eligible_bags = min(eligible_bags, policy.max_bags_per_parcel)

        confirmed_booked = int(
            db.scalar(
                select(func.coalesce(func.sum(Booking.quantity_bags), 0)).where(
                    Booking.farmer_id == farmer_id,
                    Booking.land_parcel_id == land_parcel_id,
                    Booking.season_id == season.id,
                    Booking.fertilizer_id == fertilizer_id,
                    Booking.status == "CONFIRMED",
                )
            )
            or 0
        )

        remaining_bags = max(0, eligible_bags - confirmed_booked)

        calc = EligibilityCalculation(
            farmer_id=farmer_id,
            land_parcel_id=land_parcel_id,
            season_id=season.id,
            crop_id=resolved_crop_id,
            fertilizer_id=fertilizer_id,
            policy_id=policy.id,
            policy_version=policy.policy_version,
            acreage_used=land.acreage,
            eligible_bags=eligible_bags,
            confirmed_booked_bags=confirmed_booked,
            remaining_bags=remaining_bags,
            calculated_at=datetime.now(timezone.utc),
        )
        if persist:
            db.add(calc)
            db.flush()
        return calc
