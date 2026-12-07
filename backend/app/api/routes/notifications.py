from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.database.session import get_db
from app.models.bookings import Notification
from app.schemas.bookings import NotificationRead
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications"])
notification_service = NotificationService()


@router.get("/{notification_id}", response_model=NotificationRead)
def get_notification(notification_id: int, db: Session = Depends(get_db)):
    notification = db.get(Notification, notification_id)
    if not notification:
        raise NotFoundError("Notification not found", error_code="NOTIFICATION_NOT_FOUND")
    return notification


@router.post("/{notification_id}/retry", response_model=NotificationRead)
def retry_notification(notification_id: int, db: Session = Depends(get_db)):
    return notification_service.retry_notification(db, notification_id)
