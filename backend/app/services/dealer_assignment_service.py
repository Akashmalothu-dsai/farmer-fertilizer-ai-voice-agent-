import math

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import ConflictError
from app.models.bookings import Booking
from app.models.fertilizer import Dealer, DealerInventory
from app.models.registry import RegistryLandParcel
from app.schemas.dealers import DealerRead, RankedDealerCandidate


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius_earth_km = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    a = min(1.0, max(0.0, a))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return radius_earth_km * c


class DealerAssignmentService:
    """Ranks and assigns eligible fertilizer dealers using distance, stock, and workload."""

    def rank_eligible_dealers(
        self,
        db: Session,
        land_parcel: RegistryLandParcel,
        fertilizer_id: int,
        quantity_bags: int,
    ) -> list[RankedDealerCandidate]:
        settings = get_settings()
        rows = db.execute(
            select(Dealer, DealerInventory)
            .join(DealerInventory, DealerInventory.dealer_id == Dealer.id)
            .where(
                Dealer.is_active.is_(True),
                DealerInventory.fertilizer_id == fertilizer_id,
                DealerInventory.available_stock >= quantity_bags,
            )
        ).all()

        if not rows:
            return []

        workload_rows = db.execute(
            select(Booking.dealer_id, func.count(Booking.id))
            .where(Booking.status == "CONFIRMED")
            .group_by(Booking.dealer_id)
        ).all()
        workload_map = {dealer_id: int(cnt) for dealer_id, cnt in workload_rows}

        eligible_raw: list[tuple[Dealer, DealerInventory, float, int]] = []
        for dealer, inventory in rows:
            dist = haversine_km(
                land_parcel.latitude,
                land_parcel.longitude,
                dealer.latitude,
                dealer.longitude,
            )
            if dist <= dealer.service_radius_km:
                eligible_raw.append(
                    (dealer, inventory, dist, workload_map.get(dealer.id, 0))
                )

        if not eligible_raw:
            return []

        distances = [item[2] for item in eligible_raw]
        workloads = [item[3] for item in eligible_raw]
        min_d, max_d = min(distances), max(distances)
        min_w, max_w = min(workloads), max(workloads)

        candidates: list[RankedDealerCandidate] = []
        for dealer, inventory, dist, workload in eligible_raw:
            norm_d = (dist - min_d) / (max_d - min_d) if max_d > min_d else 0.0
            norm_w = (workload - min_w) / (max_w - min_w) if max_w > min_w else 0.0
            score = (
                settings.DEALER_DISTANCE_WEIGHT * norm_d
                + settings.DEALER_WORKLOAD_WEIGHT * norm_w
            )
            candidates.append(
                RankedDealerCandidate(
                    dealer=DealerRead.model_validate(dealer),
                    distance_km=round(dist, 2),
                    active_bookings=workload,
                    available_stock=inventory.available_stock,
                    normalized_distance=round(norm_d, 4),
                    normalized_workload=round(norm_w, 4),
                    score=round(score, 6),
                )
            )

        candidates.sort(
            key=lambda c: (c.score, c.distance_km, c.dealer.id)
        )
        return candidates

    def select_best_dealer(
        self,
        db: Session,
        land_parcel: RegistryLandParcel,
        fertilizer_id: int,
        quantity_bags: int,
    ) -> RankedDealerCandidate:
        candidates = self.rank_eligible_dealers(
            db, land_parcel, fertilizer_id, quantity_bags
        )
        if not candidates:
            raise ConflictError(
                "No eligible active dealer with sufficient stock found within service radius.",
                error_code="NO_SUITABLE_DEALER",
            )
        return candidates[0]
