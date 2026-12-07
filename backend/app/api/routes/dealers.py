from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import NotFoundError
from app.database.session import get_db
from app.models.fertilizer import Dealer, DealerInventory, FertilizerProduct
from app.schemas.dealers import (
    DealerInventoryRead,
    FertilizerProductRead,
    RankedDealerCandidate,
)
from app.services.dealer_assignment_service import DealerAssignmentService
from app.services.registry_service import RegistryService

router = APIRouter(tags=["Dealers & Fertilizers"])
dealer_service = DealerAssignmentService()
registry_service = RegistryService()


@router.get("/fertilizers", response_model=list[FertilizerProductRead])
def list_fertilizers(db: Session = Depends(get_db)):
    return list(
        db.scalars(
            select(FertilizerProduct)
            .where(FertilizerProduct.is_active.is_(True))
            .order_by(FertilizerProduct.dtmf_option.asc())
        )
    )


@router.get("/dealers/nearby", response_model=list[RankedDealerCandidate])
def get_nearby_dealers(
    land_id: int = Query(...),
    fertilizer_id: int = Query(...),
    quantity_bags: int = Query(default=1, ge=1),
    db: Session = Depends(get_db),
):
    land = registry_service.get_land_parcel(db, land_id)
    return dealer_service.rank_eligible_dealers(
        db=db,
        land_parcel=land,
        fertilizer_id=fertilizer_id,
        quantity_bags=quantity_bags,
    )


@router.get("/dealers/{dealer_id}/inventory", response_model=list[DealerInventoryRead])
def get_dealer_inventory(dealer_id: int, db: Session = Depends(get_db)):
    dealer = db.get(Dealer, dealer_id)
    if not dealer:
        raise NotFoundError("Dealer not found", error_code="DEALER_NOT_FOUND")
    return list(
        db.scalars(
            select(DealerInventory)
            .options(joinedload(DealerInventory.fertilizer))
            .where(DealerInventory.dealer_id == dealer_id)
            .order_by(DealerInventory.id.asc())
        )
    )
