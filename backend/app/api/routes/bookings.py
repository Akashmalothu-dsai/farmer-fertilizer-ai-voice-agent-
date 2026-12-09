from typing import Optional

from fastapi import APIRouter, Body, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.bookings import Booking, Notification
from app.schemas.bookings import (
    BookingCancelRequest,
    BookingCreateRequest,
    BookingRead,
    BookingValidateRequest,
    BookingValidateResponse,
    NotificationRead,
)
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["Bookings"])
booking_service = BookingService()


def _serialize_booking(db: Session, booking: Booking) -> BookingRead:
    notifs = list(
        db.scalars(
            select(Notification)
            .where(Notification.booking_id == booking.id)
            .order_by(Notification.id.asc())
        )
    )
    return BookingRead(
        id=booking.id,
        booking_reference=booking.booking_reference,
        idempotency_key=booking.idempotency_key,
        farmer_id=booking.farmer_id,
        land_parcel_id=booking.land_parcel_id,
        crop_declaration_id=booking.crop_declaration_id,
        season_id=booking.season_id,
        fertilizer_id=booking.fertilizer_id,
        quantity_bags=booking.quantity_bags,
        dealer_id=booking.dealer_id,
        eligibility_calculation_id=booking.eligibility_calculation_id,
        call_session_id=booking.call_session_id,
        status=booking.status,
        booked_at=booking.booked_at,
        cancelled_at=booking.cancelled_at,
        cancellation_reason=booking.cancellation_reason,
        farmer_name=booking.farmer.full_name if booking.farmer else None,
        dealer_name=booking.dealer.shop_name if booking.dealer else None,
        fertilizer_name=booking.fertilizer.name if booking.fertilizer else None,
        survey_number=booking.land_parcel.survey_number if booking.land_parcel else None,
        notifications=[NotificationRead.model_validate(n) for n in notifs],
    )


@router.post("/validate", response_model=BookingValidateResponse)
def validate_booking(payload: BookingValidateRequest, db: Session = Depends(get_db)):
    return booking_service.validate_booking(db, payload)


@router.post("", response_model=BookingRead)
def create_booking(payload: BookingCreateRequest, db: Session = Depends(get_db)):
    booking = booking_service.create_booking(db, payload)
    return _serialize_booking(db, booking)


@router.get("/{booking_id}", response_model=BookingRead)
def get_booking(booking_id: int, db: Session = Depends(get_db)):
    booking = booking_service.get_booking(db, booking_id)
    return _serialize_booking(db, booking)


@router.post("/{booking_id}/cancel", response_model=BookingRead)
def cancel_booking(
    booking_id: int,
    payload: Optional[BookingCancelRequest] = Body(default=None),
    db: Session = Depends(get_db),
):
    reason = payload.reason if payload else "Cancelled by operator/farmer"
    booking = booking_service.cancel_booking(db, booking_id, reason=reason)
    return _serialize_booking(db, booking)
