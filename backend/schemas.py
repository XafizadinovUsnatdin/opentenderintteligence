from pydantic import BaseModel, ConfigDict, Field, SecretStr
from typing import List, Optional, Any, Literal
from datetime import datetime

class OrganizationOption(BaseModel):
    stir: str
    name: str | None


class TenderStats(BaseModel):
    total_count: int = 0
    customer_count: int = 0
    provider_count: int = 0
    total_cost: float = 0.0
    total_start_cost: Optional[float] = 0.0
    sources_distribution: list[dict[str, Any]] = []
    categories_distribution: list[dict[str, Any]] = []
    regions_distribution: list[dict[str, Any]] = []
    top_providers: list[dict[str, Any]] = []
    top_customers: list[dict[str, Any]] = []
    top_products: list[dict[str, Any]] = []
    years_distribution: list[dict[str, Any]] = []
    deal_status_distribution: list[dict[str, Any]] = []
    payment_status_distribution: list[dict[str, Any]] = []
    top_expensive_lots: list[dict[str, Any]] = []
    sources_years_distribution: list[dict[str, Any]] = []
    rate_limited_sources: list[dict[str, Any]] = []
class TenderEvidenceResponse(BaseModel):
    id: int
    source_name: Optional[str]
    source_url: Optional[str]
    lot_id: Optional[str]
    lot_display_no: Optional[str]
    category_name: Optional[str]
    product_name: Optional[str]
    product_code: Optional[str]
    amount: Optional[float]
    measure: Optional[str]
    manufacturer_country: Optional[str]
    condition: Optional[str]
    customer_name: Optional[str]
    customer_inn: Optional[str]
    provider_name: Optional[str]
    provider_inn: Optional[str]
    deal_date: Optional[str]
    deal_cost: Optional[float]
    currency: Optional[str]
    region: Optional[str]
    district: Optional[str]
    procedure_type: Optional[str]
    contract_number: Optional[str]
    contract_file_path: Optional[str]
    additional_protocol_file_path: Optional[str]
    begin_date: Optional[str]
    end_date: Optional[str]
    deal_status_name: Optional[str]
    payment_status: Optional[str]
    month_name: Optional[str] = None
    lot_information: Optional[str] = None
    start_cost: Optional[float] = None
    participants_count: Optional[int] = None
    unit_price: Optional[float] = None
    delivery_term: Optional[int] = None
    guarantee_term: Optional[int] = None
    advance_payment_perc: Optional[float] = None
    payment_type_name: Optional[str] = None
    term_payment_days: Optional[int] = None
    ingested_at: Optional[str] = None
    product_type_name: Optional[str] = None
    delivery_address: Optional[str] = None

class PaginatedTenders(BaseModel):
    items: List[TenderEvidenceResponse]
    total: int | None
    page: int
    page_size: int
    has_next: bool

# Auth & User Schemas
class UserLogin(BaseModel):
    username: str
    password: str

class UserRegistration(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str
    password: SecretStr

class RiskPageRequest(BaseModel):
    queue: Literal["signals", "high", "ai", "sample", "uncertain", "expert"] = "signals"
    page: int = Field(default=1, ge=1)
    query: str = Field(default="", max_length=160)
    rule: str = Field(default="", max_length=40)
    saved_ids: list[int] | None = Field(default=None, max_length=10000)


class RiskDecisionInput(BaseModel):
    record_id: int = Field(gt=0)
    outcome: Literal["open", "clear", "insufficient", "suspicious", "confirmed"]
    note: str = Field(max_length=4000)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    username: str
    role: str

class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class UserCreate(BaseModel):
    username: str
    password: str
    role: str  # "admin" or "user"

class PasswordChange(BaseModel):
    old_password: str
    new_password: str

class UserActivityLogResponse(BaseModel):
    id: int
    username: str
    action: str
    ip_address: Optional[str]
    user_agent: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    question: str
    memory: Optional[List[dict]] = []

class ChatResponse(BaseModel):
    answer: str


