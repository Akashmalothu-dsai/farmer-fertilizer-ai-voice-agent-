from functools import lru_cache
from pathlib import Path
from typing import Annotated, List

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]
ROOT_DIR = BASE_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=[str(ROOT_DIR / ".env"), str(BASE_DIR / ".env")],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_ENV: str = "development"
    APP_NAME: str = "Farmer Fertilizer Booking"
    APP_TIMEZONE: str = "Asia/Kolkata"
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str = (
        "postgresql+psycopg://postgres:postgres@localhost:5432/farmer_fertilizer_demo"
    )

    TELEPHONY_MODE: str = "mock"
    VOICE_MODE: str = "mock"
    SMS_MODE: str = "mock"
    OTP_MODE: str = "mock"

    EXOTEL_ACCOUNT_SID: str = ""
    EXOTEL_API_KEY: str = ""
    EXOTEL_API_TOKEN: str = ""
    EXOTEL_CALLER_ID: str = ""
    EXOTEL_SUBDOMAIN: str = "api.in.exotel.com"

    ELEVENLABS_API_KEY: str = ""
    ELEVENLABS_AGENT_ID: str = ""
    ELEVENLABS_VOICE_ID: str = "EXAVITQu4vr4xnSDxMaL"
    ELEVENLABS_TELUGU_MODEL_ID: str = "eleven_v3"
    ELEVENLABS_MULTILINGUAL_MODEL_ID: str = "eleven_multilingual_v2"
    ELEVENLABS_OUTPUT_FORMAT: str = "mp3_44100_128"
    ELEVENLABS_VOICE_SPEED_TE: float = 0.94
    ELEVENLABS_VOICE_SPEED_DEFAULT: float = 0.98
    ELEVENLABS_STABILITY_TE: float = 0.5
    ELEVENLABS_STABILITY_DEFAULT: float = 0.65
    ELEVENLABS_SIMILARITY_BOOST: float = 0.8
    ELEVENLABS_USE_SPEAKER_BOOST: bool = True

    JWT_SECRET_KEY: str = "dev-only-insecure-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    CORS_ORIGINS: Annotated[List[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    BOOKING_RESTRICTION_DAYS: int = 15
    DEFAULT_SEASON_CODE: str = "KHARIF_2026"
    DEALER_DISTANCE_WEIGHT: float = 0.6
    DEALER_WORKLOAD_WEIGHT: float = 0.4
    DEVELOPMENT_MOCK_OTP: str = "123456"

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v):
        if isinstance(v, str):
            return [item.strip() for item in v.split(",") if item.strip()]
        return v

    @property
    def effective_telephony_mode(self) -> str:
        if (
            self.TELEPHONY_MODE.lower() == "exotel"
            and self.EXOTEL_ACCOUNT_SID
            and self.EXOTEL_API_KEY
            and self.EXOTEL_API_TOKEN
        ):
            return "exotel"
        return "mock"

    @property
    def effective_voice_mode(self) -> str:
        if self.VOICE_MODE.lower() == "elevenlabs" and self.ELEVENLABS_API_KEY:
            return "elevenlabs"
        return "mock"

    @property
    def effective_sms_mode(self) -> str:
        if (
            self.SMS_MODE.lower() == "exotel"
            and self.EXOTEL_ACCOUNT_SID
            and self.EXOTEL_API_KEY
            and self.EXOTEL_API_TOKEN
            and self.EXOTEL_CALLER_ID
        ):
            return "exotel"
        return "mock"

    @property
    def is_mock_otp_enabled(self) -> bool:
        return (
            self.APP_ENV.lower() == "development"
            and self.OTP_MODE.lower() == "mock"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
