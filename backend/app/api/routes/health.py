from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import get_db

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    settings = get_settings()
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "env": settings.APP_ENV,
        "timezone": settings.APP_TIMEZONE,
        "modes": {
            "telephony": settings.effective_telephony_mode,
            "voice": settings.effective_voice_mode,
            "sms": settings.effective_sms_mode,
            "otp": "mock" if settings.is_mock_otp_enabled else "live",
        },
    }
