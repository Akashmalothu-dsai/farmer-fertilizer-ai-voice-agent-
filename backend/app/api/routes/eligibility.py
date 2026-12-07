from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.database.session import get_db
from app.models.fertilizer import FertilizerProduct
from app.schemas.eligibility import (
    EligibilityCalculateRequest,
    EligibilityCalculationRead,
    FarmerEligibilitySummary,
    FarmerEligibilitySummaryItem,
)
from app.services.crop_declaration_service import CropDeclarationService
from app.services.eligibility_service import FertilizerEligibilityService
from app.services.registry_service import RegistryService
from app.services.restriction_service import BookingRestrictionService

router = APIRouter(tags=["Eligibility"])
eligibility_service = FertilizerEligibilityService()
registry_service = RegistryService()
crop_service = CropDeclarationService()
restriction_service = BookingRestrictionService()


@router.post("/eligibility/calculate", response_model=EligibilityCalculationRead)
def calculate_eligibility(
    payload: EligibilityCalculateRequest,
    db: Session = Depends(get_db),
):
    calc = eligibility_service.calculate(
        db=db,
        farmer_id=payload.farmer_id,
        land_parcel_id=payload.land_parcel_id,
        fertilizer_id=payload.fertilizer_id,
        season_id=payload.season_id,
        crop_id=payload.crop_id,
        persist=True,
    )
    db.commit()
    db.refresh(calc)
    return calc


@router.get("/farmers/{farmer_id}/eligibility", response_model=FarmerEligibilitySummary)
def get_farmer_eligibility(
    farmer_id: int,
    season_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    lands = registry_service.get_farmer_lands(db, farmer_id)
    season = crop_service.get_season(db, season_id)
    restriction = restriction_service.check_farmer_restriction(db, farmer_id)
    products = list(
        db.scalars(
            select(FertilizerProduct)
            .where(FertilizerProduct.is_active.is_(True))
            .order_by(FertilizerProduct.dtmf_option.asc())
        )
    )

    items: list[FarmerEligibilitySummaryItem] = []
    for land in lands:
        decl = crop_service.get_declaration(db, farmer_id, land.id, season.id)
        if not decl:
            continue
        for product in products:
            try:
                calc = eligibility_service.calculate(
                    db=db,
                    farmer_id=farmer_id,
                    land_parcel_id=land.id,
                    fertilizer_id=product.id,
                    season_id=season.id,
                    crop_id=decl.crop_id,
                    persist=False,
                )
            except AppException:
                continue
            items.append(
                FarmerEligibilitySummaryItem(
                    land_parcel_id=land.id,
                    survey_number=land.survey_number,
                    acreage=land.acreage,
                    crop_name=decl.crop.name_en if decl.crop else None,
                    fertilizer_id=product.id,
                    fertilizer_name=product.name,
                    eligible_bags=calc.eligible_bags,
                    confirmed_booked_bags=calc.confirmed_booked_bags,
                    remaining_bags=calc.remaining_bags,
                    policy_version=calc.policy_version,
                )
            )

    return FarmerEligibilitySummary(
        farmer_id=farmer_id,
        season_code=season.code,
        restriction_active=restriction.restricted,
        next_eligible_booking_date=restriction.next_eligible_booking_date,
        last_qualifying_booking_date=restriction.last_qualifying_booking_date,
        items=items,
    )
