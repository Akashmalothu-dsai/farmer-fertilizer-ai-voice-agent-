from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.database.session import get_db
from app.models.crops import Season
from app.schemas.crops import (
    CropCatalogRead,
    CropCorrectionCreate,
    CropDeclarationCreate,
    CropDeclarationRead,
    SeasonRead,
)
from app.services.crop_declaration_service import CropDeclarationService

router = APIRouter(tags=["Crops"])
crop_service = CropDeclarationService()


@router.get("/crops", response_model=list[CropCatalogRead])
def list_crops(db: Session = Depends(get_db)):
    return crop_service.list_crops(db, active_only=True)


@router.get("/seasons", response_model=list[SeasonRead])
def list_seasons(db: Session = Depends(get_db)):
    return list(db.scalars(select(Season).order_by(Season.start_date.desc())))


@router.post("/lands/{land_id}/crop-declaration", response_model=CropDeclarationRead)
def create_crop_declaration(
    land_id: int,
    payload: CropDeclarationCreate,
    db: Session = Depends(get_db),
):
    return crop_service.declare_crop(
        db=db,
        farmer_id=payload.farmer_id,
        land_parcel_id=land_id,
        crop_id=payload.crop_id,
        season_id=payload.season_id,
        call_session_id=payload.call_session_id,
    )


@router.get("/lands/{land_id}/crop-declaration", response_model=CropDeclarationRead)
def get_crop_declaration(
    land_id: int,
    farmer_id: int = Query(...),
    season_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    decl = crop_service.get_declaration(
        db=db,
        farmer_id=farmer_id,
        land_parcel_id=land_id,
        season_id=season_id,
    )
    if not decl:
        raise NotFoundError(
            "No crop declaration recorded for this land parcel and season.",
            error_code="CROP_DECLARATION_NOT_FOUND",
        )
    return decl


@router.post("/lands/{land_id}/crop-correction", response_model=CropDeclarationRead)
def correct_crop_declaration(
    land_id: int,
    payload: CropCorrectionCreate,
    db: Session = Depends(get_db),
):
    return crop_service.correct_crop(
        db=db,
        farmer_id=payload.farmer_id,
        land_parcel_id=land_id,
        crop_id=payload.crop_id,
        season_id=payload.season_id,
        call_session_id=payload.call_session_id,
    )
