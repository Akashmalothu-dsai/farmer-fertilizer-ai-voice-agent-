from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.registry import LandParcelRead, MobileLookupRequest, MobileLookupResponse
from app.services.registry_service import RegistryService

router = APIRouter(prefix="/registry", tags=["Registry"])
registry_service = RegistryService()


@router.post("/lookup-mobile", response_model=MobileLookupResponse)
def lookup_mobile(payload: MobileLookupRequest, db: Session = Depends(get_db)):
    return registry_service.lookup_mobile(
        db,
        mobile_number=payload.mobile_number,
        farmer_registration_id=payload.farmer_registration_id,
    )


@router.get("/farmers/{farmer_id}/lands", response_model=list[LandParcelRead])
def get_registry_farmer_lands(farmer_id: int, db: Session = Depends(get_db)):
    return registry_service.get_farmer_lands(db, farmer_id)
