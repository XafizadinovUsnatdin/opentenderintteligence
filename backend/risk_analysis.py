from pathlib import Path

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


QUERY = text(Path(__file__).with_suffix(".sql").read_text(encoding="utf-8"))

# Review priorities, not probabilities. A data-quality mismatch earns no points.
RULE_WEIGHTS = {
    "single_bid": 35,
    "supplier_concentration": 30,
    "similar_after_cancellation": 30,
    "purchase_cluster": 25,
    "purchase_jump": 15,
    "near_start_price": 10,
    "high_advance": 15,
    "same_tax_id": 0,
}


async def read_risk_analysis(session: AsyncSession) -> dict:
    analysis = (await session.execute(QUERY)).scalar_one()
    counts = dict.fromkeys(RULE_WEIGHTS, 0)
    for lot in analysis["lots"]:
        score = 0
        for reason in lot["reasons"]:
            code = reason["code"]
            counts[code] += 1
            score += RULE_WEIGHTS[code]
        lot["score"] = min(score, 100)
    analysis["rules"] = [
        {"code": code, "points": weight, "count": counts[code]}
        for code, weight in RULE_WEIGHTS.items()
    ]
    return analysis
