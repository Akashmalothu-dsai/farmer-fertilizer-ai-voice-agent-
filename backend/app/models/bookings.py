from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class CallSession(Base):
    __tablename__ = "call_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    call_sid: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    channel: Mapped[str] = mapped_column(String(20), nullable=False, default="SIMULATOR")
    caller_mobile: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, index=True)
    language: Mapped[str] = mapped_column(String(10), nullable=False, default="en")
    state: Mapped[str] = mapped_column(String(50), nullable=False, default="LANGUAGE_SELECTION")
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="ACTIVE", index=True)
    authenticated_farmer_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("registry_farmers.id", ondelete="SET NULL"), nullable=True
    )
    selected_land_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("registry_land_parcels.id", ondelete="SET NULL"), nullable=True
    )
    selected_crop_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("crop_catalog.id", ondelete="SET NULL"), nullable=True
    )
    selected_fertilizer_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("fertilizer_products.id", ondelete="SET NULL"), nullable=True
    )
    requested_quantity: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    eligibility_calculation_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("eligibility_calculations.id", ondelete="SET NULL"), nullable=True
    )
    assigned_dealer_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("dealers.id", ondelete="SET NULL"), nullable=True
    )
    booking_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    otp_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    otp_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    context_json: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    transcript_json: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    booking_reference: Mapped[str] = mapped_column(
        String(32), unique=True, nullable=False, index=True
    )
    idempotency_key: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False, index=True
    )
    farmer_id: Mapped[int] = mapped_column(
        ForeignKey("registry_farmers.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    land_parcel_id: Mapped[int] = mapped_column(
        ForeignKey("registry_land_parcels.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    crop_declaration_id: Mapped[int] = mapped_column(
        ForeignKey("crop_declarations.id", ondelete="RESTRICT"), nullable=False
    )
    season_id: Mapped[int] = mapped_column(
        ForeignKey("seasons.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    fertilizer_id: Mapped[int] = mapped_column(
        ForeignKey("fertilizer_products.id", ondelete="RESTRICT"), nullable=False
    )
    quantity_bags: Mapped[int] = mapped_column(Integer, nullable=False)
    dealer_id: Mapped[int] = mapped_column(
        ForeignKey("dealers.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    eligibility_calculation_id: Mapped[int] = mapped_column(
        ForeignKey("eligibility_calculations.id", ondelete="RESTRICT"), nullable=False
    )
    call_session_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("call_sessions.id", ondelete="SET NULL"), nullable=True
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="CONFIRMED", index=True
    )
    booked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False, index=True
    )
    cancelled_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    cancellation_reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    farmer = relationship("RegistryFarmer")
    land_parcel = relationship("RegistryLandParcel")
    crop_declaration = relationship("CropDeclaration")
    season = relationship("Season")
    fertilizer = relationship("FertilizerProduct")
    dealer = relationship("Dealer")


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    recipient_type: Mapped[str] = mapped_column(String(20), nullable=False)
    recipient_mobile: Mapped[str] = mapped_column(String(20), nullable=False)
    channel: Mapped[str] = mapped_column(String(20), nullable=False, default="SMS")
    message_text: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="PENDING", index=True
    )
    provider_message_id: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    retry_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    outbox_entries: Mapped[list["NotificationOutbox"]] = relationship(
        back_populates="notification", cascade="all, delete-orphan"
    )


class NotificationOutbox(Base):
    __tablename__ = "notification_outbox"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    notification_id: Mapped[int] = mapped_column(
        ForeignKey("notifications.id", ondelete="CASCADE"), nullable=False, index=True
    )
    recipient_type: Mapped[str] = mapped_column(String(20), nullable=False)
    recipient_mobile: Mapped[str] = mapped_column(String(20), nullable=False)
    message_text: Mapped[str] = mapped_column(Text, nullable=False)
    mode: Mapped[str] = mapped_column(String(20), nullable=False, default="mock")
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="QUEUED")
    payload_json: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    notification: Mapped["Notification"] = relationship(back_populates="outbox_entries")
