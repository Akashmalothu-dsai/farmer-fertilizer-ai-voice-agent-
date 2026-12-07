import re
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.registry import RegistryFarmer, RegistryLandParcel
from app.schemas.registry import FarmerRead, MobileLookupResponse


def normalize_mobile_number(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    if len(digits) != 10:
        return None
    return digits


class RegistryService:
    """Service for local government-style farmer & land parcel registry lookups."""

    def lookup_mobile(
        self,
        db: Session,
        mobile_number: Optional[str],
        farmer_registration_id: Optional[str] = None,
    ) -> MobileLookupResponse:
        normalized = normalize_mobile_number(mobile_number)
        if not normalized:
            return MobileLookupResponse(
                status="MISSING_NUMBER",
                normalized_mobile=None,
                message=(
                    "Caller mobile number is unavailable or invalid. "
                    "Please use your registered 10-digit mobile number."
                ),
            )

        farmers = list(
            db.scalars(
                select(RegistryFarmer)
                .where(RegistryFarmer.mobile_number == normalized)
                .order_by(RegistryFarmer.id.asc())
            )
        )

        if not farmers:
            return MobileLookupResponse(
                status="NOT_FOUND",
                normalized_mobile=normalized,
                message=(
                    "Your mobile number is not linked to an active farmer registration. "
                    "Please complete your registration through the authorized registration center."
                ),
            )

        if len(farmers) > 1:
            if not farmer_registration_id:
                return MobileLookupResponse(
                    status="FOUND_MULTIPLE",
                    normalized_mobile=normalized,
                    requires_registration_id=True,
                    otp_required=False,
                    candidate_count=len(farmers),
                    message=(
                        "Multiple farmer registrations found for this mobile number. "
                        "Please provide your farmer registration ID."
                    ),
                )
            cleaned_reg = farmer_registration_id.strip().upper()
            matched = [
                f
                for f in farmers
                if f.farmer_registration_id.upper() == cleaned_reg
                or f.farmer_registration_id.upper().endswith(f"-{cleaned_reg}")
                or re.sub(r"\D", "", f.farmer_registration_id) == re.sub(r"\D", "", cleaned_reg)
            ]
            if not matched:
                return MobileLookupResponse(
                    status="NOT_FOUND",
                    normalized_mobile=normalized,
                    requires_registration_id=True,
                    candidate_count=len(farmers),
                    message="No farmer registration matched the provided registration ID.",
                )
            farmer = matched[0]
        else:
            farmer = farmers[0]

        if farmer.status.upper() != "ACTIVE":
            return MobileLookupResponse(
                status="INACTIVE",
                normalized_mobile=normalized,
                otp_required=False,
                message=(
                    "Your farmer registration is inactive. "
                    "Please contact your local agriculture center."
                ),
            )

        return MobileLookupResponse(
            status="FOUND_SINGLE",
            normalized_mobile=normalized,
            otp_required=True,
            farmer=FarmerRead.model_validate(farmer),
            candidate_count=len(farmers),
            message="Active farmer registration found. OTP verification required.",
        )

    def get_active_farmer(self, db: Session, farmer_id: int) -> RegistryFarmer:
        farmer = db.get(RegistryFarmer, farmer_id)
        if not farmer:
            raise NotFoundError("Farmer not found", error_code="FARMER_NOT_FOUND")
        if farmer.status.upper() != "ACTIVE":
            raise ForbiddenError(
                "Farmer registration is inactive", error_code="FARMER_INACTIVE"
            )
        return farmer

    def get_farmer_lands(self, db: Session, farmer_id: int) -> list[RegistryLandParcel]:
        self.get_active_farmer(db, farmer_id)
        return list(
            db.scalars(
                select(RegistryLandParcel)
                .options(joinedload(RegistryLandParcel.history_records))
                .where(RegistryLandParcel.farmer_id == farmer_id)
                .order_by(RegistryLandParcel.id.asc())
            ).unique()
        )

    def get_land_parcel(
        self, db: Session, land_id: int, farmer_id: Optional[int] = None
    ) -> RegistryLandParcel:
        land = db.scalar(
            select(RegistryLandParcel)
            .options(joinedload(RegistryLandParcel.history_records))
            .where(RegistryLandParcel.id == land_id)
        )
        if not land:
            raise NotFoundError("Land parcel not found", error_code="LAND_NOT_FOUND")
        if farmer_id is not None and land.farmer_id != farmer_id:
            raise ForbiddenError(
                "Selected land parcel does not belong to the authenticated farmer",
                error_code="UNAUTHORIZED_LAND_ACCESS",
            )
        return land
