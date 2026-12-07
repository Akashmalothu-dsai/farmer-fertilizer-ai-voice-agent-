from typing import Optional

from pydantic import BaseModel, Field


class SendOtpRequest(BaseModel):
    farmer_id: int
    mobile_number: str


class SendOtpResponse(BaseModel):
    sent: bool
    mode: str
    dev_otp: Optional[str] = None
    message: str


class VerifyOtpRequest(BaseModel):
    farmer_id: int
    otp: str = Field(..., min_length=4, max_length=10)
    call_session_id: Optional[int] = None


class VerifyOtpResponse(BaseModel):
    verified: bool
    farmer_id: int
    message: str
    attempts_used: int = 1


class LoginRequest(BaseModel):
    username: str
    password: str


class UserSummary(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    dealer_id: Optional[int] = None
    is_active: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary
