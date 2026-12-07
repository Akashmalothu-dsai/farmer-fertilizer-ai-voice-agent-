from datetime import date, datetime, timezone
from typing import Optional

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class CropCatalog(Base):
    __tablename__ = "crop_catalog"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    name_en: Mapped[str] = mapped_column(String(80), nullable=False)
    name_te: Mapped[str] = mapped_column(String(80), nullable=False)
    name_hi: Mapped[str] = mapped_column(String(80), nullable=False)
    dtmf_option: Mapped[int] = mapped_column(Integer, unique=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Season(Base):
    __tablename__ = "seasons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    is_current: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class CropDeclaration(Base):
    __tablename__ = "crop_declarations"
    __table_args__ = (
        UniqueConstraint(
            "farmer_id",
            "land_parcel_id",
            "season_id",
            name="uq_crop_decl_farmer_land_season",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    farmer_id: Mapped[int] = mapped_column(
        ForeignKey("registry_farmers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    land_parcel_id: Mapped[int] = mapped_column(
        ForeignKey("registry_land_parcels.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    season_id: Mapped[int] = mapped_column(
        ForeignKey("seasons.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    crop_id: Mapped[int] = mapped_column(
        ForeignKey("crop_catalog.id", ondelete="RESTRICT"), nullable=False
    )
    declared_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    source: Mapped[str] = mapped_column(
        String(40), nullable=False, default="FARMER_DECLARED"
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    call_session_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("call_sessions.id", ondelete="SET NULL"), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    crop: Mapped["CropCatalog"] = relationship()
    season: Mapped["Season"] = relationship()
    history: Mapped[list["CropDeclarationHistory"]] = relationship(
        back_populates="declaration", cascade="all, delete-orphan"
    )


class CropDeclarationHistory(Base):
    __tablename__ = "crop_declaration_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    crop_declaration_id: Mapped[int] = mapped_column(
        ForeignKey("crop_declarations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    farmer_id: Mapped[int] = mapped_column(
        ForeignKey("registry_farmers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    land_parcel_id: Mapped[int] = mapped_column(
        ForeignKey("registry_land_parcels.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    season_id: Mapped[int] = mapped_column(
        ForeignKey("seasons.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    crop_id: Mapped[int] = mapped_column(
        ForeignKey("crop_catalog.id", ondelete="RESTRICT"), nullable=False
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    source: Mapped[str] = mapped_column(String(40), nullable=False)
    action: Mapped[str] = mapped_column(String(30), nullable=False)
    call_session_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("call_sessions.id", ondelete="SET NULL"), nullable=True
    )
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    declaration: Mapped["CropDeclaration"] = relationship(back_populates="history")
    crop: Mapped["CropCatalog"] = relationship()
