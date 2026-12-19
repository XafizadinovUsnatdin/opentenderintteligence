from datetime import date
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


QUERY = text(Path(__file__).with_suffix(".sql").read_text(encoding="utf-8"))
METHODS = {"", "Tender", "Eng yaxshi takliflarni tanlash", "auction", "national", "shop"}


async def read_organization_comparison(
    session: AsyncSession, buyers: list[str], method: str, start: date | None, finish: date | None
) -> dict:
    result = await session.execute(QUERY, {"buyers": buyers, "method": method, "start": start, "finish": finish})
    return result.scalar_one()
