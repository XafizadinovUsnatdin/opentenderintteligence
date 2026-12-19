"""Models rank follow-up work. Do not train on rule outcomes or unreviewed cases."""

from math import log1p, exp
from statistics import median
from risk_features import groups, amount, recent


def prices(rows, flag):
    examples = []
    count = 0
    for series in groups(
        [d for d in rows if d.comparable], lambda d: (d.scope, d.item, d.region)
    ).values():
        canceled = {}
        for d, past in recent(series, 90):
            if not d.cancel:
                prev = canceled.pop((d.b, d.q), None)
                if prev and 0 < (d.t - prev.t).total_seconds() <= 30 * 86400 and d.p >= prev.p * 1.25:
                    flag(
                        d,
                        "reaward",
                        [prev],
                        old=prev.p,
                        price=d.p,
                        changed=int(d.s != prev.s),
                        hours=round((d.t - prev.t).total_seconds() / 3600, 1),
                        delta=round((d.p - prev.p) * d.q),
                    )
            else:
                canceled[d.b, d.q] = d
            # Daily aggregation prevents same-day records leaking into a historical reference.
            prior = [p for p in past if not p.cancel and p.t.date() < d.t.date()]
            if not prior:
                continue
            equal = [p for p in prior if p.q == d.q and (d.t - p.t).days < 30]
            own = [p for p in equal if p.b == d.b and p.s == d.s]
            if own and not d.cancel and d.p >= 1.5 * own[-1].p:
                flag(
                    d,
                    "price_spike",
                    [own[-1]],
                    price=d.p,
                    old=own[-1].p,
                    delta=round((d.p - own[-1].p) * d.q),
                )
            by_vendor = [p for p in equal if p.s == d.s and p.b != d.b]
            local = [p for p in prior if p.b != d.b and 0.8 * d.q <= p.q <= 1.2 * d.q]
            peers = by_vendor if len({p.b for p in by_vendor}) >= 3 else local
            buyers = groups(peers, lambda p: p.b)
            if len(buyers) < 3:
                continue
            ref = median(median(x.p for x in part) for part in buyers.values())
            count += 1
            facts = dict(
                old=ref,
                price=d.p,
                buyers=len(buyers),
                lots=len(peers),
                delta=round(abs(d.p - ref) * d.q),
                same=int(peers is by_vendor),
                region=bool(d.region),
                unit=bool(d.unit),
            )
            if d.cancel:
                if d.p <= 0.65 * ref:
                    flag(d, "low_cancel", peers, **facts)
                continue
            if d.p >= 1.5 * ref:
                flag(d, "price_gap", peers, **facts)
                if d.start >= d.v * 1.15:
                    flag(d, "artificial_discount", peers, **facts)
            if d.p <= ref * 0.7 and not any(p.s == d.s for p in prior):
                flag(d, "new_winner", peers, **facts)
            if all(d.q > p.q for p in peers) and d.p >= 1.25 * ref:
                flag(d, "bulk", peers, **facts)
            examples.append(
                (d, ref, [log1p(ref), log1p(d.q), d.t.month, d.bids, len(buyers)], peers[-5:])
            )
    fitted = 0
    for data in groups(examples, lambda e: e[0].scope).values():
        if len(data) < 80:
            continue
        from xgboost import XGBRegressor

        data.sort(key=lambda e: e[0].t)
        split = data[int(0.7 * len(data))][0].t.date()
        train = [e for e in data if e[0].t.date() < split]
        test = [e for e in data if e[0].t.date() >= split]
        if len(train) < 50 or not test:
            continue
        reg = XGBRegressor(max_depth=3, n_estimators=80, n_jobs=1, random_state=42)
        reg.fit([x for _, _, x, _ in train], [log1p(d.p) for d, _, _, _ in train])
        for (d, ref, _, peers), prediction in zip(test, reg.predict([x for _, _, x, _ in test])):
            price = exp(float(prediction)) - 1
            fitted += 1
            if price > 0 and d.p > max(price, ref) * 1.5:
                flag(
                    d,
                    "model_price",
                    peers,
                    price=d.p,
                    old=round(price, 2),
                    delta=round((d.p - price) * d.q),
                )
    return dict(compared=count, predicted=fitted)


def anomalies(rows, flag):
    import numpy as np
    from sklearn.ensemble import IsolationForest
    from sklearn.neighbors import LocalOutlierFactor
    from sklearn.preprocessing import RobustScaler

    count = 0
    for subset in groups([d for d in rows if not d.cancel], lambda d: d.scope).values():
        days = list(groups(subset, lambda d: (d.b, d.t.date())).values())
        if len(days) < 200:
            continue
        x = []
        for day in days:
            vendors = groups(day, lambda d: d.s)
            repeats = groups(day, lambda d: (d.item, d.q, d.v))
            x.append(
                [
                    log1p(amount(day)),
                    len(day),
                    len(vendors),
                    sum(d.bids == 1 for d in day) / len(day),
                    max(map(len, repeats.values())),
                    max(map(amount, vendors.values())) / amount(day),
                    len({d.t for d in day}) / len(day),
                    median(d.bids for d in day),
                ]
            )
        split = days[int(0.7 * len(days))][0].t.date()
        n = sum(day[0].t.date() < split for day in days)
        if n < 100 or n == len(days):
            continue
        x = RobustScaler().fit(x[:n]).transform(x)
        forest = IsolationForest(n_estimators=120, random_state=42, n_jobs=1).fit(x[:n])
        # Bound LOF memory and work on large archives. Fit only on historic days.
        sample = np.random.default_rng(42).choice(n, min(n, 5000), replace=False)
        lof = LocalOutlierFactor(novelty=True, n_neighbors=20, algorithm="kd_tree").fit(x[sample])
        median_amount = median(amount(day) for day in days[:n])
        cut = np.quantile(-forest.score_samples(x[:n]), 0.99)
        cut_lof = max(1.5, np.quantile(-lof.score_samples(x[sample]), 0.975))
        for day, iso, local in zip(days[n:], -forest.score_samples(x[n:]), -lof.score_samples(x[n:])):
            count += 1
            if iso > cut and local > cut_lof:
                flag(
                    day[-1],
                    "ai_day",
                    day,
                    lots=len(day),
                    total=round(amount(day)),
                    vendors=len({d.s for d in day}),
                    one=sum(d.bids == 1 for d in day),
                    typical=round(median_amount),
                    training=n,
                )
    return count


FEATURES = ("value", "bids", "advance", "hours", "discount", "canceled", "quantity", "unit_price")


def vector(d):
    return dict(
        zip(
            FEATURES,
            [
                log1p(d.v),
                d.bids,
                d.advance,
                d.hours,
                round(100 * (1 - d.v / d.start), 2) if d.start else 0,
                int(d.cancel),
                log1p(max(0, d.q)),
                log1p(max(0, d.p)),
            ],
        )
    )


def classify(decisions, rows, flag):
    valid = [
        x
        for x in decisions
        if x.outcome in ("clear", "suspicious", "confirmed") and set(x.features) == set(FEATURES)
    ]
    valid.sort(key=lambda x: x.id)
    y = [int(x.outcome != "clear") for x in valid]
    status = dict(labels=len(y), positive=sum(y), state="waiting")
    if min(y.count(0), y.count(1)) < 30 or len(y) < 100:
        return status, []
    import numpy as np
    from catboost import CatBoostClassifier
    from xgboost import XGBClassifier, DMatrix
    from sklearn.metrics import average_precision_score, precision_score, recall_score, f1_score

    split = int(0.8 * len(y))
    if len(set(y[:split])) < 2 or len(set(y[split:])) < 2:
        return status, []
    x = np.array([[row.features[k] for k in FEATURES] for row in valid])
    cb = CatBoostClassifier(
        iterations=80, depth=4, verbose=False, allow_writing_files=False, thread_count=1, random_seed=42
    )
    xgb = XGBClassifier(n_estimators=80, max_depth=3, n_jobs=1, random_state=42)
    for m in (cb, xgb):
        m.fit(x[:split], y[:split])
    actual = np.array(y[split:])
    predictions = [m.predict_proba(x[split:])[:, 1] for m in (cb, xgb)]
    scores = sum(predictions) / 2
    binary = scores >= 0.5
    top = actual[np.argsort(-scores)[:100]]
    status.update(
        state="validation",
        test=len(actual),
        ap=float(average_precision_score(actual, scores)),
        precision=float(precision_score(actual, binary, zero_division=0)),
        recall=float(recall_score(actual, binary)),
        f1=float(f1_score(actual, binary)),
        top=float(top.mean()),
        k=len(top),
        fpr=float(binary[actual == 0].mean()),
    )
    if status["ap"] <= actual.mean() or status["precision"] < 0.6:
        return status, []
    status["state"] = "active"
    reviewed = {x.record_id for x in decisions}
    pool = [d for d in rows if d.id not in reviewed]
    uncertain = []
    for start in range(0, len(pool), 4096):
        chunk = pool[start : start + 4096]
        data = np.array([list(vector(d).values()) for d in chunk])
        a, b = [m.predict_proba(data)[:, 1] for m in (cb, xgb)]
        uncertain.extend((abs(float(pa + pb) / 2 - 0.5), d.id) for d, pa, pb in zip(chunk, a, b))
        picks = np.where(np.minimum(a, b) >= 0.75)[0]
        if not len(picks):
            continue
        impacts = xgb.get_booster().predict(DMatrix(data[picks]), pred_contribs=True)
        for idx, shap in zip(picks, impacts):
            factors = [
                dict(key=FEATURES[i], impact=round(float(shap[i]), 3))
                for i in np.argsort(-shap[:-1])[:3]
                if shap[i] > 0
            ]
            flag(chunk[idx], "expert_model", factors=factors)
    return status, [i for _, i in sorted(uncertain)[:50]]
