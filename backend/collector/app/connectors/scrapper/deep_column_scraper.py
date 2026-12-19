from __future__ import annotations

import argparse
import asyncio
import json
import re
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

try:
    from playwright.async_api import async_playwright
except ImportError:  # pragma: no cover - runtime dependency message is clearer.
    async_playwright = None


DEFAULT_OUTPUT_DIR = Path("deep_audit_output")

TARGET_GROUPS: dict[str, list[str]] = {
    "uzex": [
        "https://xarid.uzex.uz/completed-deals/shop/shop",
        "https://xarid.uzex.uz/completed-deals/auction",
        "https://xarid.uzex.uz/completed-deals/shop/national",
    ],
    "etender": [
        "https://etender.uzex.uz/deals-list",
    ],
    "ebirja": [
        "https://xarid.ebirja.uz/uz/contracts/shop",
        "https://xarid.ebirja.uz/uz/contracts/national-shop",
        "https://xarid.ebirja.uz/uz/contracts/auction",
        "https://xarid.ebirja.uz/uz/contracts/local-auction",
        "https://xarid.ebirja.uz/uz/contracts/tender",
        "https://xarid.ebirja.uz/uz/contracts/selection",
        "https://xarid.ebirja.uz/uz/contracts/offer-requests",
    ],
    "new_cooperation": [
        "https://new.cooperation.uz/auction",
        "https://new.cooperation.uz/e-catalog?type=product",
        "https://new.cooperation.uz/e-catalog/10",
        "https://new.cooperation.uz/e-shop",
        "https://new.cooperation.uz/local-shop",
    ],
    "stat_cooperation": [
        "https://stat-new.cooperation.uz/all-deals?tab=auction",
        "https://stat-new.cooperation.uz/all-deals?tab=eshop",
        "https://stat-new.cooperation.uz/all-deals?tab=e-catalog",
    ],
    "xt": [
        "https://xt-xarid.uz/procedure/tender",
        "https://xt-xarid.uz/procedure/selection",
        "https://xt-xarid.uz/procedure/reduction",
        "https://xt-xarid.uz/procedure/local_reduction",
        "https://xt-xarid.uz/procedure/ad",
        "https://xt-xarid.uz/procedure/nad",
        "https://xt-xarid.uz/procedure/master_agreement",
        "https://xt-xarid.uz/procedure/request_proposals",
    ],
}

DEFAULT_TARGET_URLS = [
    *TARGET_GROUPS["uzex"],
    *TARGET_GROUPS["etender"],
    *TARGET_GROUPS["ebirja"],
    *TARGET_GROUPS["new_cooperation"],
    *TARGET_GROUPS["stat_cooperation"],
    *TARGET_GROUPS["xt"],
]

UZBEK_COLUMNS = [
    "Buyurtmachi",
    "Portal",
    "Savdo turi",
    "Lot raqami",
    "Tovar/xizmatning kategoriyasi",
    "Tovar/xizmatning nomi",
    "Tovar/xizmatning texnik parametri",
    "Boshlang'ich summa",
    "Lot bosilgan/E'lon joylashtirilgan sana",
    "Shartnoma sanasi",
    "Shartnoma raqami",
    "Yetqazib beruvchi",
    "Yetqazib beruvchi STIR raqami",
    "Miqdori",
    "O'lchov birligi",
    "Valyuta (UZS,USD,EURO,GBP,RUB)",
    "Shartnoma summasi",
    "Buyurtmachi hududi",
    "Yetkazib beruvchi hududi",
    "Buyurtmachi turi",
    "Ishtirokchilar soni",
    "Takliflar soni",
    "Kazna yaratilgan sana",
    "Kazna holati",
    "Kazna holati ID",
    "Kazna to'lov holati",
    "Shartnoma holati tafsiloti",
    "Shartnoma kazna holati ID",
    "Shartnoma kazna holati",
    "Shartnoma fayl nomi",
    "Shartnoma fayl yo'li",
    "Qo'shimcha bayonnoma fayl nomi",
    "Qo'shimcha bayonnoma fayl yo'li",
    "Savdo ID",
    "Shartnomaning holati",
    "To'lov qilingan sana",
    "Jarima summasi",
]

COLUMN_DB_MAP = {
    "Buyurtmachi": "customer_name",
    "Portal": "source_name",
    "Savdo turi": "procedure_type",
    "Lot raqami": "lot_display_no",
    "Tovar/xizmatning kategoriyasi": "category_name",
    "Tovar/xizmatning nomi": "product_name",
    "Tovar/xizmatning texnik parametri": "condition",
    "Boshlang'ich summa": "start_cost",
    "Lot bosilgan/E'lon joylashtirilgan sana": "begin_date",
    "Shartnoma sanasi": "deal_date",
    "Shartnoma raqami": "contract_number",
    "Yetqazib beruvchi": "provider_name",
    "Yetqazib beruvchi STIR raqami": "provider_inn",
    "Miqdori": "amount",
    "O'lchov birligi": "measure",
    "Valyuta (UZS,USD,EURO,GBP,RUB)": "currency",
    "Shartnoma summasi": "deal_cost",
    "Buyurtmachi hududi": "customer_region_name",
    "Yetkazib beruvchi hududi": "provider_region_name",
    "Buyurtmachi turi": "customer_type_name",
    "Ishtirokchilar soni": "participants_count",
    "Takliflar soni": "offer_count",
    "Kazna yaratilgan sana": "kazna_created_date",
    "Kazna holati": "kazna_status",
    "Kazna holati ID": "kazna_status_id",
    "Kazna to'lov holati": "kazna_payment_status",
    "Shartnoma holati tafsiloti": "deal_contract_status_name",
    "Shartnoma kazna holati ID": "deal_contract_kazna_status_id",
    "Shartnoma kazna holati": "deal_contract_kazna_status_name",
    "Shartnoma fayl nomi": "contract_file_name",
    "Shartnoma fayl yo'li": "contract_file_path",
    "Qo'shimcha bayonnoma fayl nomi": "additional_protocol_file_name",
    "Qo'shimcha bayonnoma fayl yo'li": "additional_protocol_file_path",
    "Savdo ID": "trade_id",
    "Shartnomaning holati": "deal_status_name",
    "To'lov qilingan sana": "payment_date",
    "Jarima summasi": "penalty_amount",
}

COLUMN_HINTS: dict[str, list[str]] = {
    "Buyurtmachi": [
        "customer",
        "buyer",
        "client",
        "zakaz",
        "companyname",
        "company_name",
        "customername",
        "customer_name",
        "customer.title",
    ],
    "Portal": ["source", "portal", "site", "host"],
    "Savdo turi": [
        "procedure",
        "proc",
        "trade_type",
        "type_name",
        "offer_type",
        "typeoffer",
        "auction_type",
        "platform_display",
    ],
    "Lot raqami": ["lot", "lotnumber", "lot_number", "lot_display_no", "display_no", "order.lot_number"],
    "Tovar/xizmatning kategoriyasi": [
        "category",
        "category_name",
        "classifier_category",
        "classifier.category",
        "category.title",
        "category.name",
        "companytnvedname",
    ],
    "Tovar/xizmatning nomi": [
        "product",
        "product_name",
        "productname",
        "name",
        "title",
        "classifier",
        "classifier.title",
        "classifier.title_uz",
    ],
    "Tovar/xizmatning texnik parametri": [
        "condition",
        "description",
        "desc",
        "properties",
        "property",
        "classifier_properties",
        "product_properties",
        "criteria",
        "parameter",
        "param",
        "technical",
        "spec",
        "option",
        "field",
    ],
    "Boshlang'ich summa": ["start", "starting", "startprice", "start_price", "startingprice", "total_sum", "totalprice"],
    "Lot bosilgan/E'lon joylashtirilgan sana": [
        "begin",
        "startdate",
        "start_date",
        "publicated",
        "published",
        "created_at",
        "statusdate",
        "public_discussion_begin_date",
        "lot_start_date",
    ],
    "Shartnoma sanasi": ["deal_date", "dealtime", "deal_time", "contractdate", "contract_date", "created_at", "enddate"],
    "Shartnoma raqami": ["contractnumber", "contract_number", "number", "contract.no", "contract"],
    "Yetqazib beruvchi": ["provider", "producer", "supplier", "seller", "producername", "provider_name", "producer.title"],
    "Yetqazib beruvchi STIR raqami": ["provider_inn", "producer_tin", "producertin", "producer.tin", "supplier_tin"],
    "Miqdori": ["amount", "quantity", "number_purchased", "position_count", "productquantity", "maxquantity"],
    "O'lchov birligi": ["measure", "unit", "unit_name", "measurename", "o'lchov"],
    "Valyuta (UZS,USD,EURO,GBP,RUB)": ["currency", "currency_name", "purchase_currency", "valyuta"],
    "Shartnoma summasi": [
        "deal_cost",
        "contractamount",
        "contract_amount",
        "price",
        "total_price",
        "totalprice",
        "total_offer_price",
        "totalcost",
        "deal_cost",
    ],
    "Shartnomaning holati": ["status", "status_name", "statusname", "deal_status", "kazna_status", "state"],
    "Buyurtmachi hududi": ["customer_region_name", "customer_region", "buyer_region", "region_name"],
    "Yetkazib beruvchi hududi": ["provider_region_name", "provider_region", "seller_region", "region_name"],
    "Buyurtmachi turi": ["customer_type_name", "customer_type", "buyer_type", "type_name"],
    "Ishtirokchilar soni": ["participants_count", "participant_count", "pcp_count", "part_count"],
    "Takliflar soni": ["offer_count", "bids_count", "bid_count"],
    "Kazna yaratilgan sana": ["kazna_created_date", "kazna_created_at", "kazna_date"],
    "Kazna holati": ["kazna_status", "kazna_status_name"],
    "Kazna holati ID": ["kazna_status_id"],
    "Kazna to'lov holati": ["kazna_payment_status"],
    "Shartnoma holati tafsiloti": ["deal_contract_status_name", "contract_status_name"],
    "Shartnoma kazna holati ID": ["deal_contract_kazna_status_id"],
    "Shartnoma kazna holati": ["deal_contract_kazna_status_name"],
    "Shartnoma fayl nomi": ["contract_file_name", "contractfilename"],
    "Shartnoma fayl yo'li": ["contract_file_path", "contractfilepath", "contract_file"],
    "Qo'shimcha bayonnoma fayl nomi": ["additional_protocol_file_name", "additionalprotocolfilename"],
    "Qo'shimcha bayonnoma fayl yo'li": ["additional_protocol_file_path", "additionalprotocolfilepath", "additional_protocol_file"],
    "Savdo ID": ["trade_id", "deal_id", "id"],
    "To'lov qilingan sana": ["payment_date", "paid_date", "paymentdate", "pay_date", "paidat", "paid_at"],
    "Jarima summasi": ["penalty", "fine", "jarima", "penalty_amount", "fine_amount"],
}

SENSITIVE_HEADERS = {
    "authorization",
    "cookie",
    "set-cookie",
    "x-csrf-token",
    "x-xsrf-token",
    "proxy-authorization",
}

PROCUREMENT_HOST_KEYWORDS = (
    "uzex.uz",
    "ebirja.uz",
    "cooperation.uz",
    "xt-xarid.uz",
)

BINARY_RESOURCE_TYPES = {
    "image",
    "font",
    "media",
    "websocket",
    "eventsource",
}

PAGE_ASSET_RESOURCE_TYPES = {
    "document",
    "script",
    "stylesheet",
}

IGNORED_FIELD_PATHS = {
    "height",
    "width",
    "lastModified",
    "prefix",
    "aliases",
    "icons",
    "statusCode",
    "error",
    "errors",
}

INTERESTING_CONTENT_TYPES = (
    "application/json",
    "text/json",
    "application/problem+json",
)

INTERESTING_URL_KEYWORDS = (
    "api",
    "rpc",
    "json",
    "lot",
    "lots",
    "deal",
    "deals",
    "contract",
    "common",
    "search",
    "auction",
    "bid",
    "offer",
    "catalog",
    "product",
    "classifier",
    "criteria",
    "tender",
    "selection",
    "procedure",
    "reduction",
)

MULTILANG_KEYS = (
    "uz",
    "title_uz",
    "name_uz",
    "value_uz",
    "cyrl",
    "title_uzk",
    "ru",
    "title_ru",
    "en",
    "title_en",
    "title",
    "name",
    "value",
)


@dataclass
class Candidate:
    score: float
    column: str
    db_column: str
    field_path: str
    sample_value: str
    endpoint_url: str
    endpoint_method: str
    row_path: str
    reason: str


@dataclass
class EndpointFinding:
    url: str
    method: str
    status: int | None
    content_type: str
    post_data: str | None
    row_sets: list[dict[str, Any]] = field(default_factory=list)


def clean_text(value: Any) -> str:
    if value is None:
        return ""
    text = str(value).replace("\x00", "").replace("\u00a0", " ").strip()
    text = re.sub(r"[\r\n\t]+", " ", text)
    return " ".join(text.split())


def pick_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, dict):
        for key in MULTILANG_KEYS:
            current = value.get(key)
            text = pick_text(current) if isinstance(current, (dict, list)) else clean_text(current)
            if text:
                return text
        for current in value.values():
            text = pick_text(current)
            if text:
                return text
        return ""
    if isinstance(value, list):
        parts = [pick_text(item) for item in value[:5]]
        return ", ".join(part for part in parts if part)
    return clean_text(value)


def normalize_key(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", value.lower())


def normalize_path(value: str) -> str:
    return re.sub(r"[^a-z0-9_.]+", "_", value.lower()).strip("_")


def is_json_content_type(content_type: str) -> bool:
    lowered = content_type.lower()
    return any(item in lowered for item in INTERESTING_CONTENT_TYPES)


def is_interesting_response(
    url: str,
    content_type: str,
    resource_type: str,
    method: str,
    *,
    capture_all_get: bool,
) -> bool:
    lowered_url = url.lower()
    host = urlparse(url).netloc.lower()
    if not any(keyword in host for keyword in PROCUREMENT_HOST_KEYWORDS):
        return False
    if capture_all_get and method.upper() == "GET" and resource_type not in BINARY_RESOURCE_TYPES:
        return True
    return (
        resource_type in {"xhr", "fetch"}
        or is_json_content_type(content_type)
        or any(keyword in lowered_url for keyword in INTERESTING_URL_KEYWORDS)
    )


def sanitize_headers(headers: dict[str, str]) -> dict[str, str]:
    output: dict[str, str] = {}
    for key, value in headers.items():
        output[key] = "<redacted>" if key.lower() in SENSITIVE_HEADERS else value
    return output


def safe_filename(url: str) -> str:
    parsed = urlparse(url)
    path = parsed.path.strip("/").replace("/", "_") or "home"
    query = re.sub(r"[^A-Za-z0-9]+", "_", parsed.query).strip("_")
    suffix = f"_{query}" if query else ""
    return f"{parsed.netloc}_{path}{suffix}"


def page_output_paths(output_dir: Path, page_url: str) -> tuple[str, Path, Path, Path]:
    file_prefix = safe_filename(page_url)
    return (
        file_prefix,
        output_dir / f"{file_prefix}_network.json",
        output_dir / f"{file_prefix}_column_report.json",
        output_dir / f"{file_prefix}_column_report.md",
    )


def unique_preserve(values: list[str]) -> list[str]:
    seen: set[str] = set()
    output: list[str] = []
    for value in values:
        key = value.strip().rstrip("/")
        if not key or key in seen:
            continue
        seen.add(key)
        output.append(value)
    return output


def select_targets(targets: list[str], urls: list[str]) -> list[str]:
    if urls:
        return unique_preserve(urls)
    if not targets or "all" in targets:
        return unique_preserve(DEFAULT_TARGET_URLS)

    selected: list[str] = []
    for target in targets:
        if target not in TARGET_GROUPS:
            raise ValueError(f"Unknown target group: {target}. Known: all, {', '.join(TARGET_GROUPS)}")
        selected.extend(TARGET_GROUPS[target])
    return unique_preserve(selected)


def try_parse_json(text: str | None) -> Any:
    if not text:
        return None
    stripped = text.strip()
    if not stripped or stripped[0] not in "[{":
        return None
    try:
        return json.loads(stripped)
    except Exception:
        return None


def describe_shape(value: Any) -> str:
    if isinstance(value, dict):
        keys = ", ".join(sorted(str(key) for key in value.keys())[:20])
        return f"dict({keys})"
    if isinstance(value, list):
        if value and isinstance(value[0], dict):
            keys = ", ".join(sorted(str(key) for key in value[0].keys())[:20])
            return f"list[{len(value)}] dict({keys})"
        return f"list[{len(value)}]"
    return type(value).__name__


def property_pairs_text(items: Any) -> str:
    if not isinstance(items, list):
        return ""
    pairs: list[str] = []
    seen: set[str] = set()
    for item in items:
        if not isinstance(item, dict):
            continue
        label = (
            pick_text(item.get("prop_name"))
            or pick_text(item.get("property_name"))
            or pick_text(item.get("title"))
            or pick_text(item.get("title_uz"))
            or pick_text(item.get("name"))
        )
        value = (
            pick_text(item.get("val_name"))
            or pick_text(item.get("option"))
            or pick_text(item.get("option_uz"))
            or pick_text(item.get("value"))
            or pick_text(item.get("field_value"))
            or pick_text(item.get("value_name"))
        )
        if not value and item.get("val_numb") not in {None, ""}:
            value = pick_text(item.get("val_numb"))
        if not label or not value:
            continue
        text = f"{label}: {value}"
        key = text.lower()
        if key in seen:
            continue
        seen.add(key)
        pairs.append(text)
    return " | ".join(pairs)


def flatten_row(value: Any, prefix: str = "") -> dict[str, str]:
    fields: dict[str, str] = {}

    if isinstance(value, dict):
        picked = pick_text(value)
        if picked and any(key in value for key in MULTILANG_KEYS):
            fields[prefix or "value"] = picked
            return fields

        for key, current in value.items():
            path = f"{prefix}.{key}" if prefix else str(key)
            if isinstance(current, dict):
                fields.update(flatten_row(current, path))
            elif isinstance(current, list):
                properties = property_pairs_text(current)
                if properties:
                    fields[path] = properties
                if current and isinstance(current[0], dict):
                    fields.update(flatten_row(current[0], f"{path}[0]"))
                else:
                    text = pick_text(current)
                    if text:
                        fields[path] = text
            else:
                text = pick_text(current)
                if text:
                    fields[path] = text
    else:
        text = pick_text(value)
        if text:
            fields[prefix or "value"] = text

    return fields


def find_row_sets(value: Any, path: str = "$") -> list[tuple[str, list[dict[str, Any]]]]:
    row_sets: list[tuple[str, list[dict[str, Any]]]] = []
    if isinstance(value, list):
        rows = [item for item in value if isinstance(item, dict)]
        if rows:
            row_sets.append((path, rows))
        return row_sets

    if isinstance(value, dict):
        for key, current in value.items():
            child_path = f"{path}.{key}"
            if isinstance(current, list):
                rows = [item for item in current if isinstance(item, dict)]
                if rows:
                    row_sets.append((child_path, rows))
                for index, item in enumerate(rows[:3]):
                    row_sets.extend(find_row_sets(item, f"{child_path}[{index}]"))
            elif isinstance(current, dict):
                row_sets.extend(find_row_sets(current, child_path))
    return row_sets


def looks_numeric(value: str) -> bool:
    text = clean_text(value).replace(" ", "").replace(",", ".")
    try:
        float(text)
        return True
    except Exception:
        return False


def looks_date(value: str) -> bool:
    text = clean_text(value)
    return bool(re.search(r"\b20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}", text) or re.search(r"\d{1,2}[-/.]\d{1,2}[-/.]20\d{2}", text))


def score_candidate(column: str, field_path: str, value: str) -> tuple[float, str]:
    if field_path in IGNORED_FIELD_PATHS:
        return 0.0, ""

    normalized_field = normalize_path(field_path)
    compact_field = normalize_key(field_path)
    normalized_value = clean_text(value).lower()
    hints = COLUMN_HINTS[column]

    if column == "Shartnoma raqami" and any(part in compact_field for part in ["numberpurchased", "positioncount"]):
        return 0.0, ""
    if column == "O'lchov birligi" and any(part in compact_field for part in ["unitprice", "totalprice", "offerprice"]):
        return 0.0, ""
    if column == "Tovar/xizmatning texnik parametri" and compact_field in {"id", "code", "status", "statusid"}:
        return 0.0, ""

    score = 0.0
    reasons: list[str] = []

    for hint in hints:
        compact_hint = normalize_key(hint)
        normalized_hint = normalize_path(hint)
        if compact_hint and compact_hint in compact_field:
            score += 10.0
            reasons.append(f"path~{hint}")
        elif normalized_hint and normalized_hint in normalized_field:
            score += 6.0
            reasons.append(f"pathpart~{hint}")

    if score > 0 and column in {"Miqdori", "Boshlang'ich summa", "Shartnoma summasi", "Jarima summasi"} and looks_numeric(value):
        score += 2.0
        reasons.append("numeric")

    if score > 0 and column in {"Lot bosilgan/E'lon joylashtirilgan sana", "Shartnoma sanasi", "To'lov qilingan sana"} and looks_date(value):
        score += 2.0
        reasons.append("date")

    if column == "Valyuta (UZS,USD,EURO,GBP,RUB)" and re.search(r"\b(UZS|USD|EUR|EURO|GBP|RUB)\b", normalized_value, re.I):
        score += 5.0
        reasons.append("currency_value")

    if score > 0 and column == "Tovar/xizmatning texnik parametri" and any(
        word in normalized_value
        for word in ["o'lchov", "unit", "measure", "diametr", "material", "rang", "description", "tavsif"]
    ):
        score += 3.0
        reasons.append("parameter_value")

    return score, ", ".join(reasons)


def add_candidates_from_row(
    *,
    candidates: dict[str, list[Candidate]],
    row: dict[str, Any],
    row_path: str,
    endpoint_url: str,
    endpoint_method: str,
) -> None:
    fields = flatten_row(row)
    for field_path, value in fields.items():
        sample_value = clean_text(value)
        if not sample_value:
            continue
        if len(sample_value) > 500:
            sample_value = f"{sample_value[:500]}..."
        for column in UZBEK_COLUMNS:
            score, reason = score_candidate(column, field_path, sample_value)
            if score < 5:
                continue
            candidates[column].append(
                Candidate(
                    score=score,
                    column=column,
                    db_column=COLUMN_DB_MAP[column],
                    field_path=field_path,
                    sample_value=sample_value,
                    endpoint_url=endpoint_url,
                    endpoint_method=endpoint_method,
                    row_path=row_path,
                    reason=reason,
                )
            )


def dedupe_candidates(candidates: list[Candidate], limit: int) -> list[Candidate]:
    best: dict[tuple[str, str, str], Candidate] = {}
    for candidate in candidates:
        key = (candidate.endpoint_url, candidate.row_path, candidate.field_path)
        existing = best.get(key)
        if existing is None or candidate.score > existing.score:
            best[key] = candidate
    return sorted(best.values(), key=lambda item: (-item.score, item.endpoint_url, item.field_path))[:limit]


def analyze_network_logs(network_logs: list[dict[str, Any]], candidate_limit: int) -> dict[str, Any]:
    candidates: dict[str, list[Candidate]] = defaultdict(list)
    endpoints: list[EndpointFinding] = []

    for item in network_logs:
        endpoint_url = item.get("url") or ""
        host = urlparse(endpoint_url).netloc.lower()
        if not any(keyword in host for keyword in PROCUREMENT_HOST_KEYWORDS):
            continue
        obj = try_parse_json(item.get("response_preview"))
        if obj is None:
            continue

        finding = EndpointFinding(
            url=endpoint_url,
            method=item.get("method") or "GET",
            status=item.get("status"),
            content_type=item.get("content_type") or "",
            post_data=item.get("post_data"),
        )

        row_sets = find_row_sets(obj)
        if not row_sets and isinstance(obj, dict):
            row_sets = [("$", [obj])]

        for row_path, rows in row_sets:
            samples = rows[:3]
            finding.row_sets.append(
                {
                    "row_path": row_path,
                    "row_count": len(rows),
                    "shape": describe_shape(rows[0]) if rows else "empty",
                    "sample_keys": sorted(str(key) for key in rows[0].keys())[:80] if rows else [],
                }
            )
            for row in samples:
                add_candidates_from_row(
                    candidates=candidates,
                    row=row,
                    row_path=row_path,
                    endpoint_url=finding.url,
                    endpoint_method=finding.method,
                )

        endpoints.append(finding)

    column_report: dict[str, Any] = {}
    for column in UZBEK_COLUMNS:
        top = dedupe_candidates(candidates.get(column, []), candidate_limit)
        column_report[column] = {
            "db_column": COLUMN_DB_MAP[column],
            "candidate_count": len(candidates.get(column, [])),
            "top_candidates": [candidate.__dict__ for candidate in top],
        }

    return {
        "columns": column_report,
        "endpoints": [
            {
                "url": endpoint.url,
                "method": endpoint.method,
                "status": endpoint.status,
                "content_type": endpoint.content_type,
                "post_data": endpoint.post_data,
                "row_sets": endpoint.row_sets,
            }
            for endpoint in endpoints
        ],
    }


def markdown_for_report(page_url: str, report: dict[str, Any]) -> str:
    lines = [
        f"# Deep Column Audit",
        "",
        f"URL: `{page_url}`",
        "",
        "## Column Candidates",
        "",
    ]
    for column in UZBEK_COLUMNS:
        info = report["columns"][column]
        lines.append(f"### {column} -> `{info['db_column']}`")
        top = info["top_candidates"]
        if not top:
            lines.append("- Topilmadi")
            lines.append("")
            continue
        for candidate in top[:5]:
            sample = clean_text(candidate.get("sample_value"))
            if len(sample) > 160:
                sample = f"{sample[:160]}..."
            method = candidate.get("endpoint_method") or candidate.get("method") or "GET"
            endpoint_url = candidate.get("endpoint_url") or ""
            lines.append(
                "- "
                f"`{candidate.get('field_path', '')}` score={candidate.get('score', '')} "
                f"reason={candidate.get('reason', '')} sample={sample} "
                f"endpoint={method} {endpoint_url}"
            )
        lines.append("")

    lines.append("## JSON Endpoints")
    lines.append("")
    for endpoint in report["endpoints"]:
        lines.append(f"- `{endpoint['method']}` {endpoint['url']} status={endpoint['status']}")
        for row_set in endpoint["row_sets"][:5]:
            lines.append(f"  - rows `{row_set['row_path']}` count={row_set['row_count']} shape={row_set['shape']}")
    lines.append("")
    return "\n".join(lines)


async def build_response_preview(
    response,
    content_type: str,
    *,
    json_limit: int,
    text_limit: int,
    capture_asset_bodies: bool,
) -> tuple[str | None, bool, int | None]:
    try:
        resource_type = response.request.resource_type
        method = response.request.method.upper()
        if (
            not capture_asset_bodies
            and method == "GET"
            and resource_type in PAGE_ASSET_RESOURCE_TYPES
            and not is_json_content_type(content_type)
        ):
            length = response.headers.get("content-length")
            response_length = int(length) if length and length.isdigit() else None
            return f"<body skipped for {resource_type} asset>", False, response_length

        if is_json_content_type(content_type) or content_type.lower().startswith("text/") or "javascript" in content_type.lower():
            text = await response.text()
            limit = json_limit if is_json_content_type(content_type) else text_limit
            return text[:limit], len(text) > limit, len(text)
        body = await response.body()
        return f"<binary response: {len(body)} bytes>", False, len(body)
    except Exception as exc:
        return f"Could not read body: {exc}", False, None


async def auto_interact(page, scroll_steps: int, wait_ms: int) -> None:
    for _ in range(max(0, scroll_steps)):
        await page.mouse.wheel(0, 900)
        await page.wait_for_timeout(wait_ms)
    await page.mouse.wheel(0, -2000)
    await page.wait_for_timeout(wait_ms)


async def launch_browser(playwright, *, headless: bool, browser_channel: str | None):
    attempts: list[dict[str, str]] = []
    if browser_channel:
        attempts.append({"channel": browser_channel})
    else:
        attempts.extend([{}, {"channel": "msedge"}, {"channel": "chrome"}])

    last_error: Exception | None = None
    for params in attempts:
        try:
            return await playwright.chromium.launch(headless=headless, **params)
        except Exception as exc:
            last_error = exc

    raise RuntimeError(
        "Playwright browser ishga tushmadi. Chromium install qiling: "
        ".\\.venv\\Scripts\\python.exe -m playwright install chromium "
        "yoki mavjud browser bilan ishlating: --browser-channel msedge"
    ) from last_error


async def audit_page(
    page_url: str,
    *,
    output_dir: Path,
    manual: bool,
    headless: bool,
    browser_channel: str | None,
    startup_wait_seconds: int,
    auto_wait_seconds: int,
    goto_timeout_seconds: int,
    goto_wait_until: str,
    response_preview_limit: int,
    json_response_limit: int,
    text_response_limit: int,
    capture_asset_bodies: bool,
    capture_all_get: bool,
    candidate_limit: int,
    scroll_steps: int,
) -> dict[str, Any]:
    if async_playwright is None:
        raise RuntimeError("Playwright kerak: pip install playwright && python -m playwright install chromium")

    print(f"\n==> {page_url}")
    network_logs: list[dict[str, Any]] = []
    request_failures: list[dict[str, Any]] = []
    page_errors: list[str] = []
    file_prefix = safe_filename(page_url)

    async with async_playwright() as p:
        browser = await launch_browser(p, headless=headless, browser_channel=browser_channel)
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 Chrome/120 Safari/537.36"
            ),
            ignore_https_errors=True,
            locale="uz-UZ",
        )
        page = await context.new_page()

        async def on_response(response):
            request = response.request
            content_type = response.headers.get("content-type", "")
            if not is_interesting_response(
                response.url,
                content_type,
                request.resource_type,
                request.method,
                capture_all_get=capture_all_get,
            ):
                return
            preview, truncated, response_length = await build_response_preview(
                response,
                content_type,
                json_limit=json_response_limit,
                text_limit=text_response_limit,
                capture_asset_bodies=capture_asset_bodies,
            )

            item = {
                "url": response.url,
                "method": request.method,
                "resource_type": request.resource_type,
                "status": response.status,
                "content_type": content_type,
                "request_headers": sanitize_headers(await request.all_headers()),
                "response_headers": sanitize_headers(response.headers),
                "post_data": request.post_data,
                "response_preview": preview,
                "response_truncated": truncated,
                "response_length": response_length,
            }
            network_logs.append(item)
            if is_json_content_type(content_type) or item["method"] == "GET":
                suffix = " truncated" if truncated else ""
                print(f"  CAPTURE {item['method']} {item['status']} {item['url']}{suffix}")

        def on_request_failed(request):
            failure = request.failure
            if callable(failure):
                failure = failure()
            request_failures.append(
                {
                    "url": request.url,
                    "method": request.method,
                    "resource_type": request.resource_type,
                    "failure": str(failure) if failure is not None else None,
                }
            )

        def on_page_error(error):
            page_errors.append(str(error))

        page.on("response", on_response)
        page.on("requestfailed", on_request_failed)
        page.on("pageerror", on_page_error)

        error_message: str | None = None
        title = ""
        final_url = page_url
        try:
            try:
                await page.goto(
                    page_url,
                    timeout=max(1, goto_timeout_seconds) * 1000,
                    wait_until=goto_wait_until,
                )
            except Exception as exc:
                error_message = f"goto warning: {exc}"
                print(f"  GOTO WARNING: {exc}")
                print("  Sahifa to'liq yuklanmasa ham capture/manual bosqichga o'tamiz.")

            await page.wait_for_timeout(startup_wait_seconds * 1000)
            await auto_interact(page, scroll_steps=scroll_steps, wait_ms=500)

            if manual:
                print("Brauzer ichida filter, pagination, detail, download tugmalarini bosib chiqing.")
                await asyncio.to_thread(input, "Tugatgach ENTER bosing: ")
            else:
                await page.wait_for_timeout(auto_wait_seconds * 1000)

            final_url = page.url
            title = await page.title()
            try:
                await page.screenshot(path=str(output_dir / f"{file_prefix}.png"), full_page=True)
            except Exception:
                pass
        except Exception as exc:
            error_message = str(exc)
            print(f"  ERROR: {exc}")
        finally:
            try:
                html = await page.content()
                (output_dir / f"{file_prefix}.html").write_text(html, encoding="utf-8")
            except Exception:
                pass
            await context.close()
            await browser.close()

    (output_dir / f"{file_prefix}_network.json").write_text(
        json.dumps(network_logs, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    report = analyze_network_logs(network_logs, candidate_limit=candidate_limit)
    report["requested_url"] = page_url
    report["final_url"] = final_url
    report["title"] = title
    report["network_entry_count"] = len(network_logs)
    report["request_failures"] = request_failures
    report["page_errors"] = page_errors
    report["error"] = error_message

    (output_dir / f"{file_prefix}_column_report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    (output_dir / f"{file_prefix}_column_report.md").write_text(
        markdown_for_report(page_url, report),
        encoding="utf-8",
    )

    print(f"  saved {file_prefix}_network.json")
    print(f"  saved {file_prefix}_column_report.json")
    return report


def load_network_reports(input_network_dir: Path, candidate_limit: int) -> dict[str, dict[str, Any]]:
    reports: dict[str, dict[str, Any]] = {}
    for path in sorted(input_network_dir.glob("*_network.json")):
        try:
            logs = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            print(f"skip {path}: {exc}")
            continue
        if not isinstance(logs, list):
            continue
        report = analyze_network_logs(logs, candidate_limit=candidate_limit)
        report["requested_url"] = path.name.removesuffix("_network.json")
        report["network_entry_count"] = len(logs)
        reports[path.stem.removesuffix("_network")] = report
    return reports


def load_existing_page_report(output_dir: Path, page_url: str, candidate_limit: int) -> dict[str, Any] | None:
    file_prefix, network_path, report_path, markdown_path = page_output_paths(output_dir, page_url)

    if report_path.exists():
        try:
            report = json.loads(report_path.read_text(encoding="utf-8"))
        except Exception as exc:
            print(f"  existing report unreadable, recapturing {file_prefix}: {exc}")
            return None
        if isinstance(report, dict) and "columns" in report:
            return report

    if not network_path.exists():
        return None

    try:
        logs = json.loads(network_path.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"  existing network unreadable, recapturing {file_prefix}: {exc}")
        return None
    if not isinstance(logs, list):
        return None

    report = analyze_network_logs(logs, candidate_limit=candidate_limit)
    report["requested_url"] = page_url
    report["network_entry_count"] = len(logs)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    markdown_path.write_text(markdown_for_report(page_url, report), encoding="utf-8")
    return report


def write_summary(output_dir: Path, reports: dict[str, dict[str, Any]]) -> None:
    lines = [
        "# Deep Column Audit Summary",
        "",
        "Bu report Uzbekcha export ustunlari uchun topilgan API field candidate'larini jamlaydi.",
        "",
    ]

    for name, report in reports.items():
        lines.append(f"## {name}")
        lines.append("")
        lines.append(f"- URL: `{report.get('requested_url', '')}`")
        lines.append(f"- Network entries: `{report.get('network_entry_count', 0)}`")
        lines.append("")
        lines.append("| Uzbek ustun | DB ustun | Top field | Sample |")
        lines.append("|---|---|---|---|")
        for column in UZBEK_COLUMNS:
            info = report["columns"][column]
            top = info["top_candidates"][0] if info["top_candidates"] else None
            if top:
                sample = clean_text(top["sample_value"])
                if len(sample) > 90:
                    sample = f"{sample[:90]}..."
                lines.append(f"| {column} | `{info['db_column']}` | `{top['field_path']}` | {sample} |")
            else:
                lines.append(f"| {column} | `{info['db_column']}` | topilmadi |  |")
        lines.append("")

    (output_dir / "deep_column_audit_summary.md").write_text("\n".join(lines), encoding="utf-8")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Deep sequential scraper for tender portal column-field discovery.",
    )
    parser.add_argument("urls", nargs="*", help="Exact URLs. If omitted, target groups are used.")
    parser.add_argument(
        "--target",
        action="append",
        choices=["all", *TARGET_GROUPS.keys()],
        default=[],
        help="Target group to audit. Can be repeated. Default: all.",
    )
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--manual", action="store_true", help="Wait for ENTER on each page after you interact manually.")
    parser.add_argument("--headless", action="store_true", help="Run Chromium headless.")
    parser.add_argument(
        "--browser-channel",
        choices=["chrome", "msedge", "chrome-beta", "msedge-beta", "msedge-dev"],
        help="Use an installed browser channel instead of Playwright's bundled Chromium.",
    )
    parser.add_argument("--startup-wait-seconds", type=int, default=8)
    parser.add_argument("--auto-wait-seconds", type=int, default=18)
    parser.add_argument(
        "--goto-timeout-seconds",
        type=int,
        default=45,
        help="How long to wait for initial navigation before continuing anyway.",
    )
    parser.add_argument(
        "--goto-wait-until",
        choices=["commit", "domcontentloaded", "load", "networkidle"],
        default="domcontentloaded",
        help="Playwright page.goto wait condition.",
    )
    parser.add_argument("--scroll-steps", type=int, default=3)
    parser.add_argument(
        "--response-preview-limit",
        type=int,
        default=200_000,
        help="Deprecated alias kept for compatibility; JSON/text limits below are used.",
    )
    parser.add_argument(
        "--json-response-limit",
        type=int,
        default=5_000_000,
        help="Maximum JSON response characters stored in *_network.json.",
    )
    parser.add_argument(
        "--text-response-limit",
        type=int,
        default=500_000,
        help="Maximum text/HTML/JS response characters stored in *_network.json.",
    )
    parser.add_argument(
        "--no-capture-all-get",
        dest="capture_all_get",
        action="store_false",
        default=True,
        help="Disable broad GET capture and keep only xhr/fetch/json/keyword requests.",
    )
    parser.add_argument(
        "--capture-asset-bodies",
        action="store_true",
        help="Also store body text for document/script/stylesheet GET assets. Slower and larger.",
    )
    parser.add_argument(
        "--skip-existing",
        action="store_true",
        help="Skip URLs that already have *_column_report.json or *_network.json in output-dir.",
    )
    parser.add_argument("--candidate-limit", type=int, default=8)
    parser.add_argument(
        "--input-network-dir",
        type=Path,
        help="Analyze existing *_network.json files instead of opening browser.",
    )
    return parser.parse_args()


async def main() -> None:
    args = parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)

    if args.input_network_dir:
        reports = load_network_reports(args.input_network_dir, candidate_limit=args.candidate_limit)
        write_summary(args.output_dir, reports)
        print(f"Summary: {args.output_dir / 'deep_column_audit_summary.md'}")
        return

    targets = select_targets(args.target, args.urls)
    print("Targets:")
    for index, target in enumerate(targets, start=1):
        print(f"{index}. {target}")

    reports: dict[str, dict[str, Any]] = {}
    for url in targets:
        if args.skip_existing:
            existing_report = load_existing_page_report(args.output_dir, url, candidate_limit=args.candidate_limit)
            if existing_report is not None:
                print(f"\nSKIP existing: {url}")
                reports[safe_filename(url)] = existing_report
                continue

        report = await audit_page(
            url,
            output_dir=args.output_dir,
            manual=args.manual,
            headless=args.headless,
            browser_channel=args.browser_channel,
            startup_wait_seconds=args.startup_wait_seconds,
            auto_wait_seconds=args.auto_wait_seconds,
            goto_timeout_seconds=args.goto_timeout_seconds,
            goto_wait_until=args.goto_wait_until,
            response_preview_limit=args.response_preview_limit,
            json_response_limit=args.json_response_limit,
            text_response_limit=args.text_response_limit,
            capture_asset_bodies=args.capture_asset_bodies,
            capture_all_get=args.capture_all_get,
            candidate_limit=args.candidate_limit,
            scroll_steps=args.scroll_steps,
        )
        reports[safe_filename(url)] = report

    write_summary(args.output_dir, reports)
    print(f"\nSummary: {args.output_dir / 'deep_column_audit_summary.md'}")


if __name__ == "__main__":
    asyncio.run(main())
