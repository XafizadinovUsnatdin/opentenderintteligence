from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Any

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, Mapper, mapped_column, relationship

# =====================================================================
# 1. ANNOTATED TYPE REGISTRY (Centralized Type Safety)
# =====================================================================

intpk = Annotated[int, mapped_column(BigInteger, primary_key=True)]

str_15 = Annotated[str, mapped_column(String(length=15))]
str_30 = Annotated[str, mapped_column(String(length=30))]
str_50 = Annotated[str, mapped_column(String(length=50))]
str_100 = Annotated[str, mapped_column(String(length=100))]
str_255 = Annotated[str, mapped_column(String(length=255))]
str_512 = Annotated[str, mapped_column(String(length=512))]
str_1024 = Annotated[str, mapped_column(String(length=1024))]
url_str = Annotated[str, mapped_column(String(length=2048))]

json_dict = Annotated[dict[str, Any], mapped_column(JSONB, server_default="{}")]
json_list = Annotated[list[Any], mapped_column(JSONB, server_default="[]")]

money = Annotated[Decimal, mapped_column(Numeric(precision=18, scale=4))]


# =====================================================================
# 2. DECLARATIVE BASE & ARCHITECTURAL MIXINS
# =====================================================================


class Base(DeclarativeBase):
    """Declarative base acting as the root registry for all domain entities."""
    pass


class TimestampMixin:
    """Encapsulates standardized, timezone-aware database audit tracking."""
    ingested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class ReprMixin:
    """Automatically constructs clean string outputs for testing/logging."""
    __mapper__: Mapper[Any]

    def __repr__(self) -> str:
        columns: list[str] = list(self.__mapper__.columns.keys())[:3]
        attrs: str = ", ".join(f"{col}={getattr(self, col)!r}" for col in columns)
        return f"<{self.__class__.__name__}({attrs})>"


# =====================================================================
# 3. DOMAIN MODELS & VIEWS
# =====================================================================


class AuditCaptureCatalog(Base, TimestampMixin, ReprMixin):
    __tablename__: str = "audit_capture_catalog"

    capture_key: Mapped[str_100] = mapped_column(primary_key=True)
    capture_file: Mapped[str_512]
    requested_url: Mapped[url_str | None]
    final_url: Mapped[url_str | None]
    title: Mapped[str_512 | None]
    site_note: Mapped[str_1024 | None]
    request_count: Mapped[int] = mapped_column(BigInteger)

    hosts_json: Mapped[json_dict]
    statuses_json: Mapped[json_dict]
    public_families_json: Mapped[json_dict]
    rpc_methods_json: Mapped[json_dict]
    auth_only_endpoints_json: Mapped[json_dict]
    request_failures_json: Mapped[json_dict]
    page_errors_json: Mapped[json_dict]
    source_files_json: Mapped[json_dict]


class AuditCaptureEndpoint(Base, TimestampMixin, ReprMixin):
    __tablename__: str = "audit_capture_endpoints"

    capture_key: Mapped[str_100] = mapped_column(primary_key=True)
    endpoint_key: Mapped[str_255] = mapped_column(primary_key=True)

    method: Mapped[str_15]
    host: Mapped[str_255] = mapped_column(index=True)
    path: Mapped[url_str]
    request_count: Mapped[int] = mapped_column(BigInteger)

    families_json: Mapped[json_dict]
    sample_urls_json: Mapped[json_list]
    statuses_json: Mapped[json_dict]
    content_types_json: Mapped[json_list]
    resource_types_json: Mapped[json_list]
    query_keys_json: Mapped[json_list]
    rpc_methods_json: Mapped[json_list]
    request_param_keys_json: Mapped[json_list]
    response_shapes_json: Mapped[json_dict]

    sample_post_data: Mapped[json_dict | None]
    sample_response_preview: Mapped[json_dict | None]


class TenderCategory(Base, TimestampMixin, ReprMixin):
    __tablename__: str = "tender_categories"

    category_id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    source_name: Mapped[str_100]
    category_name: Mapped[str_255 | None]
    raw_json: Mapped[json_dict]

    tender_evidences: Mapped[list[TenderEvidence]] = relationship(back_populates="category")
    tender_products: Mapped[list[TenderProduct]] = relationship(back_populates="category")


class TenderEvidence(Base, TimestampMixin, ReprMixin):
    __tablename__: str = "tender_evidences"
    __table_args__: tuple[Any, ...] = (
        CheckConstraint("amount >= 0", name="chk_amount_positive"),
        CheckConstraint("deal_cost >= 0", name="chk_deal_cost_positive"),
    )

    id: Mapped[intpk]

    category_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("tender_categories.category_id"), index=True)
    category: Mapped[TenderCategory | None] = relationship(back_populates="tender_evidences")

    record_key: Mapped[str_100] = mapped_column(unique=True, index=True)
    source_name: Mapped[str_100]
    source_type: Mapped[str_100]
    source_url: Mapped[url_str | None]
    lot_id: Mapped[str_100 | None]
    lot_display_no: Mapped[str_50 | None]
    product_name: Mapped[str_1024 | None]
    category_name: Mapped[str_255 | None]
    condition: Mapped[str | None] = mapped_column(Text)

    amount: Mapped[money | None]
    deal_cost: Mapped[money | None]
    unit_price: Mapped[money | None]
    start_cost: Mapped[money | None]

    currency: Mapped[str_15 | None]
    region: Mapped[str_255 | None]
    provider_name: Mapped[str_512 | None]

    deal_date: Mapped[date | None] = mapped_column(Date)
    begin_date: Mapped[date | None] = mapped_column(Date)
    end_date: Mapped[date | None] = mapped_column(Date)

    deal_status_name: Mapped[str_100 | None]
    payment_status: Mapped[str_100 | None]
    customer_name: Mapped[str_512 | None]
    customer_inn: Mapped[str_30 | None]
    provider_inn: Mapped[str_30 | None]

    participants_count: Mapped[int | None] = mapped_column(BigInteger)
    contract_file_path: Mapped[str_1024 | None]
    additional_protocol_file_path: Mapped[str_1024 | None]
    product_code: Mapped[str_100 | None]
    procedure_type: Mapped[str_100 | None]
    contract_number: Mapped[str_100 | None]
    address: Mapped[str_1024 | None]
    district: Mapped[str_255 | None]
    country: Mapped[str_100 | None]
    measure: Mapped[str_50 | None]
    manufacturer_country: Mapped[str_100 | None]
    status_code: Mapped[str_50 | None]

    raw_payload_json: Mapped[json_dict]
    raw_text: Mapped[str] = mapped_column(Text)
    search_text: Mapped[str] = mapped_column(Text)

    delivery_term: Mapped[int | None] = mapped_column(BigInteger)
    guarantee_term: Mapped[int | None] = mapped_column(BigInteger)
    advance_payment_perc: Mapped[float | None]
    payment_type_name: Mapped[str_255 | None]
    term_payment_days: Mapped[int | None] = mapped_column(BigInteger)
    month_name: Mapped[str_30 | None]
    lot_information: Mapped[str | None] = mapped_column(Text)
    product_type_name: Mapped[str_255 | None]
    delivery_address: Mapped[str_1024 | None]


class TenderProduct(Base, TimestampMixin, ReprMixin):
    __tablename__: str = "tender_products"

    category_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("tender_categories.category_id"), primary_key=True)
    product_code: Mapped[str_100] = mapped_column(primary_key=True)

    source_name: Mapped[str_100]
    category: Mapped[TenderCategory] = relationship(back_populates="tender_products")

    product_name: Mapped[str_1024 | None]
    category_name: Mapped[str_255 | None]
    type_id: Mapped[int | None] = mapped_column(BigInteger)
    total_count: Mapped[int | None] = mapped_column(BigInteger)
    rn: Mapped[int | None] = mapped_column(BigInteger)
    query_keyword: Mapped[str_255 | None]
    raw_json: Mapped[json_dict]


class TenderSyncState(Base, ReprMixin):
    __tablename__: str = "tender_sync_state"

    state_key: Mapped[str_100] = mapped_column(primary_key=True)
    state_json: Mapped[json_dict]

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class TenderStatusesView(Base, ReprMixin):
    __tablename__: str = "tender_statuses"
    __table_args__: dict[str, Any] = {"info": {"is_view": True}}

    source_name: Mapped[str_100] = mapped_column(primary_key=True)
    status_type: Mapped[str_100] = mapped_column(primary_key=True)
    status_name: Mapped[str_100] = mapped_column(primary_key=True)

    evidence_count: Mapped[int] = mapped_column(BigInteger)
    latest_updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
