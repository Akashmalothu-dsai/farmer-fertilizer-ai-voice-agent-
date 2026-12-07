from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class DemoCallStartRequest(BaseModel):
    caller_mobile: Optional[str] = None


class DemoCallInputRequest(BaseModel):
    digits: str = Field(..., min_length=1, max_length=32)


class TranscriptEntry(BaseModel):
    speaker: str  # AGENT or FARMER
    text: str
    digits: Optional[str] = None
    state: str
    timestamp: str


class CallSessionStateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    call_sid: str
    channel: str
    caller_mobile: Optional[str] = None
    language: str
    state: str
    status: str
    prompt_text: str
    voice_mode: str
    audio_base64: Optional[str] = None
    otp_verified: bool
    otp_attempts: int = 0
    dev_otp_hint: Optional[str] = None
    authenticated_farmer_id: Optional[int] = None
    selected_land_id: Optional[int] = None
    selected_crop_id: Optional[int] = None
    selected_fertilizer_id: Optional[int] = None
    requested_quantity: Optional[int] = None
    assigned_dealer_id: Optional[int] = None
    booking_id: Optional[int] = None
    context_json: dict[str, Any] = {}
    transcript_json: list[dict[str, Any]] = []
    started_at: datetime
    ended_at: Optional[datetime] = None
