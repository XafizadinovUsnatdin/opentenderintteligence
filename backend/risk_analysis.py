import asyncio
import logging
from pathlib import Path
from time import monotonic

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from database import async_session_maker
from risk_pipeline import extend, profile
from risk_features import WEIGHTS
from risk_evidence import POINTS

QUERY = text(Path(__file__).with_suffix(".sql").read_text(encoding="utf-8"))

# Review priorities, not probabilities. A data-quality mismatch earns no points.
RULE_WEIGHTS = {
    **WEIGHTS,
    **POINTS,
    "single_bid": 35,
    "supplier_concentration": 30,
    "similar_after_cancellation": 30,
    "purchase_cluster": 25,
    "purchase_jump": 15,
    "near_start_price": 10,
    "high_advance": 15,
    "same_tax_id": 0,
}

_logger = logging.getLogger(__name__)
_snapshot: dict | None = None
_updated_at = 0.0
_retry_after = 0.0
_refresh: asyncio.Task | None = None


async def read_risk_analysis(session: AsyncSession) -> dict:
    # PostgreSQL 16 underestimates the size of the grouped product sets.
    # Avoid a nested-loop self-join over the historical archive.
    await session.execute(text("SET LOCAL enable_nestloop = off"))
    analysis = (await session.execute(QUERY)).scalar_one()
    cohort = analysis.pop("cohort", [])
    try:
        await extend(session, analysis, cohort)
    except Exception:
        _logger.exception("Advanced screening unavailable, retaining SQL indicators")
    return await asyncio.to_thread(score_lots, analysis)


def score_lots(analysis):
    counts = dict.fromkeys(RULE_WEIGHTS, 0)
    for lot in analysis["lots"]:
        score = 0
        for reason in lot["reasons"]:
            code = reason["code"]
            counts[code] += 1
            score += RULE_WEIGHTS[code]
        # Related signals describe a shared event. Cap the weight of each family.
        ignored = set()
        for family in (
            {"near_start_price", "many_no_cut"},
            {"purchase_cluster", "split_month", "split_day", "burst"},
            {"price_gap", "model_price", "artificial_discount", "bulk", "price_spike", "market"},
            {"co_bid", "cover_bid", "timing", "close_bids"},
            {"related_bid", "related_party"},
            {"supplier_concentration", "value_share", "mutual", "dependent"},
            {"cancel_rate", "buyer_cancel", "pair_cancel"},
        ):
            codes = [r["code"] for r in lot["reasons"] if r["code"] in family]
            ignored.update(sorted(codes, key=RULE_WEIGHTS.get, reverse=True)[1:])
        for r in lot["reasons"]:
            weight = RULE_WEIGHTS[r["code"]]
            r["points"] = 0 if r["code"] in ignored else weight
            score -= weight - r["points"]
        lot["score"] = min(score, 100)
        lot["reasons"].sort(key=lambda r: RULE_WEIGHTS[r["code"]], reverse=True)
    analysis["rules"] = [
        {"code": code, "points": weight, "count": counts[code]} for code, weight in RULE_WEIGHTS.items()
    ]
    analysis["lots"].sort(key=lambda lot: (lot["score"], lot["date"] or "", lot["id"]), reverse=True)
    analysis["high"] = sum(d["score"] >= 30 for d in analysis["lots"])
    return analysis


async def _refresh_snapshot():
    global _snapshot, _updated_at, _retry_after
    try:
        async with async_session_maker() as session:
            result = await read_risk_analysis(session)
        _snapshot = result
        _updated_at = monotonic()
    except Exception:
        _retry_after = monotonic() + 15
        _logger.exception("Could not refresh procurement risk results")


async def risk_snapshot(wait: bool = False) -> dict | None:
    global _refresh
    now = monotonic()
    if now >= _retry_after and (_snapshot is None or now - _updated_at >= 300):
        if _refresh is None or _refresh.done():
            _refresh = asyncio.create_task(_refresh_snapshot())
    if wait and _snapshot is None and _refresh is not None:
        await asyncio.shield(_refresh)
    return _snapshot


def risk_refresh_failed() -> bool:
    return monotonic() < _retry_after


def risk_page(
    snapshot: dict,
    page: int,
    query: str,
    rule: str,
    saved_ids: list[int] | None,
    queue: str = "signals",
    admin: bool = False,
) -> dict:
    state = snapshot.get("_state")
    pool = snapshot["lots"]
    if state is None and queue in ("sample", "uncertain", "expert"):
        pool = []
    if state:
        if queue in ("sample", "uncertain"):
            pool = [state["all"][i] for i in state[queue] if i in state["all"]]
        elif queue == "expert" or saved_ids is not None:
            wanted = state["reviewed"] if queue == "expert" else saved_ids
            pool = [state["all"][i] for i in sorted(wanted, reverse=True) if i in state["all"]]
    term = query.strip().casefold()
    ids = set(saved_ids) if saved_ids is not None else None
    start = (page - 1) * 12
    visible = []
    matches = 0
    for lot in pool:
        if queue == "high" and lot["score"] < 30:
            continue
        if queue == "ai" and not any(
            r["code"] in ("ai_day", "model_price", "expert_model") for r in lot["reasons"]
        ):
            continue
        if ids is not None and lot["id"] not in ids:
            continue
        if rule and not any(reason["code"] == rule for reason in lot["reasons"]):
            continue
        if term and not any(
            term in (lot[field] or "").casefold()
            for field in ("lot", "product", "buyer", "supplier", "source", "buyer_stir", "supplier_stir")
        ):
            continue
        if start <= matches < start + 12:
            visible.append({**lot, "profile": profile(state, lot["id"]) if state else None})
        matches += 1

    related = {
        str(record_id): snapshot["related"][str(record_id)]
        for lot in visible
        for reason in lot["reasons"]
        for record_id in reason["facts"].get("related_ids", [])
        if str(record_id) in snapshot["related"]
    }
    return {
        "can_review": admin,
        "insights": state["info"] if state else {"unavailable": ["advanced"]},
        "high": snapshot["high"],
        "methods": snapshot["methods"],
        "rules": snapshot["rules"],
        "lots": visible,
        "related": related,
        "total": len(snapshot["lots"]),
        "matches": matches,
    }
