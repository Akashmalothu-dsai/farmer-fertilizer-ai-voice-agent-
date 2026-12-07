from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict


class FertilizerProductRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    unit: str
    bag_weight_kg: Decimal
    dtmf_option: int
    is_active: bool


class DealerInventoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    dealer_id: int
    fertilizer_id: int
    total_stock: int
    reserved_stock: int
    available_stock: int
    updated_at: datetime
    fertilizer: Optional[FertilizerProductRead] = None


class DealerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    dealer_code: str
    shop_name: str
    contact_name: str
    mobile_number: str
    address: str
    village: str
    district: str
    latitude: float
    longitude: float
    service_radius_km: float
    is_active: bool


class RankedDealerCandidate(BaseModel):
    dealer: DealerRead
    distance_km: float
    active_bookings: int
    available_stock: int
    normalized_distance: float
    normalized_workload: float
    score: float
