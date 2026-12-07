import secrets
from dataclasses import dataclass
from typing import Optional

from app.core.config import get_settings
from app.core.logging import logger


@dataclass
class OtpDispatchResult:
    mode: str
    otp_code: str
    dev_hint: Optional[str]
    message: str


class OtpClient:
    """OTP generation and verification adapter.

    Fixed OTP (123456) is strictly restricted to APP_ENV=development and OTP_MODE=mock.
    """

    def generate_otp(self, mobile_number: str) -> OtpDispatchResult:
        settings = get_settings()
        if settings.is_mock_otp_enabled:
            code = settings.DEVELOPMENT_MOCK_OTP
            logger.info(
                "DEV MOCK OTP generated for mobile=%s otp=%s (not sent via SMS)",
                mobile_number,
                code,
            )
            return OtpDispatchResult(
                mode="mock",
                otp_code=code,
                dev_hint=code,
                message="Development mock OTP generated (check dev hint or server logs).",
            )

        code = f"{secrets.randbelow(900000) + 100000}"
        logger.info("Live OTP generated for mobile=%s (masked)", mobile_number)
        return OtpDispatchResult(
            mode="live",
            otp_code=code,
            dev_hint=None,
            message="OTP dispatched to registered mobile number.",
        )

    def verify_code(self, expected_code: Optional[str], submitted_code: str) -> bool:
        settings = get_settings()
        submitted = submitted_code.strip()
        if settings.is_mock_otp_enabled:
            valid_code = expected_code or settings.DEVELOPMENT_MOCK_OTP
            return secrets.compare_digest(submitted, valid_code)
        if not expected_code:
            return False
        return secrets.compare_digest(submitted, expected_code)
