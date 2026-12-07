from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import (
    admin,
    auth,
    bookings,
    crops,
    dealers,
    demo,
    eligibility,
    farmers_lands,
    health,
    notifications,
    registry,
    telephony,
)
from app.core.config import get_settings
from app.core.exceptions import AppException
from app.core.logging import logger

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="AI-Powered Farmer Fertilizer Telephone Booking System (Hackathon Demo)",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppException)
async def app_exception_handler(_: Request, exc: AppException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": exc.message,
            "error_code": exc.error_code,
            "details": exc.details,
        },
    )


api_prefix = settings.API_V1_PREFIX
app.include_router(health.router, prefix=api_prefix)
app.include_router(registry.router, prefix=api_prefix)
app.include_router(auth.router, prefix=api_prefix)
app.include_router(farmers_lands.farmers_router, prefix=api_prefix)
app.include_router(farmers_lands.lands_router, prefix=api_prefix)
app.include_router(crops.router, prefix=api_prefix)
app.include_router(eligibility.router, prefix=api_prefix)
app.include_router(dealers.router, prefix=api_prefix)
app.include_router(bookings.router, prefix=api_prefix)
app.include_router(telephony.router, prefix=api_prefix)
app.include_router(demo.router, prefix=api_prefix)
app.include_router(notifications.router, prefix=api_prefix)
app.include_router(admin.router, prefix=api_prefix)

logger.info(
    "Application initialized | env=%s | telephony=%s | voice=%s | sms=%s",
    settings.APP_ENV,
    settings.effective_telephony_mode,
    settings.effective_voice_mode,
    settings.effective_sms_mode,
)
