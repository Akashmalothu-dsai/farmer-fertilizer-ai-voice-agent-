from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictError, NotFoundError
from app.models.admin import AuditLog
from app.models.crops import (
    CropCatalog,
    CropDeclaration,
    CropDeclarationHistory,
    Season,
)
from app.services.registry_service import RegistryService


class CropDeclarationService:
    """Manages seasonal per-land crop declarations and immutable declaration history."""

    def __init__(self) -> None:
        self.registry_service = RegistryService()

    def get_season(self, db: Session, season_id: Optional[int] = None) -> Season:
        if season_id is not None:
            season = db.get(Season, season_id)
        else:
            season = db.scalar(select(Season).where(Season.is_current.is_(True)))
        if not season:
            raise NotFoundError("Active agricultural season not found", error_code="SEASON_NOT_FOUND")
        return season

    def list_crops(self, db: Session, active_only: bool = True) -> list[CropCatalog]:
        stmt = select(CropCatalog).order_by(CropCatalog.dtmf_option.asc())
        if active_only:
            stmt = stmt.where(CropCatalog.is_active.is_(True))
        return list(db.scalars(stmt))

    def get_crop_by_dtmf(self, db: Session, dtmf_option: int) -> Optional[CropCatalog]:
        return db.scalar(
            select(CropCatalog).where(
                CropCatalog.dtmf_option == dtmf_option,
                CropCatalog.is_active.is_(True),
            )
        )

    def get_declaration(
        self,
        db: Session,
        farmer_id: int,
        land_parcel_id: int,
        season_id: Optional[int] = None,
    ) -> Optional[CropDeclaration]:
        self.registry_service.get_land_parcel(db, land_parcel_id, farmer_id=farmer_id)
        season = self.get_season(db, season_id)
        return db.scalar(
            select(CropDeclaration)
            .options(
                joinedload(CropDeclaration.crop),
                joinedload(CropDeclaration.season),
                joinedload(CropDeclaration.history).joinedload(CropDeclarationHistory.crop),
            )
            .where(
                CropDeclaration.farmer_id == farmer_id,
                CropDeclaration.land_parcel_id == land_parcel_id,
                CropDeclaration.season_id == season.id,
            )
        )

    def declare_crop(
        self,
        db: Session,
        farmer_id: int,
        land_parcel_id: int,
        crop_id: int,
        season_id: Optional[int] = None,
        call_session_id: Optional[int] = None,
    ) -> CropDeclaration:
        self.registry_service.get_active_farmer(db, farmer_id)
        self.registry_service.get_land_parcel(db, land_parcel_id, farmer_id=farmer_id)
        season = self.get_season(db, season_id)
        crop = db.get(CropCatalog, crop_id)
        if not crop or not crop.is_active:
            raise NotFoundError("Crop not found in active catalog", error_code="CROP_NOT_FOUND")

        existing = db.scalar(
            select(CropDeclaration).where(
                CropDeclaration.farmer_id == farmer_id,
                CropDeclaration.land_parcel_id == land_parcel_id,
                CropDeclaration.season_id == season.id,
            )
        )
        if existing:
            raise ConflictError(
                "Crop already declared for this land parcel and season. Use crop correction to update.",
                error_code="CROP_ALREADY_DECLARED",
            )

        now = datetime.now(timezone.utc)
        declaration = CropDeclaration(
            farmer_id=farmer_id,
            land_parcel_id=land_parcel_id,
            season_id=season.id,
            crop_id=crop.id,
            declared_at=now,
            source="FARMER_DECLARED",
            version=1,
            call_session_id=call_session_id,
        )
        db.add(declaration)
        db.flush()

        history_entry = CropDeclarationHistory(
            crop_declaration_id=declaration.id,
            farmer_id=farmer_id,
            land_parcel_id=land_parcel_id,
            season_id=season.id,
            crop_id=crop.id,
            version=1,
            source="FARMER_DECLARED",
            action="INITIAL",
            call_session_id=call_session_id,
            recorded_at=now,
        )
        db.add(history_entry)
        db.add(
            AuditLog(
                actor_type="FARMER",
                actor_id=str(farmer_id),
                action="CROP_DECLARED",
                entity_type="crop_declarations",
                entity_id=str(declaration.id),
                details_json={
                    "land_parcel_id": land_parcel_id,
                    "season_id": season.id,
                    "crop_id": crop.id,
                    "version": 1,
                },
            )
        )
        try:
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise ConflictError(
                "Crop already declared for this land parcel and season. Use crop correction to update.",
                error_code="CROP_ALREADY_DECLARED",
            ) from exc
        return self.get_declaration(db, farmer_id, land_parcel_id, season.id)  # type: ignore[return-value]

    def correct_crop(
        self,
        db: Session,
        farmer_id: int,
        land_parcel_id: int,
        crop_id: int,
        season_id: Optional[int] = None,
        call_session_id: Optional[int] = None,
    ) -> CropDeclaration:
        self.registry_service.get_active_farmer(db, farmer_id)
        self.registry_service.get_land_parcel(db, land_parcel_id, farmer_id=farmer_id)
        season = self.get_season(db, season_id)
        crop = db.get(CropCatalog, crop_id)
        if not crop or not crop.is_active:
            raise NotFoundError("Crop not found in active catalog", error_code="CROP_NOT_FOUND")

        declaration = db.scalar(
            select(CropDeclaration).where(
                CropDeclaration.farmer_id == farmer_id,
                CropDeclaration.land_parcel_id == land_parcel_id,
                CropDeclaration.season_id == season.id,
            )
        )
        if not declaration:
            return self.declare_crop(
                db, farmer_id, land_parcel_id, crop_id, season.id, call_session_id
            )

        now = datetime.now(timezone.utc)
        declaration.crop_id = crop.id
        declaration.version += 1
        declaration.declared_at = now
        declaration.call_session_id = call_session_id
        declaration.source = "FARMER_DECLARED"
        db.add(declaration)

        db.add(
            CropDeclarationHistory(
                crop_declaration_id=declaration.id,
                farmer_id=farmer_id,
                land_parcel_id=land_parcel_id,
                season_id=season.id,
                crop_id=crop.id,
                version=declaration.version,
                source="FARMER_DECLARED",
                action="CORRECTION",
                call_session_id=call_session_id,
                recorded_at=now,
            )
        )
        db.add(
            AuditLog(
                actor_type="FARMER",
                actor_id=str(farmer_id),
                action="CROP_CORRECTED",
                entity_type="crop_declarations",
                entity_id=str(declaration.id),
                details_json={
                    "land_parcel_id": land_parcel_id,
                    "season_id": season.id,
                    "crop_id": crop.id,
                    "version": declaration.version,
                },
            )
        )
        try:
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise ConflictError(
                "Crop already declared for this land parcel and season. Use crop correction to update.",
                error_code="CROP_ALREADY_DECLARED",
            ) from exc
        return self.get_declaration(db, farmer_id, land_parcel_id, season.id)  # type: ignore[return-value]
