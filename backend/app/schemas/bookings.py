from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class BookingValidateRequest(BaseModel):
    farmer_id: int
    land_parcel_id: int
    fertilizer_id: int
    quantity_bags: int = Field(..., gt=0)
    season_id: Optional[int] = None


class BookingValidateResponse(BaseModel):
    valid: bool
    reason: Optional[str] = None
    eligible_bags: int = 0
    confirmed_booked_bags: int = 0
    remaining_bags: int = 0
    restriction_active: bool = False
    next_eligible_booking_date: Optional[str] = None
    assigned_dealer_id: Optional[int] = None
    assigned_dealer_name: Optional[str] = None
    assigned_dealer_distance_km: Optional[float] = None
    eligibility_calculation_id: Optional[int] = None


class BookingCreateRequest(BaseModel):
    farmer_id: int
    land_parcel_id: int
    fertilizer_id: int
    quantity_bags: int = Field(..., gt=0)
    idempotency_key: str = Field(..., min_length=4, max_length=100)
    season_id: Optional[int] = None
    call_session_id: Optional[int] = None
    confirmed: bool = False


class BookingCancelRequest(BaseModel):
    reason: str = Field(default="Cancelled by operator/farmer", max_length=255)


class NotificationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_id: int
    recipient_type: str
    recipient_mobile: str
    channel: str
    message_text: str
    status: str
    provider_message_id: Optional[str] = None
    retry_count: int
    last_error: Optional[str] = None
    created_at: datetime
    sent_at: Optional[datetime] = None


class BookingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_reference: str
    idempotency_key: str
    farmer_id: int
    land_parcel_id: int
    crop_declaration_id: int
    season_id: int
    fertilizer_id: int
    quantity_bags: int
    dealer_id: int
    eligibility_calculation_id: int
    call_session_id: Optional[int] = None
    status: str
    booked_at: datetime
    cancelled_at: Optional[datetime] = None
    cancellation_reason: Optional[str] = None
    farmer_name: Optional[str] = None
    dealer_name: Optional[str] = None
    fertilizer_name: Optional[str] = None
    survey_number: Optional[str] = None
    notifications: list[NotificationRead] = []
