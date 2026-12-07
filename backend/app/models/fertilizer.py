from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class FertilizerProduct(Base):
    __tablename__ = "fertilizer_products"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False, default="bag")
    bag_weight_kg: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False, default=Decimal("45.00"))
    dtmf_option: Mapped[int] = mapped_column(Integer, unique=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EligibilityPolicy(Base):
    __tablename__ = "eligibility_policies"
    __table_args__ = (
        UniqueConstraint(
            "crop_id",
            "season_id",
            "fertilizer_id",
            "policy_version",
            name="uq_eligibility_policy_tuple",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    policy_version: Mapped[str] = mapped_column(String(40), nullable=False)
    crop_id: Mapped[int] = mapped_column(
        ForeignKey("crop_catalog.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    season_id: Mapped[int] = mapped_column(
        ForeignKey("seasons.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    fertilizer_id: Mapped[int] = mapped_column(
        ForeignKey("fertilizer_products.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    bags_per_acre: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    max_bags_per_parcel: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    is_illustrative: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    crop: Mapped["CropCatalog"] = relationship("CropCatalog")
    season: Mapped["Season"] = relationship("Season")
    fertilizer: Mapped["FertilizerProduct"] = relationship("FertilizerProduct")


class EligibilityCalculation(Base):
    __tablename__ = "eligibility_calculations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    farmer_id: Mapped[int] = mapped_column(
        ForeignKey("registry_farmers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    land_parcel_id: Mapped[int] = mapped_column(
        ForeignKey("registry_land_parcels.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    season_id: Mapped[int] = mapped_column(
        ForeignKey("seasons.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    crop_id: Mapped[int] = mapped_column(
        ForeignKey("crop_catalog.id", ondelete="RESTRICT"), nullable=False
    )
    fertilizer_id: Mapped[int] = mapped_column(
        ForeignKey("fertilizer_products.id", ondelete="RESTRICT"), nullable=False
    )
    policy_id: Mapped[int] = mapped_column(
        ForeignKey("eligibility_policies.id", ondelete="RESTRICT"), nullable=False
    )
    policy_version: Mapped[str] = mapped_column(String(40), nullable=False)
    acreage_used: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    eligible_bags: Mapped[int] = mapped_column(Integer, nullable=False)
    confirmed_booked_bags: Mapped[int] = mapped_column(Integer, nullable=False)
    remaining_bags: Mapped[int] = mapped_column(Integer, nullable=False)
    calculated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Dealer(Base):
    __tablename__ = "dealers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    dealer_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    shop_name: Mapped[str] = mapped_column(String(140), nullable=False)
    contact_name: Mapped[str] = mapped_column(String(120), nullable=False)
    mobile_number: Mapped[str] = mapped_column(String(20), nullable=False)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    village: Mapped[str] = mapped_column(String(100), nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    service_radius_km: Mapped[float] = mapped_column(Float, nullable=False, default=25.0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    inventory_items: Mapped[list["DealerInventory"]] = relationship(
        back_populates="dealer", cascade="all, delete-orphan"
    )


class DealerInventory(Base):
    __tablename__ = "dealer_inventory"
    __table_args__ = (
        UniqueConstraint("dealer_id", "fertilizer_id", name="uq_dealer_fertilizer_inventory"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    dealer_id: Mapped[int] = mapped_column(
        ForeignKey("dealers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fertilizer_id: Mapped[int] = mapped_column(
        ForeignKey("fertilizer_products.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    total_stock: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    reserved_stock: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    available_stock: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    dealer: Mapped["Dealer"] = relationship(back_populates="inventory_items")
    fertilizer: Mapped["FertilizerProduct"] = relationship("FertilizerProduct")
