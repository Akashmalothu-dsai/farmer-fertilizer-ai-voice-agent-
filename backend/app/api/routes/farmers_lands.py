from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.registry import LandParcelRead
from app.services.registry_service import RegistryService

farmers_router = APIRouter(prefix="/farmers", tags=["Farmers"])
lands_router = APIRouter(prefix="/lands", tags=["Lands"])
registry_service = RegistryService()


@farmers_router.get("/{farmer_id}/lands", response_model=list[LandParcelRead])
def get_farmer_lands(farmer_id: int, db: Session = Depends(get_db)):
    return registry_service.get_farmer_lands(db, farmer_id)


@lands_router.get("/{land_id}", response_model=LandParcelRead)
def get_land_detail(
    land_id: int,
    farmer_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return registry_service.get_land_parcel(db, land_id, farmer_id=farmer_id)
