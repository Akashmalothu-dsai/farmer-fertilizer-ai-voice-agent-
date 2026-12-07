from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.bookings import Booking, Notification
from app.models.fertilizer import Dealer, DealerInventory
from app.models.registry import RegistryFarmer, RegistryLandParcel
from app.schemas.admin import DashboardStats


class AdminService:
    """Dashboard metrics and operational summaries."""

    def get_dashboard_stats(
        self, db: Session, dealer_id: Optional[int] = None
    ) -> DashboardStats:
        settings = get_settings()

        total_farmers = int(db.scalar(select(func.count(RegistryFarmer.id))) or 0)
        active_farmers = int(
            db.scalar(
                select(func.count(RegistryFarmer.id)).where(
                    RegistryFarmer.status == "ACTIVE"
                )
            )
            or 0
        )
        total_land_parcels = int(
            db.scalar(select(func.count(RegistryLandParcel.id))) or 0
        )

        booking_filter = []
        if dealer_id is not None:
            booking_filter.append(Booking.dealer_id == dealer_id)

        total_bookings = int(
            db.scalar(select(func.count(Booking.id)).where(*booking_filter)) or 0
        )
        confirmed_bookings = int(
            db.scalar(
                select(func.count(Booking.id)).where(
                    Booking.status == "CONFIRMED", *booking_filter
                )
            )
            or 0
        )
        cancelled_bookings = int(
            db.scalar(
                select(func.count(Booking.id)).where(
                    Booking.status == "CANCELLED", *booking_filter
                )
            )
            or 0
        )
        failed_bookings = int(
            db.scalar(
                select(func.count(Booking.id)).where(
                    Booking.status == "FAILED", *booking_filter
                )
            )
            or 0
        )
        total_bags_booked = int(
            db.scalar(
                select(func.coalesce(func.sum(Booking.quantity_bags), 0)).where(
                    Booking.status == "CONFIRMED", *booking_filter
                )
            )
            or 0
        )

        inv_filter = []
        if dealer_id is not None:
            inv_filter.append(DealerInventory.dealer_id == dealer_id)

        total_available_stock = int(
            db.scalar(
                select(
                    func.coalesce(func.sum(DealerInventory.available_stock), 0)
                ).where(*inv_filter)
            )
            or 0
        )

        pending_notifications = int(
            db.scalar(
                select(func.count(Notification.id)).where(
                    Notification.status.in_(["PENDING", "FAILED"])
                )
            )
            or 0
        )

        dealer_stmt = select(Dealer).order_by(Dealer.id.asc())
        if dealer_id is not None:
            dealer_stmt = dealer_stmt.where(Dealer.id == dealer_id)
        dealers = list(db.scalars(dealer_stmt))

        workload_list = []
        for d in dealers:
            confirmed_cnt = int(
                db.scalar(
                    select(func.count(Booking.id)).where(
                        Booking.dealer_id == d.id, Booking.status == "CONFIRMED"
                    )
                )
                or 0
            )
            bags_sum = int(
                db.scalar(
                    select(func.coalesce(func.sum(Booking.quantity_bags), 0)).where(
                        Booking.dealer_id == d.id, Booking.status == "CONFIRMED"
                    )
                )
                or 0
            )
            avail_stock = int(
                db.scalar(
                    select(
                        func.coalesce(func.sum(DealerInventory.available_stock), 0)
                    ).where(DealerInventory.dealer_id == d.id)
                )
                or 0
            )
            workload_list.append(
                {
                    "dealer_id": d.id,
                    "dealer_code": d.dealer_code,
                    "shop_name": d.shop_name,
                    "district": d.district,
                    "confirmed_bookings": confirmed_cnt,
                    "bags_booked": bags_sum,
                    "available_stock": avail_stock,
                    "is_active": d.is_active,
                }
            )

        return DashboardStats(
            total_farmers=total_farmers,
            active_farmers=active_farmers,
            total_land_parcels=total_land_parcels,
            total_bookings=total_bookings,
            confirmed_bookings=confirmed_bookings,
            cancelled_bookings=cancelled_bookings,
            failed_bookings=failed_bookings,
            total_bags_booked=total_bags_booked,
            total_available_stock=total_available_stock,
            pending_notifications=pending_notifications,
            dealer_workload=workload_list,
            integration_modes={
                "app_env": settings.APP_ENV,
                "timezone": settings.APP_TIMEZONE,
                "telephony_mode": settings.effective_telephony_mode,
                "voice_mode": settings.effective_voice_mode,
                "sms_mode": settings.effective_sms_mode,
                "otp_mode": "mock" if settings.is_mock_otp_enabled else "live",
            },
        )
