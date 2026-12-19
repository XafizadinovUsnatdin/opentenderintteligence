import json
import os
import tempfile
import unittest
from dataclasses import replace
from datetime import datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from risk_features import Deal, SHOP, network, pattern_signals, profiles
from risk_models import classify, prices, vector
from risk_evidence import evidence


def deal(i, **values):
    base = Deal(
        i,
        "111111111",
        "222222222",
        datetime(2025, 1, 1) + timedelta(minutes=i),
        1000,
        1,
        SHOP,
        name="item",
        spec="type",
        unit="kg",
        region="A",
        q=10,
        p=100,
    )
    return replace(base, **values)


class RiskTests(unittest.TestCase):
    def setUp(self):
        self.hits = {}

    def flag(self, row, code, evidence=(), **facts):
        self.hits[code] = (row.id, facts)

    def test_exact_hour(self):
        group = [deal(i) for i in range(12)]
        pattern_signals(group, self.flag, [])
        self.assertEqual(self.hits["burst"][1]["lots"], 12)
        self.assertEqual(self.hits["burst"][1]["total"], 12000)
        self.hits.clear()
        pattern_signals([deal(0), deal(1), deal(2, spec="different")], self.flag, [])
        self.assertNotIn("burst", self.hits)

    def test_cancel_and_price(self):
        prices([deal(1, cancel=True), deal(2, s="333333333", v=2000, p=200)], self.flag)
        self.assertEqual(self.hits["reaward"][1]["delta"], 1000)
        self.assertTrue(self.hits["reaward"][1]["changed"])
        self.hits.clear()
        prices([deal(1, cancel=True), deal(2, region="other", p=200)], self.flag)
        self.assertFalse(self.hits)
        history = [deal(i, b=str(300000000 + i)) for i in range(3)]
        prices(history + [deal(1600, v=2000, p=200)], self.flag)
        self.assertEqual(self.hits["price_gap"][1]["buyers"], 3)
        self.hits.clear()
        prices(history + [deal(10, v=2000, p=200)], self.flag)
        self.assertNotIn("price_gap", self.hits)

    def test_money_and_graph(self):
        rows = [deal(i, s=str(300000000 + i)) for i in range(10)] + [deal(11, v=100000)]
        profiles(rows, self.flag)
        self.assertEqual(self.hits["value_share"][1]["lots"], 1)
        graph, report = network(
            [deal(1), deal(2, b="222222222", s="333333333"), deal(3, b="333333333", s="111111111")],
            self.flag,
        )
        self.assertEqual(report["cycles"], 1)
        self.assertEqual(len(graph), 3)

    def test_optional_sources(self):
        sample = dict(
            record_id=1,
            source=SHOP,
            buyer="111111111",
            supplier="222222222",
            reference="https://example.org/record",
            final_settlement=True,
            settled_uzs=1000,
            accepted_uzs=0,
            bids=[
                dict(stir="222222222", price=1000, owners=["abc"]),
                dict(stir="333333333", price=1001, owners=["abc"]),
            ],
        )
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "test.jsonl"
            path.write_text(json.dumps(sample), encoding="utf-8")
            with patch.dict(os.environ, RISK_EVIDENCE_JSONL=str(path)):
                evidence([deal(1, b="999999999")], self.flag)
                self.assertFalse(self.hits)
                evidence([deal(1)], self.flag)
        self.assertTrue({"related_bid", "close_bids", "unreceived"}.issubset(self.hits))

    def test_classifier_gate_and_explanation(self):
        self.assertEqual(classify([], [], self.flag)[0]["state"], "waiting")
        decisions = []
        for i in range(140):
            row = deal(i, bids=1 if i % 2 else 9, v=100000 if i % 2 else 1000)
            decisions.append(
                SimpleNamespace(
                    id=i, record_id=i, features=vector(row), outcome="suspicious" if i % 2 else "clear"
                )
            )
        status, _ = classify(decisions, [deal(150, bids=1, v=100000)], self.flag)
        self.assertEqual(status["state"], "active")
        self.assertTrue(self.hits["expert_model"][1]["factors"])

    def test_price_regressor(self):
        sample = [
            deal(i, b=str(300000000 + i), t=datetime(2025, 1, 1) + timedelta(days=i)) for i in range(110)
        ]
        sample[-1].p = 500
        sample[-1].v = 5000
        report = prices(sample, self.flag)
        self.assertGreater(report["predicted"], 0)
        self.assertIn("model_price", self.hits)


if __name__ == "__main__":
    unittest.main()
