import time
import asyncio
from typing import Any, Dict, List, Literal, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, case, and_, or_, desc, cast, BigInteger, String, text, literal_column
from sqlalchemy.orm import aliased
from datetime import datetime

from models.tender import TenderEvidence

_stats_cache = {}
CACHE_TTL_SECONDS = 300

REGISTRY_SEARCH_FIELDS = (
    TenderEvidence.lot_display_no, TenderEvidence.product_name, TenderEvidence.customer_name,
    TenderEvidence.customer_inn, TenderEvidence.condition, TenderEvidence.category_name,
    TenderEvidence.product_code, TenderEvidence.contract_number,
)
# Use the same immutable expression as the GIN index in migration 002.
REGISTRY_SEARCH_TEXT = literal_column(" || ' ' || ".join(
    f"coalesce(tender_evidences.{column.key}, '')" for column in REGISTRY_SEARCH_FIELDS
), type_=String())


def append_status_filter(filters, column, legacy_value, values):
    if values is not None:
        filters.append(column.in_([value for value in values if value]))
    elif legacy_value and legacy_value != "all":
        filters.append(column.in_([value.strip() for value in legacy_value.split(",")]))


def organization_filters(customer_inn, provider_inn, participant_inn):
    filters = []
    if customer_inn:
        filters.append(TenderEvidence.customer_inn == customer_inn)
    if provider_inn:
        filters.append(TenderEvidence.provider_inn == provider_inn)
    if participant_inn:
        filters.append(or_(TenderEvidence.customer_inn == participant_inn, TenderEvidence.provider_inn == participant_inn))
    return filters


async def list_payment_statuses(session: AsyncSession, customer_inn, provider_inn, participant_inn):
    scope = organization_filters(customer_inn, provider_inn, participant_inn)
    column = TenderEvidence.payment_status
    query = select(column).where(column.is_not(None), *scope).group_by(column).order_by(func.count().desc(), column)
    return (await session.scalars(query)).all()


async def find_organizations(session: AsyncSession, query: str, limit: int, buyers_only: bool = False):
    result = await session.execute(text("""
        WITH participants AS (
            SELECT btrim(customer_inn) AS stir, nullif(btrim(customer_name), '') AS name
            FROM tender_evidences
            UNION ALL
            SELECT btrim(provider_inn), nullif(btrim(provider_name), '')
            FROM tender_evidences
            WHERE NOT :buyers_only
        ), names AS (
            SELECT stir, name, count(*) AS occurrences
            FROM participants
            WHERE stir ~ '^[0-9]{9}$'
            GROUP BY stir, name
        )
        SELECT stir, (array_agg(name ORDER BY occurrences DESC, name)
                      FILTER (WHERE name IS NOT NULL))[1] AS name
        FROM names
        GROUP BY stir
        HAVING :query = '' OR strpos(stir, :query) > 0
            OR bool_or(strpos(lower(coalesce(name, '')), lower(:query)) > 0)
        ORDER BY (stir = :query) DESC, sum(occurrences) DESC, stir
        LIMIT :limit
    """), {"query": query, "limit": limit, "buyers_only": buyers_only})
    return result.mappings().all()


async def get_tender_stats(
    session: AsyncSession,
    customer_inn: Optional[str] = None,
    provider_inn: Optional[str] = None,
    participant_inn: Optional[str] = None,
    top_limit: int = 10,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    deal_status_name: Optional[str] = None,
    payment_status: Optional[str] = None,
    deal_status_values: list[str] | None = None,
    payment_status_values: list[str] | None = None,
    mode: Literal["full", "overview", "analysis", "providers"] = "full",
) -> Dict[str, Any]:
    
    cache_key = (
        customer_inn, provider_inn, participant_inn, top_limit, start_date, end_date,
        deal_status_name, payment_status,
        tuple(deal_status_values) if deal_status_values is not None else None,
        tuple(payment_status_values) if payment_status_values is not None else None,
        mode,
    )
    now = time.time()
    if cache_key in _stats_cache:
        cached_val, cached_time = _stats_cache[cache_key]
        if now - cached_time < CACHE_TTL_SECONDS:
            return cached_val

    filters = organization_filters(customer_inn, provider_inn, participant_inn)
    deal_day = func.left(cast(TenderEvidence.deal_date, String), 10)
    if start_date and start_date.strip():
        filters.append(deal_day >= start_date.strip())
    if end_date and end_date.strip():
        filters.append(deal_day <= end_date.strip())
    append_status_filter(filters, TenderEvidence.deal_status_name, deal_status_name, deal_status_values)
    append_status_filter(filters, TenderEvidence.payment_status, payment_status, payment_status_values)

    base_condition = and_(*filters) if filters else and_(True)

    # Convert USD -> UZS
    usd_condition = func.upper(TenderEvidence.currency).in_(['USD', '$.', '$', 'DOLLAR', 'DOLLARI'])
    deal_cost_uzs = case((usd_condition, TenderEvidence.deal_cost * 12800), else_=TenderEvidence.deal_cost)
    start_cost_uzs = case((usd_condition, TenderEvidence.start_cost * 12800), else_=TenderEvidence.start_cost)

    top_providers = []
    if mode in ("full", "providers"):
        q_prov = select(
            TenderEvidence.provider_name, TenderEvidence.provider_inn, func.count().label("count"), func.sum(deal_cost_uzs),
        ).where(base_condition, TenderEvidence.provider_name.is_not(None)).group_by(
            TenderEvidence.provider_name, TenderEvidence.provider_inn,
        ).order_by(desc("count")).limit(top_limit)
        res_prov = await session.execute(q_prov)
        top_providers = [{"name": r[0], "inn": r[1], "count": r[2], "total_value": float(r[3] or 0), "max_lot_id": None}
                         for r in res_prov.all()]
        if mode == "providers":
            result = {"top_providers": top_providers}
            _stats_cache[cache_key] = (result, now)
            return result

    # Count organizations by STIR within the same scope as the purchase records.
    customer_tax_id = func.btrim(TenderEvidence.customer_inn)
    provider_tax_id = func.btrim(TenderEvidence.provider_inn)
    q_kpis = select(
        func.count(),
        func.sum(deal_cost_uzs),
        func.sum(start_cost_uzs),
        func.count(func.distinct(customer_tax_id)).filter(customer_tax_id.op("~")(r"^[0-9]{9}$")),
        func.count(func.distinct(provider_tax_id)).filter(provider_tax_id.op("~")(r"^[0-9]{9}$")),
    ).select_from(TenderEvidence).where(base_condition)
    res_kpis = await session.execute(q_kpis)
    total_count, total_cost, total_start_cost, customer_count, provider_count = res_kpis.one()
    total_count = total_count or 0
    total_cost = total_cost or 0
    total_start_cost = total_start_cost or 0

    # 4. Sources dist
    q_sources = select(TenderEvidence.source_name, func.count().label("count")).where(base_condition).group_by(TenderEvidence.source_name).order_by(desc("count"))
    res_sources = await session.execute(q_sources)
    sources_dist = [{"source_name": r[0], "count": r[1]} for r in res_sources.all()]

    # 5. Categories dist
    q_cat = select(TenderEvidence.procedure_type, func.count().label("count")).where(base_condition).group_by(TenderEvidence.procedure_type).order_by(desc("count"))
    res_cat = await session.execute(q_cat)
    categories_dist = [{"procedure_type": r[0], "count": r[1]} for r in res_cat.all()]

    regions_dist = []
    top_customers = []
    top_products = []
    if mode == "full":
        q_reg = select(TenderEvidence.region, func.count().label("count")).where(base_condition).group_by(TenderEvidence.region).order_by(desc("count")).limit(10)
        res_reg = await session.execute(q_reg)
        regions_dist = [{"region": r[0], "count": r[1]} for r in res_reg.all()]

        q_cust = select(TenderEvidence.customer_name, TenderEvidence.customer_inn, func.count().label("count"), func.sum(deal_cost_uzs)).where(
            base_condition, TenderEvidence.customer_name.is_not(None),
        ).group_by(TenderEvidence.customer_name, TenderEvidence.customer_inn).order_by(desc("count")).limit(top_limit)
        res_cust = await session.execute(q_cust)
        top_customers = [{"name": r[0], "inn": r[1], "count": r[2], "total_value": float(r[3] or 0)} for r in res_cust.all()]

        q_prod = select(TenderEvidence.product_name, func.count().label("count"), func.sum(deal_cost_uzs)).where(
            base_condition, TenderEvidence.product_name.is_not(None),
        ).group_by(TenderEvidence.product_name).order_by(desc("count")).limit(top_limit)
        res_prod = await session.execute(q_prod)
        top_products = [{"name": r[0], "count": r[1], "total_value": float(r[2] or 0)} for r in res_prod.all()]

    # 10. Years dist
    year_expr = func.left(cast(TenderEvidence.deal_date, String), 4)
    q_year = select(
        year_expr.label("name"),
        func.count().label("count"),
        func.sum(deal_cost_uzs).label("total_value")
    ).where(and_(base_condition, TenderEvidence.deal_date.is_not(None))).group_by(year_expr).order_by(desc("name"))
    res_year = await session.execute(q_year)
    years_dist = [{"name": r[0], "count": r[1], "total_value": float(r[2] or 0)} for r in res_year.all()]

    # 11. Deal Status dist
    q_ds = select(
        TenderEvidence.deal_status_name.label("name"),
        func.count().label("count"),
        func.sum(deal_cost_uzs).label("total_value")
    ).where(and_(base_condition, TenderEvidence.deal_status_name.is_not(None))).group_by(TenderEvidence.deal_status_name).order_by(desc("count"))
    res_ds = await session.execute(q_ds)
    deal_status_dist = [{"name": r[0], "count": r[1], "total_value": float(r[2] or 0)} for r in res_ds.all()]

    if mode == "overview":
        result = {
            "total_count": total_count, "customer_count": customer_count, "provider_count": provider_count,
            "total_cost": float(total_cost), "total_start_cost": float(total_start_cost),
            "sources_distribution": sources_dist, "categories_distribution": categories_dist,
            "years_distribution": years_dist, "deal_status_distribution": deal_status_dist,
        }
        _stats_cache[cache_key] = (result, now)
        return result

    # 12. Payment Status dist
    q_ps = select(
        TenderEvidence.payment_status.label("name"),
        func.count().label("count"),
        func.sum(deal_cost_uzs).label("total_value")
    ).where(and_(base_condition, TenderEvidence.payment_status.is_not(None))).group_by(TenderEvidence.payment_status).order_by(desc("count"))
    res_ps = await session.execute(q_ps)
    payment_status_dist = [{"name": r[0], "count": r[1], "total_value": float(r[2] or 0)} for r in res_ps.all()]
    if mode == "analysis" and len(payment_status_dist) > 12:
        rest = payment_status_dist[12:]
        payment_status_dist = payment_status_dist[:12] + [
            {"bucket": "other", "count": sum(item["count"] for item in rest)}
        ]

    # Compare disclosed prices within the same currency.
    uzs_currency = func.upper(func.btrim(TenderEvidence.currency)).in_(["UZS", "СУМ", "СЎМ", "SUM"])
    q_exp = select(
        TenderEvidence.id,
        TenderEvidence.lot_id,
        TenderEvidence.lot_display_no,
        TenderEvidence.deal_cost,
        TenderEvidence.customer_name,
        TenderEvidence.provider_name,
        TenderEvidence.product_name,
        TenderEvidence.deal_date
    ).where(base_condition, uzs_currency, TenderEvidence.deal_cost > 0).order_by(TenderEvidence.deal_cost.desc()).limit(top_limit)
    res_exp = await session.execute(q_exp)
    top_expensive_lots = [dict(r._mapping) for r in res_exp.all()]
    for lot in top_expensive_lots:
        if isinstance(lot["deal_date"], datetime) or hasattr(lot["deal_date"], "isoformat"):
            lot["deal_date"] = str(lot["deal_date"])

    # 14. Sources years distribution
    year_expr_src = func.left(cast(TenderEvidence.deal_date, String), 4)
    q_src_year = select(
        TenderEvidence.source_name,
        year_expr_src.label("year"),
        func.count().label("count")
    ).where(and_(base_condition, TenderEvidence.deal_date.is_not(None))).group_by(TenderEvidence.source_name, year_expr_src).order_by(TenderEvidence.source_name, desc("year"))
    res_src_year = await session.execute(q_src_year)
    sources_years_dist = [{"source_name": r[0], "year": r[1], "count": r[2]} for r in res_src_year.all()]

    # 15. Rate limited sources
    from models.tender import TenderSyncState
    q_rl = select(TenderSyncState.state_key, TenderSyncState.state_json).where(TenderSyncState.state_key.like("collector:rate_limit:%"))
    rate_limit_rows = (await session.execute(q_rl)).all() if mode == "full" else []
    rate_limited_sources = []
    from datetime import timezone
    import json
    for r in rate_limit_rows:
        state_json = r[1]
        if isinstance(state_json, str):
            try:
                state_json = json.loads(state_json)
            except Exception:
                continue
        if isinstance(state_json, dict):
            blocked_until_str = state_json.get("blocked_until")
            if blocked_until_str:
                try:
                    blocked_until = datetime.fromisoformat(blocked_until_str)
                    if blocked_until > datetime.now(timezone.utc):
                        rate_limited_sources.append(state_json)
                except Exception:
                    rate_limited_sources.append(state_json)

    res_dict = {
        "total_count": total_count or 0,
        "customer_count": customer_count,
        "provider_count": provider_count,
        "total_cost": float(total_cost or 0),
        "total_start_cost": float(total_start_cost or 0),
        "sources_distribution": sources_dist,
        "categories_distribution": categories_dist,
        "regions_distribution": regions_dist,
        "top_providers": top_providers,
        "top_customers": top_customers,
        "top_products": top_products,
        "years_distribution": years_dist,
        "deal_status_distribution": deal_status_dist,
        "payment_status_distribution": payment_status_dist,
        "top_expensive_lots": top_expensive_lots,
        "sources_years_distribution": sources_years_dist,
        "rate_limited_sources": rate_limited_sources
    }
    
    _stats_cache[cache_key] = (res_dict, now)
    return res_dict

async def get_tenders(
    session: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    source_name: Optional[str] = None,
    procedure_type: Optional[str] = None,
    search_query: Optional[str] = None,
    customer_inn: Optional[str] = None,
    provider_inn: Optional[str] = None,
    participant_inn: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    deal_status_name: Optional[str] = None,
    payment_status: Optional[str] = None,
    filter_end_date: Optional[str] = None,
    years: Optional[str] = None,
    deal_status_values: list[str] | None = None,
    payment_status_values: list[str] | None = None,
    count_mode: Literal["full", "skip", "only"] = "full",
) -> Dict[str, Any]:
    offset = (page - 1) * page_size
    filters = []

    if source_name:
        if "," in source_name:
            source_names = [s.strip() for s in source_name.split(",") if s.strip()]
            filters.append(TenderEvidence.source_name.in_(source_names))
        else:
            filters.append(TenderEvidence.source_name == source_name)
    if procedure_type:
        if "," in procedure_type:
            proc_types = [t.strip() for t in procedure_type.split(",") if t.strip()]
            filters.append(TenderEvidence.procedure_type.in_(proc_types))
        elif procedure_type != 'all':
            filters.append(TenderEvidence.procedure_type == procedure_type)
    if customer_inn:
        filters.append(TenderEvidence.customer_inn == customer_inn)
    if provider_inn:
        filters.append(TenderEvidence.provider_inn == provider_inn)
    append_status_filter(filters, TenderEvidence.deal_status_name, deal_status_name, deal_status_values)
    append_status_filter(filters, TenderEvidence.payment_status, payment_status, payment_status_values)
    if years:
        if "," in years:
            year_list = [y.strip() for y in years.split(",") if y.strip()]
            filters.append(func.substring(TenderEvidence.deal_date, 1, 4).in_(year_list))
        else:
            filters.append(func.substring(TenderEvidence.deal_date, 1, 4) == years.strip())
    if filter_end_date:
        filters.append(func.left(cast(TenderEvidence.end_date, String), 10) == filter_end_date)
    if participant_inn:
        filters.append(or_(
            TenderEvidence.customer_inn == participant_inn,
            TenderEvidence.provider_inn == participant_inn
        ))
    deal_day = func.left(cast(TenderEvidence.deal_date, String), literal_column("10"))
    if start_date and start_date.strip():
        filters.append(deal_day >= start_date.strip())
    if end_date and end_date.strip():
        filters.append(deal_day <= end_date.strip())
    if search_query:
        from utils.translit import transliterate_uzbek
        tokens = [t.strip() for t in search_query.split() if t.strip()]
        token_filters = []
        for t in tokens:
            variants = dict.fromkeys(transliterate_uzbek(t))
            variant_filters = []
            for v in variants:
                sq = f"%{v}%"
                exact = or_(*(column.ilike(sq) for column in REGISTRY_SEARCH_FIELDS))
                # Recheck each field to preserve the old matching semantics.
                # An escaped final '%' can make an otherwise unanchored pattern anchored.
                if len(v) >= 3 and chr(92) not in v:
                    exact = and_(REGISTRY_SEARCH_TEXT.ilike(sq), exact)
                variant_filters.append(exact)
            token_filters.append(or_(*variant_filters))
        if token_filters:
            filters.append(and_(*token_filters))

    base_condition = and_(*filters) if filters else and_(True)

    q_count = select(func.count()).select_from(TenderEvidence).where(base_condition)
    if count_mode == "only":
        total = await session.scalar(q_count)
        return {"items": [], "total": total, "page": page, "page_size": page_size, "has_next": False}

    newest_first = (TenderEvidence.ingested_at.desc().nullslast(), TenderEvidence.id.desc())
    # Paginate IDs before selecting large payloads and derived view fields.
    page_ids = (
        select(TenderEvidence.id)
        .where(base_condition)
        .order_by(*newest_first)
        .offset(offset)
        .limit(page_size + 1 if count_mode == "skip" else page_size)
        .subquery()
    )
    q_data = select(TenderEvidence).join(page_ids, TenderEvidence.id == page_ids.c.id).order_by(*newest_first)
    res_data = await session.execute(q_data)
    
    items = []
    rows = res_data.scalars().all()
    for r in rows[:page_size]:
        d = {c.name: getattr(r, c.name) for c in r.__table__.columns}
        for k, v in d.items():
            if isinstance(v, datetime) or hasattr(v, 'isoformat'):
                d[k] = str(v)
        items.append(d)

    total = None
    has_next = len(rows) > page_size
    if count_mode == "full":
        if len(items) < page_size and (items or page == 1):
            total = offset + len(items)
        else:
            total = await session.scalar(q_count)
        has_next = offset + len(items) < total
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "has_next": has_next,
    }

async def get_tender_by_id(session: AsyncSession, tender_id: int) -> Optional[Dict[str, Any]]:
    res = await session.get(TenderEvidence, tender_id)
    if res:
        d = {c.name: getattr(res, c.name) for c in res.__table__.columns}
        for k, v in d.items():
            if isinstance(v, datetime) or hasattr(v, 'isoformat'):
                d[k] = str(v)
        return d
    return None
