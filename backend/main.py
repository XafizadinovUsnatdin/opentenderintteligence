from fastapi import FastAPI, Depends, Query, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Optional, List, Any, Dict, Literal
from sqlalchemy import select, desc, func, text, or_
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from contextlib import asynccontextmanager
from asyncio import Lock
import httpx
import re
import os
from datetime import date
from pathlib import Path
from time import monotonic

from database import db, get_db_session, async_session_maker
import crud
from risk_analysis import risk_page, risk_refresh_failed, risk_snapshot
from organization_comparison import METHODS, read_organization_comparison
import schemas
from auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
    get_current_active_admin,
)
from models.user import User, UserActivityLog
from models.user import RiskDecision
from risk_models import vector
from models.tender import TenderSyncState, TenderEvidence


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await db.connect()
    
    # Auto-create tables for all registered models (including User and UserActivityLog)
    from database import engine
    from models.tender import Base
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        
    # Seed default admin user if no users exist
    async with async_session_maker() as session:
        result = await session.execute(select(User))
        if not result.first():
            hashed = get_password_hash(os.getenv("DASHBOARD_ADMIN_PASSWORD", "admin123"))
            default_admin = User(
                username="admin",
                hashed_password=hashed,
                role="admin",
                is_active=True
            )
            session.add(default_admin)
            await session.commit()
            print("Dashboard admin account created")

    await risk_snapshot()
    yield
    # Shutdown
    await db.disconnect()

app = FastAPI(
    title="TenderAI Backend API",
    description="API for accessing collected tender data",
    version="1.0.0",
    lifespan=lifespan
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "DASHBOARD_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Activity Logger helper
async def log_user_activity(
    session: AsyncSession,
    username: str,
    action: str,
    user_id: Optional[int] = None,
    request: Optional[Request] = None
):
    ip_address = None
    user_agent = None
    if request:
        ip_address = request.client.host if request.client else None
        user_agent = request.headers.get("user-agent", "")[:512] or None
        
    log = UserActivityLog(
        user_id=user_id,
        username=username,
        action=action,
        ip_address=ip_address,
        user_agent=user_agent
    )
    session.add(log)
    await session.commit()

# --- Authentication Endpoints ---
def user_token(user: User) -> schemas.TokenResponse:
    return schemas.TokenResponse(
        access_token=create_access_token(data={"sub": user.username}),
        token_type="bearer",
        username=user.username,
        role=user.role,
    )


@app.post("/api/v1/auth/register", response_model=schemas.TokenResponse, status_code=201)
async def register(
    credentials: schemas.UserRegistration,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
):
    username = credentials.username.strip().lower()
    password = credentials.password.get_secret_value()
    if not re.fullmatch(r"[a-z0-9_.-]{3,32}", username):
        raise HTTPException(status_code=422, detail="invalid_username")
    if len(password) < 15 or len(password.encode("utf-8")) > 72:
        raise HTTPException(status_code=422, detail="invalid_password")

    existing = await session.scalar(select(User.id).where(func.lower(User.username) == username).limit(1))
    if existing is not None:
        raise HTTPException(status_code=409, detail="username_taken")

    hashed = await run_in_threadpool(get_password_hash, password)
    statement = (
        insert(User)
        .values(username=username, hashed_password=hashed, role="user", is_active=True)
        .on_conflict_do_nothing(index_elements=[User.username])
        .returning(User)
    )
    new_user = (await session.execute(statement)).scalar_one_or_none()
    if new_user is None:
        raise HTTPException(status_code=409, detail="username_taken")

    await log_user_activity(session, username, "self_registered", user_id=new_user.id, request=request)
    return user_token(new_user)


@app.post("/api/v1/auth/login", response_model=schemas.TokenResponse)
async def login(
    credentials: schemas.UserLogin,
    request: Request,
    session: AsyncSession = Depends(get_db_session)
):
    username = credentials.username.strip()
    user = await session.scalar(select(User).where(User.username == username))
    if user is None and username != username.lower():
        user = await session.scalar(select(User).where(User.username == username.lower()))
    
    if not user or not verify_password(credentials.password, user.hashed_password):
        await log_user_activity(session, credentials.username, "failed_login", request=request)
        raise HTTPException(status_code=400, detail="Foydalanuvchi nomi yoki parol xato!")
        
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Foydalanuvchi hisobi faol emas")
        
    await log_user_activity(session, user.username, "login", user_id=user.id, request=request)
    
    return user_token(user)

@app.get("/api/v1/auth/me", response_model=schemas.UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@app.post("/api/v1/auth/change-password")
async def change_password(
    data: schemas.PasswordChange,
    request: Request,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session)
):
    if not verify_password(data.old_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Eski parol noto'g'ri!")
        
    current_user.hashed_password = get_password_hash(data.new_password)
    session.add(current_user)
    await session.commit()
    
    await log_user_activity(
        session,
        current_user.username,
        "password_change",
        user_id=current_user.id,
        request=request
    )
    return {"message": "Parol muvaffaqiyatli o'zgartirildi"}

# --- Admin Endpoints ---
@app.get("/api/v1/admin/users", response_model=List[schemas.UserResponse])
async def get_users(
    current_user: User = Depends(get_current_active_admin),
    session: AsyncSession = Depends(get_db_session)
):
    result = await session.execute(select(User).order_by(User.id.desc()))
    return result.scalars().all()

@app.post("/api/v1/admin/users", response_model=schemas.UserResponse)
async def create_user(
    data: schemas.UserCreate,
    request: Request,
    current_user: User = Depends(get_current_active_admin),
    session: AsyncSession = Depends(get_db_session)
):
    existing = await session.execute(select(User).where(User.username == data.username))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Ushbu foydalanuvchi nomi band!")
        
    hashed = get_password_hash(data.password)
    new_user = User(
        username=data.username,
        hashed_password=hashed,
        role=data.role,
        is_active=True
    )
    session.add(new_user)
    await session.commit()
    await session.refresh(new_user)
    
    await log_user_activity(
        session,
        current_user.username,
        f"user_created: {data.username} (role: {data.role})",
        user_id=current_user.id,
        request=request
    )
    return new_user

@app.get("/api/v1/admin/logs", response_model=List[schemas.UserActivityLogResponse])
async def get_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=1000),
    current_user: User = Depends(get_current_active_admin),
    session: AsyncSession = Depends(get_db_session)
):
    offset = (page - 1) * page_size
    result = await session.execute(
        select(UserActivityLog)
        .order_by(desc(UserActivityLog.timestamp))
        .offset(offset)
        .limit(page_size)
    )
    return result.scalars().all()


@app.get("/api/v1/admin/collector-status")
async def get_collector_status(
    current_user: User = Depends(get_current_active_admin),
    session: AsyncSession = Depends(get_db_session)
):
    """Return current collector scan state and rate-limited domains from DB."""
    from datetime import datetime, timezone

    result = await session.execute(
        select(TenderSyncState).order_by(TenderSyncState.updated_at.desc())
    )
    all_states = result.scalars().all()

    now = datetime.now(timezone.utc)
    rate_limited: list[Dict[str, Any]] = []
    scan_progress: list[Dict[str, Any]] = []

    # Friendly source label mapping
    SOURCE_LABELS: Dict[str, str] = {
        "xarid-api-shop.uzex.uz":    "Xarid.uzex.uz (Do'kon/Shop)",
        "xarid-api-auction.uzex.uz": "Xarid.uzex.uz (Auction/Milliy)",
        "etender.uzex.uz":           "eTender.uzex.uz",
        "new.cooperation.uz":        "Cooperation.uz (yangi)",
        "stat-new.cooperation.uz":   "Stat-Cooperation.uz",
        "ebirja.uz":                 "eBirja.uz",
        "xarid.ebirja.uz":           "eBirja (xarid)",
        "xt-xarid.uz":               "XT-Xarid.uz",
    }
    
    result = await session.execute(
        select(TenderSyncState).where(TenderSyncState.state_key.like("collector:rate_limit:%"))
    )
    all_states = result.scalars().all()

    for state in all_states:
        key: str = state.state_key
        raw_val = state.state_json or {}
        val: dict = {}
        if isinstance(raw_val, str):
            try:
                import json
                val = json.loads(raw_val)
            except Exception:
                val = {}
        elif isinstance(raw_val, dict):
            val = raw_val
        else:
            val = {}
            
        updated_at = state.updated_at

        domain = key.replace("collector:rate_limit:", "")
        blocked_until_str = val.get("blocked_until")

        if blocked_until_str:
            try:
                blocked_until = datetime.fromisoformat(blocked_until_str)
                remaining = max(0, (blocked_until - now).total_seconds())
                rate_limited.append({
                    "domain": domain,
                    "label": SOURCE_LABELS.get(domain, domain),
                    "blocked_until": blocked_until_str,
                    "remaining_seconds": int(remaining),
                    "is_active": remaining > 0,
                    "url": val.get("url", ""),
                    "updated_at": updated_at.isoformat() if hasattr(updated_at, 'isoformat') else str(updated_at) if updated_at else None,
                })
            except Exception:
                pass

    return {
        "rate_limited": sorted(rate_limited, key=lambda x: -x["remaining_seconds"]),
        "scan_progress": [],
        "total_states": len(all_states),
        "server_time": now.isoformat(),
    }

@app.get("/api/v1/admin/collector-logs")
async def get_collector_logs(
    lines: int = 100,
    current_user: User = Depends(get_current_active_admin)
):
    """Return the last N lines from the collector log file."""
    log_file = "/app/logs/collector.log"
    if not os.path.exists(log_file):
        return {"logs": ["Log file not found or collector hasn't started writing yet."]}
    
    try:
        # Read the last N lines using a simple tail logic
        with open(log_file, "r", encoding="utf-8") as f:
            all_lines = f.readlines()
            return {"logs": all_lines[-lines:]}
    except Exception as e:
        return {"logs": [f"Error reading logs: {str(e)}"]}
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
MODEL = os.getenv("OPENROUTER_MODEL", "google/gemini-2.0-flash-lite-preview-02-05:free")

async def search_tenders_for_chat(session: AsyncSession, question: str) -> list:
    cleaned = re.sub(r'[^\w\s]', ' ', question.lower())
    words = [w for w in cleaned.split() if len(w) > 3]
    
    if not words:
        return []
    
    conditions = []
    for word in words[:3]:
        pattern = f"%{word}%"
        conditions.append(or_(
            TenderEvidence.product_name.ilike(pattern),
            TenderEvidence.customer_name.ilike(pattern),
            TenderEvidence.provider_name.ilike(pattern)
        ))
        
    query = select(TenderEvidence).where(or_(*conditions)).order_by(TenderEvidence.deal_date.desc()).limit(8)
    res = await session.execute(query)
    tenders = res.scalars().all()
    
    return [
        {
            "id": t.id,
            "product_name": t.product_name,
            "customer_name": t.customer_name,
            "provider_name": t.provider_name,
            "deal_cost": float(t.deal_cost) if t.deal_cost else 0,
            "currency": t.currency,
            "deal_date": str(t.deal_date) if t.deal_date else "",
            "deal_status_name": t.deal_status_name,
            "payment_status": t.payment_status,
            "source_name": t.source_name
        }
        for t in tenders
    ]

async def answer_question_async(question: str, memory_turns: list, session: AsyncSession) -> dict:
    tenders = await search_tenders_for_chat(session, question)
    
    context_str = ""
    if tenders:
        context_str = "Tegishli shartnomalar (bazadan olingan ma'lumotlar):\n"
        for i, t in enumerate(tenders, 1):
            context_str += f"{i}. Lot/Tovar: {t['product_name']}\n   Buyurtmachi: {t['customer_name']}\n   Yetkazib beruvchi: {t['provider_name']}\n   Qiymati: {t['deal_cost']} {t['currency']}\n   Sana: {t['deal_date']}\n   Holat: {t['deal_status_name']} / {t['payment_status']}\n   Manba: {t['source_name']}\n\n"
    else:
        context_str = "Bazadan so'rovga mos shartnomalar topilmadi.\n"
        
    system_prompt = (
        "Siz Davlat xaridlari tahlili bo'yicha sun'iy intellekt yordamchisiz (TenderAI).\n"
        "Foydalanuvchi savollariga javob berishda taqdim etilgan kontekstdan foydalaning.\n"
        "Faqat taqdim etilgan ma'lumotlarga tayaning. Agar ma'lumot yetarli bo'lmasa, uni muloyimlik bilan tushuntiring.\n"
        "O'zbek tilida professional va aniq javob bering."
    )
    
    messages = [{"role": "system", "content": system_prompt}]
    
    for turn in memory_turns:
        messages.append({
            "role": "assistant" if turn.get("isAi") or turn.get("role") == "assistant" else "user",
            "content": turn.get("text") or turn.get("content")
        })
        
    user_content = f"Savol: {question}\n\n{context_str}"
    messages.append({"role": "user", "content": user_content})
    
    answer = ""
    if OPENROUTER_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                res = await client.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": MODEL,
                        "messages": messages,
                        "temperature": 0.2
                    }
                )
                if res.status_code == 200:
                    data = res.json()
                    answer = data["choices"][0]["message"]["content"]
                else:
                    answer = f"OpenRouter API xatosi (status code: {res.status_code})"
        except Exception as e:
            answer = f"LLM bilan ulanishda xatolik yuz berdi: {str(e)}"
    else:
        answer = "Tizim sozlamalarida OpenRouter API kaliti (OPENROUTER_API_KEY) ko'rsatilmagan. Shuning uchun savolingizga faqat bazadan olingan ma'lumotlar bilan javob bera olaman:\n\n" + (context_str if tenders else "Hozircha mos ma'lumot topilmadi.")
        
    return {
        "answer": answer,
        "tenders": tenders
    }


# --- Agent Chat Endpoint ---
@app.post("/api/agent/chat", response_model=schemas.ChatResponse)
async def agent_chat(
    req: schemas.ChatRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session)
):
    res = await answer_question_async(req.question, req.memory, session)
    return schemas.ChatResponse(answer=res["answer"])

# --- Tender Data Endpoints (Authenticated) ---
PRICE_QUERY = text(Path(__file__).with_name("price_intelligence.sql").read_text(encoding="utf-8"))
BUYER_QUERY = text(Path(__file__).with_name("buyer_statistics.sql").read_text(encoding="utf-8"))
_archive_cache = {}
_archive_locks = {PRICE_QUERY: Lock(), BUYER_QUERY: Lock()}


async def cached_archive_query(session: AsyncSession, query):
    cached = _archive_cache.get(query)
    if cached is not None and monotonic() < cached[0]:
        return cached[1]
    async with _archive_locks[query]:
        cached = _archive_cache.get(query)
        if cached is not None and monotonic() < cached[0]:
            return cached[1]
        result = (await session.execute(query)).scalar_one()
        _archive_cache[query] = (monotonic() + 300, result)
        return result


@app.get("/api/v1/price-intelligence")
async def get_price_intelligence(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    return await cached_archive_query(session, PRICE_QUERY)


@app.get("/api/v1/buyer-statistics")
async def get_buyer_statistics(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    return await cached_archive_query(session, BUYER_QUERY)


@app.get("/api/v1/risk-analysis")
async def get_risk_analysis(
    current_user: User = Depends(get_current_user),
):
    snapshot = await risk_snapshot(wait=True)
    if snapshot is None:
        raise HTTPException(503, "Risk analysis is temporarily unavailable.")
    return {k: v for k,v in snapshot.items() if k != "_state"}


@app.post("/api/v1/risk-analysis/page")
async def get_risk_analysis_page(
    filters: schemas.RiskPageRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    snapshot = await risk_snapshot()
    if snapshot is None:
        if risk_refresh_failed():
            raise HTTPException(503, "Risk analysis is temporarily unavailable.")
        return JSONResponse({"status": "preparing"}, status_code=202)
    admin = current_user.role == "admin"
    if filters.queue == "expert" and not admin:
        raise HTTPException(403, "Administrator required")
    result = await run_in_threadpool(risk_page, snapshot, filters.page, filters.query, filters.rule,
                                     filters.saved_ids, filters.queue, admin)
    if admin and snapshot.get("_state"):
        items = {item["id"]:item for item in result["lots"]}
        if items:
            rows = await session.scalars(select(RiskDecision).where(RiskDecision.record_id.in_(items))
                        .distinct(RiskDecision.record_id).order_by(RiskDecision.record_id,RiskDecision.id.desc()))
            for row in rows:
                items[row.record_id]["decision"] = {"outcome":row.outcome,"note":row.note}
    return result


@app.post("/api/v1/risk-analysis/decision")
async def save_decision(body: schemas.RiskDecisionInput, admin: User = Depends(get_current_active_admin),
                        session: AsyncSession = Depends(get_db_session)):
    snapshot = await risk_snapshot()
    state = (snapshot or {}).get("_state")
    if not state or body.record_id not in state["all"]:
        raise HTTPException(409, "Reload the assessment before reviewing")
    if body.outcome != "open" and len(body.note.strip()) < 10:
        raise HTTPException(422, "Document the basis for your decision")
    row = state["index"].get(body.record_id)
    session.add(RiskDecision(record_id=body.record_id, reviewer=admin.id,
                note=body.note.strip(), outcome=body.outcome, features=vector(row) if row else {}))
    await session.commit()
    state["reviewed"].add(body.record_id)
    return {"saved": True}


@app.get("/api/v1/organizations", response_model=list[schemas.OrganizationOption])
async def get_organizations(
    q: str = Query("", max_length=150),
    limit: int = Query(15, ge=1, le=30),
    buyers_only: bool = False,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    return await crud.find_organizations(session, q.strip(), limit, buyers_only)


@app.get("/api/v1/organizations/compare")
async def compare_organizations(
    stir: list[str] = Query(..., min_length=2, max_length=10),
    method: str = Query("", max_length=40),
    start: date | None = None,
    finish: date | None = None,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    if any(not re.fullmatch("[0-9]{9}", value) for value in stir) or len(set(stir)) != len(stir):
        raise HTTPException(422, "Provide distinct nine-digit tax IDs.")
    if method not in METHODS or (start and finish and start > finish):
        raise HTTPException(422, "Invalid comparison filters.")
    return await read_organization_comparison(session, stir, method, start, finish)


@app.get("/api/v1/stats", response_model=schemas.TenderStats)
async def get_stats(
    customer_inn: Optional[str] = Query(None, description="Filter by customer INN"),
    provider_inn: Optional[str] = Query(None, description="Filter by provider INN"),
    participant_inn: Optional[str] = Query(None, description="Filter by either customer or provider INN"),
    top_limit: int = Query(10, description="Limit for top N lists"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    deal_status_name: Optional[str] = Query(None),
    payment_status: Optional[str] = Query(None),
    deal_status_values: list[str] | None = Query(None),
    payment_status_values: list[str] | None = Query(None),
    mode: Literal["full", "overview", "analysis", "providers"] = "full",
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session)
):
    return await crud.get_tender_stats(
        session=session,
        customer_inn=customer_inn,
        provider_inn=provider_inn,
        participant_inn=participant_inn,
        top_limit=top_limit,
        start_date=start_date,
        end_date=end_date,
        deal_status_name=deal_status_name,
        payment_status=payment_status,
        deal_status_values=deal_status_values,
        payment_status_values=payment_status_values,
        mode=mode,
    )


@app.get("/api/v1/payment-statuses", response_model=list[str])
async def get_payment_statuses(
    customer_inn: str | None = None,
    provider_inn: str | None = None,
    participant_inn: str | None = None,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    return await crud.list_payment_statuses(session, customer_inn, provider_inn, participant_inn)


@app.get("/api/v1/tenders", response_model=schemas.PaginatedTenders)
async def get_tenders(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=10000),
    source_name: Optional[str] = Query(None),
    procedure_type: Optional[str] = Query(None),
    q: Optional[str] = Query(None, description="Search by lot number, product name, or customer name"),
    customer_inn: Optional[str] = Query(None),
    provider_inn: Optional[str] = Query(None),
    participant_inn: Optional[str] = Query(None, description="Filter by either customer or provider INN"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    deal_status_name: Optional[str] = Query(None),
    payment_status: Optional[str] = Query(None),
    deal_status_values: list[str] | None = Query(None),
    payment_status_values: list[str] | None = Query(None),
    filter_end_date: Optional[str] = Query(None),
    years: Optional[str] = Query(None, description="Comma-separated years"),
    count_mode: Literal["full", "skip", "only"] = Query("full"),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session)
):
    return await crud.get_tenders(
        session=session,
        page=page,
        page_size=page_size,
        source_name=source_name,
        procedure_type=procedure_type,
        search_query=q,
        customer_inn=customer_inn,
        provider_inn=provider_inn,
        participant_inn=participant_inn,
        start_date=start_date,
        end_date=end_date,
        deal_status_name=deal_status_name,
        payment_status=payment_status,
        deal_status_values=deal_status_values,
        payment_status_values=payment_status_values,
        filter_end_date=filter_end_date,
        years=years,
        count_mode=count_mode,
    )

@app.get("/api/v1/tenders/{tender_id}", response_model=schemas.TenderEvidenceResponse)
async def get_tender(
    tender_id: int, 
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session)
):
    tender = await crud.get_tender_by_id(session, tender_id)
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found")
    return tender
