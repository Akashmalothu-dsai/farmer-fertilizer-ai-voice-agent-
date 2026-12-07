from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.database.session import get_db
from app.models.admin import User
from app.schemas.auth import (
    LoginRequest,
    SendOtpRequest,
    SendOtpResponse,
    TokenResponse,
    UserSummary,
    VerifyOtpRequest,
    VerifyOtpResponse,
)
from app.services.auth_service import AuthService
from app.services.registry_service import RegistryService

router = APIRouter(prefix="/auth", tags=["Authentication"])
auth_service = AuthService()
registry_service = RegistryService()


@router.post("/send-otp", response_model=SendOtpResponse)
def send_otp(payload: SendOtpRequest, db: Session = Depends(get_db)):
    farmer = registry_service.get_active_farmer(db, payload.farmer_id)
    return auth_service.send_farmer_otp(db, farmer)


@router.post("/verify-otp", response_model=VerifyOtpResponse)
def verify_otp(payload: VerifyOtpRequest, db: Session = Depends(get_db)):
    return auth_service.verify_farmer_otp(
        db,
        farmer_id=payload.farmer_id,
        otp=payload.otp,
        call_session_id=payload.call_session_id,
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    return auth_service.login_user(db, payload.username, payload.password)


@router.get("/me", response_model=UserSummary)
def me(current_user: User = Depends(get_current_user)):
    return UserSummary(
        id=current_user.id,
        username=current_user.username,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role.name,
        dealer_id=current_user.dealer_id,
        is_active=current_user.is_active,
    )
