from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Optional

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class RegistryFarmer(Base):
    __tablename__ = "registry_farmers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    farmer_registration_id: Mapped[str] = mapped_column(
        String(32), unique=True, nullable=False, index=True
    )
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    mobile_number: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    village: Mapped[str] = mapped_column(String(100), nullable=False)
    mandal: Mapped[str] = mapped_column(String(100), nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="ACTIVE", index=True)
    registration_date: Mapped[date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    land_parcels: Mapped[list["RegistryLandParcel"]] = relationship(
        back_populates="farmer", cascade="all, delete-orphan"
    )


class RegistryLandParcel(Base):
    __tablename__ = "registry_land_parcels"
    __table_args__ = (
        UniqueConstraint("farmer_id", "survey_number", name="uq_farmer_survey_number"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    farmer_id: Mapped[int] = mapped_column(
        ForeignKey("registry_farmers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    survey_number: Mapped[str] = mapped_column(String(50), nullable=False)
    acreage: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    village: Mapped[str] = mapped_column(String(100), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    soil_type: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    irrigation_type: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    farmer: Mapped["RegistryFarmer"] = relationship(back_populates="land_parcels")
    history_records: Mapped[list["RegistryLandHistory"]] = relationship(
        back_populates="land_parcel", cascade="all, delete-orphan"
    )


class RegistryLandHistory(Base):
    __tablename__ = "registry_land_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    land_parcel_id: Mapped[int] = mapped_column(
        ForeignKey("registry_land_parcels.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    previous_crop: Mapped[str] = mapped_column(String(80), nullable=False)
    agricultural_season: Mapped[str] = mapped_column(String(60), nullable=False)
    record_date: Mapped[date] = mapped_column(Date, nullable=False)
    source: Mapped[str] = mapped_column(
        String(40), nullable=False, default="OFFICIAL_REGISTRY"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    land_parcel: Mapped["RegistryLandParcel"] = relationship(
        back_populates="history_records"
    )
