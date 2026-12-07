from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict


class EligibilityCalculateRequest(BaseModel):
    farmer_id: int
    land_parcel_id: int
    fertilizer_id: int
    season_id: Optional[int] = None
    crop_id: Optional[int] = None


class EligibilityCalculationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    farmer_id: int
    land_parcel_id: int
    season_id: int
    crop_id: int
    fertilizer_id: int
    policy_id: int
    policy_version: str
    acreage_used: Decimal
    eligible_bags: int
    confirmed_booked_bags: int
    remaining_bags: int
    calculated_at: datetime
    is_illustrative: bool = True
    disclaimer: str = "Illustrative hackathon eligibility rule only; not official government policy."


class FarmerEligibilitySummaryItem(BaseModel):
    land_parcel_id: int
    survey_number: str
    acreage: Decimal
    crop_name: Optional[str] = None
    fertilizer_id: int
    fertilizer_name: str
    eligible_bags: int
    confirmed_booked_bags: int
    remaining_bags: int
    policy_version: str


class FarmerEligibilitySummary(BaseModel):
    farmer_id: int
    season_code: str
    restriction_active: bool
    next_eligible_booking_date: Optional[str] = None
    last_qualifying_booking_date: Optional[str] = None
    items: list[FarmerEligibilitySummaryItem]
