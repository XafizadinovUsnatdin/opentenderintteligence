"""Enrich the SQL snapshot off the request path. Only page-sized results go to the client."""

import asyncio
import json
import logging
import os
import random
from collections import defaultdict
from datetime import datetime, timezone
from sqlalchemy import select, text
from models.user import RiskDecision
from risk_features import WEIGHTS, network, normalize, profiles, pattern_signals
from risk_models import prices, anomalies, classify, vector
from risk_evidence import evidence

log = logging.getLogger(__name__)
SOURCE = text(
    """
SELECT id, source_name, lot_id, customer_inn, provider_inn, deal_date,
       deal_status_name, payment_status, deal_cost, amount, unit_price, start_cost,
       participants_count, advance_payment_perc, product_name, condition, region,
       measure, product_code,
       CASE WHEN source_name='stat-new.cooperation.uz/all-contracts'
            AND pg_input_is_valid(raw_payload_json::text, 'jsonb')
            THEN raw_payload_json::jsonb ->> 'factExecutePercent' END AS executed
FROM tender_evidences
WHERE source_name IN ('xarid.uzex.uz','xarid.uzex.uz/national','xarid.uzex.uz/auction',
                       'stat-new.cooperation.uz/all-contracts')
  AND currency='UZS' AND customer_inn ~ '^[0-9]{9}$' AND provider_inn ~ '^[0-9]{9}$'
  AND nullif(lot_id, '') IS NOT NULL
"""
)
DETAILS = text(
    """
SELECT id, source_name AS source, coalesce(nullif(lot_display_no,''),lot_id) AS lot,
       source_url AS url, product_name AS product, customer_name AS buyer, provider_name AS supplier,
       customer_inn AS buyer_stir, provider_inn AS supplier_stir, left(deal_date::text,10) AS date,
       deal_status_name AS status, participants_count AS participants, deal_cost AS amount, currency,
       contract_file_path AS contract_url, additional_protocol_file_path AS protocol_url
FROM tender_evidences WHERE id = ANY(CAST(:ids AS bigint[]))
"""
)


def build(cohort, raw, decisions, existing):
    rows = normalize(cohort, raw)
    reasons = defaultdict(dict)

    def flag(d, code, evidence=(), **facts):
        ids = [p.id for p in reversed(evidence) if p.id != d.id][:12]
        if ids:
            facts["related_ids"] = ids
        reasons[d.id][code] = {"code": code, "facts": facts}

    info = dict(
        assessed=len(rows),
        limits=False,
        unavailable=[],
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
    try:
        limits = json.loads(os.getenv("RISK_LIMITS_JSON", "[]"))
        if not isinstance(limits, list) or not all(
            isinstance(z, dict)
            and isinstance(z.get("uzs"), (int, float))
            and z["uzs"] > 0
            and isinstance(z.get("source"), str)
            and isinstance(z.get("from"), str)
            and isinstance(z.get("until"), str)
            and z["from"] <= z["until"]
            for z in limits
        ):
            raise ValueError("Invalid threshold configuration")
    except ValueError:
        info["unavailable"].append("limits")
        limits = []
    info["limits"] = bool(limits)
    pattern_signals(rows, flag, limits)
    people, edges = profiles(rows, flag)
    graph = {}
    uncertain = []
    for name, run in (
        ("evidence", evidence),
        ("network", network),
        ("prices", prices),
        ("days", anomalies),
        ("classifier", classify),
    ):
        try:
            output = run(decisions, rows, flag) if name == "classifier" else run(rows, flag)
            if name == "network":
                graph, output = output
            if name == "classifier":
                output, uncertain = output
            info[name] = output
        except Exception:
            log.exception("Risk module unavailable: %s", name)
            info["unavailable"].append(name)
    reviewed = {item.record_id for item in decisions}
    pool = [d.id for d in rows if d.id not in reasons and d.id not in existing and d.id not in reviewed]
    sample = random.Random(datetime.now(timezone.utc).date().isoformat()).sample(
        pool, min(50, len(pool))
    )
    keep = reviewed | set(uncertain) | set(sample) | set(reasons) | existing
    by_id = {r.id: r for r in rows if r.id in keep}
    return dict(
        index=by_id,
        reasons=reasons,
        people=people,
        edges=edges,
        graph=graph,
        info=info,
        sample=sample,
        uncertain=uncertain,
        reviewed=reviewed,
    )


def profile(state, record_id):
    d = state["index"].get(record_id)
    if not d:
        return None
    return dict(
        buyer=state["people"].get((d.scope, "buyer", d.b)),
        supplier=state["people"].get((d.scope, "supplier", d.s)),
        pair=state["edges"].get((d.scope, d.b, d.s)),
        network=state["graph"].get(d.s),
    )


def attach(analysis, state, details):
    lots = {d["id"]: d for d in analysis["lots"]}
    extra = {}
    for item in details:
        i = item["id"]
        analysis["related"][str(i)] = {k: item[k] for k in ("lot", "url", "date", "source")}
        if (
            i in state["reasons"]
            or i in state["reviewed"]
            or i in state["sample"]
            or i in state["uncertain"]
        ):
            d = state["index"].get(i)
            if d:
                item.update(amount=d.v, method=d.method or None)
            else:
                item.update(method=None)
            item.update(reasons=[], score=0)
            if i not in lots:
                (lots if i in state["reasons"] else extra)[i] = item
    for i, reasons in state["reasons"].items():
        if i in lots:
            lots[i]["reasons"].extend(reasons.values())
    analysis["lots"] = list(lots.values())
    state["extra"] = extra
    state["all"] = {**lots, **extra}
    state.pop("reasons")
    analysis["_state"] = state


async def extend(session, analysis, cohort):
    latest = (
        await session.scalars(
            select(RiskDecision)
            .distinct(RiskDecision.record_id)
            .order_by(RiskDecision.record_id, RiskDecision.id.desc())
        )
    ).all()
    raw = (await session.execute(SOURCE)).mappings().all()
    ids = {item["id"] for item in analysis["lots"]}
    state = await asyncio.to_thread(build, cohort, raw, latest, ids)
    del raw
    wanted = set(state["reasons"]) | state["reviewed"] | set(state["sample"]) | set(state["uncertain"])
    for entries in state["reasons"].values():
        for reason in entries.values():
            wanted.update(reason["facts"].get("related_ids", []))
    details = []
    wanted = sorted(wanted)
    for offset in range(0, len(wanted), 4000):
        result = await session.execute(DETAILS, {"ids": wanted[offset : offset + 4000]})
        details.extend(map(dict, result.mappings()))
    attach(analysis, state, details)
