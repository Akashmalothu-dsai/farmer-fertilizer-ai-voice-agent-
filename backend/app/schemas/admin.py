from datetime import date, datetime
from decimal import Decimal
from typing import Any, Optional

from pydantic import BaseModel, Field


class FarmerCreate(BaseModel):
    farmer_registration_id: str
    full_name: str
    mobile_number: str
    village: str
    mandal: str
    district: str
    status: str = "ACTIVE"
    registration_date: date


class FarmerUpdate(BaseModel):
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    village: Optional[str] = None
    mandal: Optional[str] = None
    district: Optional[str] = None
    status: Optional[str] = None


class LandParcelCreate(BaseModel):
    farmer_id: int
    survey_number: str
    acreage: Decimal = Field(..., gt=0)
    village: str
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    soil_type: Optional[str] = None
    irrigation_type: Optional[str] = None


class LandParcelUpdate(BaseModel):
    acreage: Optional[Decimal] = Field(default=None, gt=0)
    village: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    soil_type: Optional[str] = None
    irrigation_type: Optional[str] = None


class DealerCreate(BaseModel):
    dealer_code: str
    shop_name: str
    contact_name: str
    mobile_number: str
    address: str
    village: str
    district: str
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    service_radius_km: float = Field(default=25.0, gt=0)
    is_active: bool = True


class DealerUpdate(BaseModel):
    shop_name: Optional[str] = None
    contact_name: Optional[str] = None
    mobile_number: Optional[str] = None
    address: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    service_radius_km: Optional[float] = Field(default=None, gt=0)
    is_active: Optional[bool] = None


class InventoryUpdateRequest(BaseModel):
    dealer_id: int
    fertilizer_id: int
    total_stock: int = Field(..., ge=0)


class CropCreate(BaseModel):
    code: str
    name_en: str
    name_te: str
    name_hi: str
    dtmf_option: int = Field(..., ge=0)
    is_active: bool = True


class FertilizerCreate(BaseModel):
    code: str
    name: str
    unit: str = "bag"
    bag_weight_kg: Decimal = Field(default=Decimal("45.00"), gt=0)
    dtmf_option: int = Field(..., ge=0)
    is_active: bool = True


class EligibilityPolicyCreate(BaseModel):
    policy_version: str
    crop_id: int
    season_id: int
    fertilizer_id: int
    bags_per_acre: Decimal = Field(..., gt=0)
    max_bags_per_parcel: Optional[int] = Field(default=None, ge=1)
    description: Optional[str] = None
    is_active: bool = True


class UserCreate(BaseModel):
    username: str
    email: str
    full_name: str
    password: str
    role_id: int
    dealer_id: Optional[int] = None
    is_active: bool = True


class DashboardStats(BaseModel):
    total_farmers: int
    active_farmers: int
    total_land_parcels: int
    total_bookings: int
    confirmed_bookings: int
    cancelled_bookings: int
    failed_bookings: int
    total_bags_booked: int
    total_available_stock: int
    pending_notifications: int
    dealer_workload: list[dict[str, Any]]
    integration_modes: dict[str, Any]
