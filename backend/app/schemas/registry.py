from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class LandHistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    land_parcel_id: int
    previous_crop: str
    agricultural_season: str
    record_date: date
    source: str


class LandParcelRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    farmer_id: int
    survey_number: str
    acreage: Decimal
    village: str
    latitude: float
    longitude: float
    soil_type: Optional[str] = None
    irrigation_type: Optional[str] = None
    history_records: list[LandHistoryRead] = []


class FarmerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    farmer_registration_id: str
    full_name: str
    mobile_number: str
    village: str
    mandal: str
    district: str
    status: str
    registration_date: date


class MobileLookupRequest(BaseModel):
    mobile_number: Optional[str] = Field(default=None, max_length=20)
    farmer_registration_id: Optional[str] = Field(default=None, max_length=32)


class MobileLookupResponse(BaseModel):
    status: str  # FOUND_SINGLE, FOUND_MULTIPLE, NOT_FOUND, INACTIVE, MISSING_NUMBER
    normalized_mobile: Optional[str] = None
    message: str
    requires_registration_id: bool = False
    otp_required: bool = False
    farmer: Optional[FarmerRead] = None
    candidate_count: int = 0
