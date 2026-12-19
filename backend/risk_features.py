"""Retrospective risk indicators. A record represents a lot, never a product line."""

from collections import Counter, defaultdict, deque
from dataclasses import dataclass
from datetime import datetime, timedelta
from math import isfinite
from itertools import groupby

ET = "etender.uzex.uz"
SHOP = "xarid.uzex.uz"
NATIONAL = SHOP + "/national"
AUCTION = SHOP + "/auction"
STAT = "stat-new.cooperation.uz/all-contracts"
SUCCESS = {"Поставлена", "Оплачена", "Поставлена (Восстановлена)", "Договор Зарегистрирован"}
CANCEL = {"Рассторжена", "Расторгнута", "Шартнома бекор қилинган"}
WEIGHTS = {
    "burst": 35,
    "split_day": 20,
    "split_month": 15,
    "multi_vendor": 10,
    "cross_market": 15,
    "near_limit": 25,
    "year_end": 10,
    "reaward": 30,
    "price_gap": 25,
    "bulk": 15,
    "price_spike": 15,
    "artificial_discount": 15,
    "model_price": 10,
    "low_cancel": 15,
    "cancel_rate": 15,
    "buyer_cancel": 10,
    "pair_cancel": 15,
    "advance_cancel": 25,
    "execution_gap": 15,
    "many_no_cut": 15,
    "short_window": 15,
    "value_share": 20,
    "dependent": 10,
    "mutual": 15,
    "new_large": 10,
    "reciprocal": 10,
    "cycle": 15,
    "rotation": 15,
    "new_winner": 10,
    "regional": 10,
    "ai_day": 10,
    "expert_model": 10,
}


def norm(value):
    return " ".join(str(value or "").casefold().split())


def num(value):
    try:
        result = float(value)
        return result if isfinite(result) else 0.0
    except (TypeError, ValueError):
        return 0.0


@dataclass(slots=True)
class Deal:
    id: int
    b: str
    s: str
    t: datetime
    v: float
    bids: int
    source: str
    method: str = ""
    start: float = 0
    advance: float = 0
    hours: float = 0
    name: str = ""
    spec: str = ""
    region: str = ""
    unit: str = ""
    code: str = ""
    q: float = 0
    p: float = 0
    cancel: bool = False
    execution: float | None = None

    @property
    def scope(self):
        return self.source, self.method

    @property
    def item(self):
        return self.name, self.spec, self.unit, self.code

    @property
    def comparable(self):
        return self.name and (self.spec or self.code and self.unit) and self.q > 0 and self.p > 0


def normalize(cohort, raw):
    records = []
    for i, b, s, day, v, a, method, start, advance, hours, product, canceled in cohort:
        if b != s and num(v) > 0:
            records.append(
                Deal(
                    i,
                    b,
                    s,
                    datetime.fromisoformat(day),
                    num(v),
                    int(a or 0),
                    ET,
                    method,
                    num(start),
                    num(advance),
                    num(hours),
                    norm(product),
                    cancel=canceled,
                )
            )
    seen, ambiguous = {}, set()
    for r in raw:
        src, lot = r["source_name"], r["lot_id"]
        key = src, lot
        # Multi-line auctions cannot safely be priced as one product.
        if key in seen:
            ambiguous.add(key)
            continue
        try:
            t = datetime.fromisoformat(str(r["deal_date"])).replace(tzinfo=None)
        except ValueError:
            continue
        st = r["deal_status_name"]
        canceled = st in CANCEL
        if src == STAT:
            canceled = bool(st) or norm(r["payment_status"]) in {
                "бекор қилинган",
                "отменен",
                "расторгнут",
            }
            if not canceled and norm(r["payment_status"]) not in {
                "бажарилган",
                "исполнен",
                "выполнен",
                "выполнено",
                "bajarilgan",
                "completed",
                "исполнено",
                "завершен",
                "якунланган",
                "yakunlangan",
            }:
                continue
        elif not canceled and st not in SUCCESS:
            continue
        v, q, p = map(num, (r["deal_cost"], r["amount"], r["unit_price"]))
        if v <= 0 or not lot or r["customer_inn"] == r["provider_inn"]:
            continue
        if abs(p * q - v) > max(1, v * 0.001):
            p = 0
        seen[key] = Deal(
            r["id"],
            r["customer_inn"],
            r["provider_inn"],
            t,
            v,
            int(r["participants_count"] or 0),
            src,
            start=num(r["start_cost"]),
            advance=num(r["advance_payment_perc"]),
            name=norm(r["product_name"]),
            spec=norm(r["condition"]),
            region=norm(r["region"]),
            unit=norm(r["measure"]),
            code=norm(r["product_code"]),
            q=q,
            p=p,
            cancel=canceled,
            execution=num(r["executed"]) if r["executed"] is not None else None,
        )
    records.extend(d for key, d in seen.items() if key not in ambiguous)
    return sorted(records, key=lambda d: (d.t, d.id))


def groups(rows, key):
    index = defaultdict(list)
    for d in rows:
        index[key(d)].append(d)
    return index


def amount(group):
    return sum(d.v for d in group)


def recent(rows, days):
    history = deque()
    for d in rows:
        while history and d.t - history[0].t > timedelta(days=days):
            history.popleft()
        yield d, history
        history.append(d)


def pattern_signals(rows, flag, limits):
    good = [d for d in rows if not d.cancel]
    exact = [d for d in good if d.comparable]
    for series in groups(exact, lambda d: (d.scope, d.b, d.s, d.item, d.q, d.p, d.v)).values():
        for _, part in groupby(series, key=lambda d: d.t.date()):
            part = list(part)
            if len(part) < 3:
                continue
            # Include all lots of the densest rolling hour, without double-scoring a day.
            left, best = 0, []
            for i, d in enumerate(part):
                while d.t - part[left].t > timedelta(hours=1):
                    left += 1
                if i - left + 1 > len(best):
                    best = part[left : i + 1]
            burst = len({d.t for d in best}) >= 3
            evidence = best if burst else part
            flag(
                evidence[-1],
                "burst" if burst else "split_day",
                evidence,
                lots=len(evidence),
                seconds=int((evidence[-1].t - evidence[0].t).total_seconds()),
                total=round(amount(evidence)),
                one=sum(d.bids == 1 for d in evidence),
            )
    for series in groups(exact, lambda d: (d.b, d.item, d.t.year, d.t.month)).values():
        if len(series) < 3:
            continue
        if len({d.source for d in series}) > 1 and all(d.source in (SHOP, NATIONAL) for d in series):
            flag(series[-1], "cross_market", series, lots=len(series), total=round(amount(series)))
        for batch in groups(series, lambda d: d.scope).values():
            if len(batch) < 3:
                continue
            vendors = len({d.s for d in batch})
            days = len({d.t.date() for d in batch})
            if vendors >= 3 or (len(batch) >= 5 and days >= 3):
                flag(
                    batch[-1],
                    "multi_vendor" if vendors >= 3 else "split_month",
                    batch,
                    lots=len(batch),
                    days=days,
                    vendors=vendors,
                    total=round(amount(batch)),
                )
            for limit in limits:
                near = [
                    d
                    for d in batch
                    if d.source == limit["source"]
                    and limit["from"] <= d.t.date().isoformat() <= limit["until"]
                    and 0.95 * limit["uzs"] <= d.v < limit["uzs"]
                ]
                if len(near) >= 3:
                    flag(
                        near[-1],
                        "near_limit",
                        near,
                        lots=len(near),
                        limit=limit["uzs"],
                        total=round(amount(near)),
                    )
    for series in groups(good, lambda d: (d.scope, d.b, d.t.year)).values():
        dec = [d for d in series if d.t.month == 12]
        if (
            len(dec) >= 5
            and len({d.t.month for d in series}) >= 9
            and amount(dec) >= amount(series) * 0.5
        ):
            flag(
                dec[-1], "year_end", dec, lots=len(dec), share=round(100 * amount(dec) / amount(series))
            )
    for series in groups(
        [d for d in good if d.name and d.source != ET], lambda d: (d.scope, d.b, d.item)
    ).values():
        for i in range(5, len(series)):
            last = series[i - 5 : i + 1]
            if (
                len({d.s for d in last}) == 2
                and len({d.t.date() for d in last}) == 6
                and all(a.s != b.s for a, b in zip(last, last[1:]))
            ):
                flag(last[-1], "rotation", last, days=(last[-1].t - last[0].t).days)
                break
    for d in rows:
        if d.cancel and 50 <= d.advance <= 100:
            flag(d, "advance_cancel", percent=d.advance)
        if d.execution is not None and 0 < d.execution < 100 and not d.cancel:
            flag(d, "execution_gap", percent=d.execution)
        if d.source == ET and not d.cancel:
            if d.bids >= 5 and d.start * 0.99 <= d.v <= d.start:
                flag(d, "many_no_cut", bids=d.bids, discount=round((1 - d.v / d.start) * 100, 2))
            if 0 < d.hours <= 48:
                flag(d, "short_window", hours=round(d.hours, 1))


def profiles(rows, flag):
    edges = {}
    people = {}
    for scope, block in groups(rows, lambda d: d.scope).items():
        good = [d for d in block if not d.cancel]
        for role, key in (
            ("buyer", lambda d: d.b),
            ("supplier", lambda d: d.s),
            ("pair", lambda d: (d.b, d.s)),
        ):
            for k, all_rows in groups(block, key).items():
                failed = [d for d in all_rows if d.cancel]
                if len(all_rows) >= 10 and len(failed) * 2 >= len(all_rows):
                    flag(
                        failed[-1],
                        {"buyer": "buyer_cancel", "supplier": "cancel_rate", "pair": "pair_cancel"}[
                            role
                        ],
                        failed,
                        canceled=len(failed),
                        lots=len(all_rows),
                    )
                if role == "pair":
                    continue
                contracts = [d for d in all_rows if not d.cancel]
                parts = groups(contracts, (lambda d: d.s) if role == "buyer" else (lambda d: d.b))
                v = amount(contracts)
                people[scope, role, k] = dict(
                    lots=len(contracts),
                    value=round(v),
                    partners=len(parts),
                    canceled=len(failed),
                    single=sum(d.bids == 1 for d in contracts),
                    hhi=round(sum((amount(p) / v) ** 2 for p in parts.values()) * 10000) if v else None,
                )
        for (b, s), deals in groups(good, lambda d: (d.b, d.s)).items():
            buyer, vendor = people[scope, "buyer", b], people[scope, "supplier", s]
            v = amount(deals)
            share, dependence = [round(100 * v / max(1, p["value"]), 1) for p in (buyer, vendor)]
            stats = dict(lots=len(deals), total=round(v), share=share, dependence=dependence)
            edges[scope, b, s] = stats
            high = buyer["lots"] >= 10 and share >= 80
            dep = vendor["lots"] >= 10 and dependence >= 90
            if high or dep:
                flag(
                    deals[-1],
                    "mutual" if high and dep else "value_share" if high else "dependent",
                    deals,
                    **stats,
                    buyers=vendor["partners"],
                    awards=buyer["lots"]
                )
        for vendor in groups(good, lambda d: d.s).values():
            if len(vendor) >= 10:
                areas = Counter(d.region for d in vendor if d.region)
                if (
                    areas
                    and areas.most_common(1)[0][1] >= 0.95 * len(vendor)
                    and len({d.b for d in vendor}) >= 5
                ):
                    flag(vendor[-1], "regional", vendor, lots=len(vendor), local=max(areas.values()))
        if len(good) >= 100:
            cutoff = sorted(d.v for d in good)[int(0.99 * len(good))]
            for vendor in groups(good, lambda d: d.s).values():
                d = vendor[0]
                if (d.t - good[0].t).days >= 180 and d.v > cutoff:
                    flag(d, "new_large", limit=round(cutoff), total=round(d.v))
    return people, edges


def network(rows, flag):
    import networkx as nx

    graph = nx.DiGraph()
    for d in rows:
        if not d.cancel:
            graph.add_edge(d.b, d.s, deal=d)
    mutual = triangles = 0
    for a, b in graph.edges:
        if a < b and graph.has_edge(b, a):
            deals = sorted([graph[a][b]["deal"], graph[b][a]["deal"]], key=lambda d: d.t)
            flag(deals[-1], "reciprocal", deals, path=[a, b, a])
            mutual += 1
        if a >= b or not graph.in_degree(a) or not graph.out_degree(b):
            continue
        for c in graph.succ[b].keys() & graph.pred[a].keys():
            if c <= a:
                continue
            deals = sorted(
                [graph[a][b]["deal"], graph[b][c]["deal"], graph[c][a]["deal"]], key=lambda d: d.t
            )
            if (deals[-1].t - deals[0].t).days <= 365:
                flag(deals[-1], "cycle", deals, path=[a, b, c, a])
                triangles += 1
    ranks = nx.pagerank(graph) if graph else {}
    clusters = nx.community.louvain_communities(graph.to_undirected(), seed=42) if graph else []
    sizes = {n: len(cluster) for cluster in clusters for n in cluster}
    return {
        n: dict(rank=i, community=sizes.get(n, 1))
        for i, n in enumerate(sorted(ranks, key=ranks.get, reverse=True), 1)
    }, dict(
        nodes=len(graph), edges=graph.size(), mutual=mutual, cycles=triangles, communities=len(clusters)
    )
