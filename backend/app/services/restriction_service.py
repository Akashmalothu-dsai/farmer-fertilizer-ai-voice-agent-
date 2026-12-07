from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Optional
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.bookings import Booking


@dataclass
class RestrictionStatus:
    restricted: bool
    last_qualifying_booking_date: Optional[str]
    next_eligible_booking_date: Optional[str]
    days_remaining: int
    message: str


class BookingRestrictionService:
    """Enforces the configurable 15-day restriction across the entire farmer registration."""

    def check_farmer_restriction(
        self,
        db: Session,
        farmer_id: int,
        reference_utc: Optional[datetime] = None,
    ) -> RestrictionStatus:
        settings = get_settings()
        ist = ZoneInfo(settings.APP_TIMEZONE)
        now_utc = reference_utc or datetime.now(timezone.utc)
        now_ist_date = now_utc.astimezone(ist).date()

        latest_confirmed = db.scalar(
            select(Booking)
            .where(
                Booking.farmer_id == farmer_id,
                Booking.status == "CONFIRMED",
            )
            .order_by(Booking.booked_at.desc())
        )

        if not latest_confirmed:
            return RestrictionStatus(
                restricted=False,
                last_qualifying_booking_date=None,
                next_eligible_booking_date=None,
                days_remaining=0,
                message="No prior qualifying booking found.",
            )

        booked_at = latest_confirmed.booked_at
        if booked_at.tzinfo is None:
            booked_at = booked_at.replace(tzinfo=timezone.utc)

        last_ist_date = booked_at.astimezone(ist).date()
        restriction_days = settings.BOOKING_RESTRICTION_DAYS
        unlock_date = last_ist_date + timedelta(days=restriction_days)
        days_elapsed = (now_ist_date - last_ist_date).days

        if days_elapsed < restriction_days:
            days_remaining = restriction_days - days_elapsed
            unlock_str = unlock_date.isoformat()
            last_str = last_ist_date.isoformat()
            return RestrictionStatus(
                restricted=True,
                last_qualifying_booking_date=last_str,
                next_eligible_booking_date=unlock_str,
                days_remaining=days_remaining,
                message=(
                    "You have already completed a fertilizer booking recently. "
                    f"Your next booking can be made on or after {unlock_str}."
                ),
            )

        return RestrictionStatus(
            restricted=False,
            last_qualifying_booking_date=last_ist_date.isoformat(),
            next_eligible_booking_date=unlock_date.isoformat(),
            days_remaining=0,
            message="15-day restriction window has elapsed; farmer is eligible to book.",
        )
