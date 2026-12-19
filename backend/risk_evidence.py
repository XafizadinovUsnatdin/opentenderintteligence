"""Optional, independently verified structured data. No inference from names or text."""

from collections import defaultdict
from datetime import datetime
from itertools import combinations
import os
from pathlib import Path
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, ValidationError

POINTS = {
    "co_bid": 10,
    "cover_bid": 20,
    "close_bids": 15,
    "timing": 10,
    "related_bid": 30,
    "related_party": 30,
    "market": 20,
    "amended": 20,
    "payment_gap": 30,
    "unreceived": 35,
    "young_supplier": 15,
}


class Bid(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    stir: str = Field(pattern=r"^[0-9]{9}$")
    price: float | None = Field(default=None, gt=0)
    submitted: datetime | None = None
    # Only stable pseudonymous identifiers are accepted, never actual personal details.
    owners: list[str] = Field(default_factory=list)
    beneficiaries: list[str] = Field(default_factory=list)
    directors: list[str] = Field(default_factory=list)
    contacts: list[str] = Field(default_factory=list)


class Evidence(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    record_id: int
    source: str
    buyer: str
    supplier: str
    reference: HttpUrl
    bids: list[Bid] = Field(default_factory=list, max_length=100)
    buyer_owners: list[str] = Field(default_factory=list)
    buyer_beneficiaries: list[str] = Field(default_factory=list)
    market_unit_uzs: float | None = Field(default=None, gt=0)
    matched_terms: bool = False
    original_uzs: float | None = Field(default=None, gt=0)
    amended_uzs: float | None = Field(default=None, gt=0)
    settled_uzs: float | None = Field(default=None, ge=0)
    accepted_uzs: float | None = Field(default=None, ge=0)
    final_settlement: bool = False
    supplier_registered: datetime | None = None


def evidence(rows, flag):
    path = os.getenv("RISK_EVIDENCE_JSONL")
    if not path:
        return dict(matched=0, skipped=0)
    inputs = {}
    skipped = 0
    with Path(path).open(encoding="utf-8-sig") as handle:
        for line in handle:
            try:
                data = Evidence.model_validate_json(line)
                if data.record_id in inputs:
                    raise ValueError("duplicate record")
                inputs[data.record_id] = data
            except (ValidationError, ValueError):
                skipped += 1
    pairs, losses, young = defaultdict(list), defaultdict(list), defaultdict(list)
    matched = 0
    for d in rows:
        x = inputs.get(d.id)
        if not x or (d.source, d.b, d.s) != (x.source, x.buyer, x.supplier):
            continue
        matched += 1

        def mark(code, group=(), **facts):
            flag(d, code, group, reference=str(x.reference), **facts)

        if (
            x.matched_terms
            and d.comparable
            and not d.cancel
            and x.market_unit_uzs
            and d.p >= x.market_unit_uzs * 1.5
        ):
            mark(
                "market", old=x.market_unit_uzs, price=d.p, delta=round(d.q * (d.p - x.market_unit_uzs))
            )
        if x.original_uzs and x.amended_uzs and x.amended_uzs >= 1.25 * x.original_uzs:
            mark(
                "amended",
                old=x.original_uzs,
                price=x.amended_uzs,
                delta=round(x.amended_uzs - x.original_uzs),
            )
        if (
            x.final_settlement
            and x.accepted_uzs is not None
            and x.settled_uzs
            and x.settled_uzs > x.accepted_uzs
        ):
            mark(
                "payment_gap" if x.accepted_uzs else "unreceived",
                paid=x.settled_uzs,
                received=x.accepted_uzs,
                delta=round(x.settled_uzs - x.accepted_uzs),
            )
        if (
            x.supplier_registered
            and 0 <= (d.t.date() - x.supplier_registered.date()).days <= 90
            and not d.cancel
        ):
            young[d.s].append(d)
            if len(young[d.s]) == 3:
                mark("young_supplier", young[d.s], lots=3)
        ids = {b.stir for b in x.bids}
        if len(ids) != len(x.bids) or d.s not in ids or d.cancel:
            continue
        for bid in x.bids:
            if set(bid.owners).intersection(x.buyer_owners) - {""} or set(
                bid.beneficiaries
            ).intersection(x.buyer_beneficiaries) - {""}:
                mark("related_party")
            if bid.stir != d.s:
                history = losses[d.scope, d.b, d.s, bid.stir]
                history.append(d)
                if len(history) == 5:
                    mark("cover_bid", history, lots=5)
        for a, b in combinations(x.bids, 2):
            key = (d.scope, d.b, *sorted([a.stir, b.stir]))
            group = pairs[key]
            group.append(d)
            if len(group) == 5:
                mark("co_bid", group, lots=5)
            for field in ("owners", "beneficiaries", "directors", "contacts"):
                if set(getattr(a, field)).intersection(getattr(b, field)) - {""}:
                    mark("related_bid", link=field)
                    break
            if a.price and b.price and abs(a.price - b.price) <= min(a.price, b.price) * 0.001:
                mark("close_bids", first=a.price, second=b.price)
            if a.submitted and b.submitted and a.submitted.tzinfo and b.submitted.tzinfo:
                difference = abs((a.submitted - b.submitted).total_seconds())
                if difference <= 5:
                    mark("timing", seconds=difference)
    return dict(matched=matched, skipped=skipped + len(inputs) - matched)
