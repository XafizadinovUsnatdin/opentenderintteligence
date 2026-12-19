from __future__ import annotations

import re
from datetime import datetime, timezone, timedelta
from typing import Any, Iterable

def parse_iso_datetime_utc(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        value = str(value).strip()
        if value.endswith("Z"):
            value = value[:-1] + "+00:00"
        
        if "T" in value:
            dt = datetime.fromisoformat(value)
        else:
            dt = datetime.strptime(value[:10], "%Y-%m-%d")
            
        if dt.tzinfo is not None:
            return dt.astimezone(timezone.utc).replace(tzinfo=None)
        else:
            return dt
    except Exception:
        return None


def should_query_detail_api(
    existing_record: dict[str, Any] | None,
    api_deal_date: str | None,
    api_end_date: str | None,
) -> bool:
    if not existing_record:
        return True
        
    db_deal_date = existing_record.get("deal_date")
    db_end_date = existing_record.get("end_date")
    db_updated_at = existing_record.get("updated_at")
    
    final_date_str = api_end_date or api_deal_date or db_end_date or db_deal_date
    final_time = parse_iso_datetime_utc(final_date_str)
    if not final_time:
        return False
        
    updated_time = parse_iso_datetime_utc(db_updated_at) or datetime.min
    now = datetime.utcnow()
    
    if now < final_time:
        return False
        
    target_time = final_time + timedelta(minutes=30)
    if updated_time >= target_time:
        return False
        
    if now < target_time:
        return False
        
    return True



MULTILANG_KEYS = (
    "uz",
    "cyrl",
    "ru",
    "en",
    "title_uz",
    "title_uzk",
    "title_ru",
    "title_en",
    "title",
    "name",
    "value",
)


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
            current = clean_text(value.get(key))
            if current:
                return current
        for current in value.values():
            text = pick_text(current)
            if text:
                return text
        return ""
    if isinstance(value, (list, tuple, set)):
        items = [pick_text(item) for item in value]
        return join_non_empty(items, sep=", ")
    return clean_text(value)


def maybe_int(value: Any) -> int | None:
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return int(value)
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    text = clean_text(value)
    if not text:
        return None
    try:
        return int(float(text.replace(",", ".")))
    except Exception:
        return None


def maybe_float(value: Any) -> float | None:
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return float(int(value))
    if isinstance(value, (int, float)):
        return float(value)
    text = clean_text(value)
    if not text:
        return None
    normalized = text.replace(" ", "").replace("\u202f", "").replace(",", ".")
    try:
        return float(normalized)
    except Exception:
        return None


def join_non_empty(values: Iterable[Any], *, sep: str = " | ") -> str:
    parts = [clean_text(value) for value in values if clean_text(value)]
    return sep.join(parts)


def build_raw_text(pairs: Iterable[tuple[str, Any]]) -> str:
    lines: list[str] = []
    for label, value in pairs:
        text = pick_text(value)
        if text:
            lines.append(f"{label}: {text}")
    return "\n".join(lines)


def pick_region_name(value: Any) -> str | None:
    text = pick_text(value)
    return text or None


def area_path_to_text(area_path: Any) -> str | None:
    if not isinstance(area_path, list):
        return None
    values = [pick_text(item.get("name") if isinstance(item, dict) else item) for item in area_path]
    text = join_non_empty(values, sep=", ")
    return text or None
