from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import NotFoundError
from app.core.logging import logger
from app.integrations.sms.sms_client import SmsClient
from app.models.bookings import Booking, Notification, NotificationOutbox


class NotificationService:
    """Dispatches and tracks farmer & dealer SMS notifications with outbox and retry support."""

    def __init__(self, sms_client: Optional[SmsClient] = None) -> None:
        self.sms_client = sms_client or SmsClient()

    def build_farmer_message(self, booking: Booking) -> str:
        return (
            "Your fertilizer booking is successful.\n\n"
            f"Booking ID: {booking.booking_reference}\n"
            f"Fertilizer: {booking.fertilizer.name}\n"
            f"Bags: {booking.quantity_bags}\n"
            f"Dealer: {booking.dealer.shop_name}\n\n"
            "Please visit the dealer with your booking ID."
        )

    def build_dealer_message(self, booking: Booking) -> str:
        return (
            "New fertilizer booking received.\n\n"
            f"Booking ID: {booking.booking_reference}\n"
            f"Fertilizer: {booking.fertilizer.name}\n"
            f"Number of bags: {booking.quantity_bags}\n\n"
            "Please prepare the fertilizer for collection."
        )

    def dispatch_booking_notifications(
        self, db: Session, booking: Booking
    ) -> list[Notification]:
        targets = [
            (
                "FARMER",
                booking.farmer.mobile_number,
                self.build_farmer_message(booking),
            ),
            (
                "DEALER",
                booking.dealer.mobile_number,
                self.build_dealer_message(booking),
            ),
        ]

        created: list[Notification] = []
        for recipient_type, mobile, message_text in targets:
            notification = Notification(
                booking_id=booking.id,
                recipient_type=recipient_type,
                recipient_mobile=mobile,
                channel="SMS",
                message_text=message_text,
                status="PENDING",
            )
            db.add(notification)
            db.flush()
            self._deliver_notification(db, notification)
            created.append(notification)

        db.commit()
        return created

    def _deliver_notification(self, db: Session, notification: Notification) -> None:
        settings = get_settings()
        try:
            result = self.sms_client.send_sms(
                to_mobile=notification.recipient_mobile,
                body=notification.message_text,
            )
            if result.success:
                notification.status = "SENT"
                notification.provider_message_id = result.provider_message_id
                notification.sent_at = datetime.now(timezone.utc)
                notification.last_error = None
            else:
                notification.status = "FAILED"
                notification.last_error = result.error or "Unknown SMS provider error"
        except Exception as exc:
            logger.exception(
                "Notification %s delivery threw exception", notification.id
            )
            notification.status = "FAILED"
            notification.last_error = str(exc)
            result_mode = settings.effective_sms_mode
            result_payload = {"error": str(exc)}
        else:
            result_mode = result.mode
            result_payload = result.raw_payload or {}

        db.add(notification)
        db.add(
            NotificationOutbox(
                notification_id=notification.id,
                recipient_type=notification.recipient_type,
                recipient_mobile=notification.recipient_mobile,
                message_text=notification.message_text,
                mode=result_mode,
                status=notification.status,
                payload_json=result_payload,
            )
        )

    def retry_notification(self, db: Session, notification_id: int) -> Notification:
        notification = db.get(Notification, notification_id)
        if not notification:
            raise NotFoundError("Notification not found", error_code="NOTIFICATION_NOT_FOUND")
        notification.retry_count += 1
        self._deliver_notification(db, notification)
        db.commit()
        db.refresh(notification)
        return notification
