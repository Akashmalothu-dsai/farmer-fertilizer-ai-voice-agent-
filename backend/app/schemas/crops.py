from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class CropCatalogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name_en: str
    name_te: str
    name_hi: str
    dtmf_option: int
    is_active: bool


class SeasonRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    start_date: date
    end_date: date
    is_current: bool


class CropDeclarationCreate(BaseModel):
    farmer_id: int
    crop_id: int
    season_id: Optional[int] = None
    call_session_id: Optional[int] = None


class CropCorrectionCreate(BaseModel):
    farmer_id: int
    crop_id: int
    season_id: Optional[int] = None
    call_session_id: Optional[int] = None


class CropDeclarationHistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    crop_declaration_id: int
    crop_id: int
    version: int
    source: str
    action: str
    recorded_at: datetime
    crop: Optional[CropCatalogRead] = None


class CropDeclarationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    farmer_id: int
    land_parcel_id: int
    season_id: int
    crop_id: int
    declared_at: datetime
    source: str
    version: int
    call_session_id: Optional[int] = None
    crop: Optional[CropCatalogRead] = None
    season: Optional[SeasonRead] = None
    history: list[CropDeclarationHistoryRead] = []
