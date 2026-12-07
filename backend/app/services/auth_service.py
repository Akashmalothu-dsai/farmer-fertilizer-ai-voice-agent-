from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import UnauthorizedError
from app.core.security import create_access_token, verify_password
from app.integrations.otp.otp_client import OtpClient
from app.models.admin import AuditLog, User
from app.models.bookings import CallSession
from app.models.registry import RegistryFarmer
from app.schemas.auth import (
    SendOtpResponse,
    TokenResponse,
    UserSummary,
    VerifyOtpResponse,
)

# Ephemeral in-process OTP store for stateless API verify-otp calls without call_session_id
_PENDING_OTP_BY_FARMER: dict[int, str] = {}


class AuthService:
    """Authentication service for both Farmer OTP verification and Admin JWT login."""

    def __init__(self) -> None:
        self.otp_client = OtpClient()

    def send_farmer_otp(
        self,
        db: Session,
        farmer: RegistryFarmer,
        call_session: Optional[CallSession] = None,
    ) -> SendOtpResponse:
        dispatch = self.otp_client.generate_otp(farmer.mobile_number)
        _PENDING_OTP_BY_FARMER[farmer.id] = dispatch.otp_code
        if call_session is not None:
            ctx = dict(call_session.context_json or {})
            ctx["expected_otp"] = dispatch.otp_code
            call_session.context_json = ctx
            db.add(call_session)
            db.flush()

        return SendOtpResponse(
            sent=True,
            mode=dispatch.mode,
            dev_otp=dispatch.dev_hint,
            message=dispatch.message,
        )

    def verify_farmer_otp(
        self,
        db: Session,
        farmer_id: int,
        otp: str,
        call_session_id: Optional[int] = None,
    ) -> VerifyOtpResponse:
        farmer = db.get(RegistryFarmer, farmer_id)
        if not farmer or farmer.status.upper() != "ACTIVE":
            raise UnauthorizedError("Active farmer not found for OTP verification")

        call_session: Optional[CallSession] = None
        expected_code = _PENDING_OTP_BY_FARMER.get(farmer_id)
        attempts_used = 1

        if call_session_id is not None:
            call_session = db.get(CallSession, call_session_id)
            if call_session:
                call_session.otp_attempts += 1
                attempts_used = call_session.otp_attempts
                expected_code = (call_session.context_json or {}).get("expected_otp") or expected_code

        is_valid = self.otp_client.verify_code(expected_code=expected_code, submitted_code=otp)

        if call_session is not None:
            call_session.otp_verified = is_valid
            db.add(call_session)

        db.add(
            AuditLog(
                actor_type="FARMER",
                actor_id=farmer.farmer_registration_id,
                action="OTP_VERIFICATION_SUCCESS" if is_valid else "OTP_VERIFICATION_FAILED",
                entity_type="registry_farmers",
                entity_id=str(farmer.id),
                details_json={"call_session_id": call_session_id, "attempts": attempts_used},
            )
        )
        db.commit()

        if is_valid:
            _PENDING_OTP_BY_FARMER.pop(farmer_id, None)

        return VerifyOtpResponse(
            verified=is_valid,
            farmer_id=farmer_id,
            message="OTP verified successfully." if is_valid else "Invalid OTP.",
            attempts_used=attempts_used,
        )

    def login_user(self, db: Session, username: str, password: str) -> TokenResponse:
        user = db.scalar(
            select(User)
            .options(joinedload(User.role))
            .where(User.username == username)
        )
        if not user or not verify_password(password, user.hashed_password):
            raise UnauthorizedError("Invalid username or password", error_code="INVALID_CREDENTIALS")
        if not user.is_active:
            raise UnauthorizedError("User account is disabled", error_code="USER_DISABLED")

        token = create_access_token(
            subject=user.username,
            role=user.role.name,
            dealer_id=user.dealer_id,
        )
        return TokenResponse(
            access_token=token,
            user=UserSummary(
                id=user.id,
                username=user.username,
                email=user.email,
                full_name=user.full_name,
                role=user.role.name,
                dealer_id=user.dealer_id,
                is_active=user.is_active,
            ),
        )
