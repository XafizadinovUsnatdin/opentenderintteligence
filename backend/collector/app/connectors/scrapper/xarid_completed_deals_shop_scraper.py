from __future__ import annotations

import argparse
import asyncio
import json
import re
from pathlib import Path
from typing import Any
from bs4 import BeautifulSoup

try:
    from playwright.async_api import async_playwright
except ImportError:  # pragma: no cover - runtime dependency message is clearer.
    async_playwright = None

from ...schemas import Evidence


SHOP_URL = "https://xarid.uzex.uz/completed-deals/shop/shop"
NATIONAL_URL = "https://xarid.uzex.uz/completed-deals/shop/national"
AUCTION_URL = "https://xarid.uzex.uz/completed-deals/auction"
DEFAULT_OUTPUT_DIR = Path("shop_shop_audit_output")


def safe_filename(url: str) -> str:
    url = url.rstrip("/")
    parsed = re.sub(r"^https?://", "", url)
    return re.sub(r"[^A-Za-z0-9._-]+", "_", parsed)


def clean_text(value: Any) -> str:
    if value is None:
        return ""
    text = str(value).replace("\x00", "").replace("\u00a0", " ").strip()
    return " ".join(text.split())


def normalize_label(text: str) -> str:
    normalized = clean_text(text).lower()
    return (
        normalized.replace("’", "'")
        .replace("‘", "'")
        .replace("`", "'")
        .replace("ʻ", "'")
        .rstrip(":")
    )


def parse_float(value: Any) -> float | None:
    text = clean_text(value)
    if not text:
        return None
    try:
        return float(text.replace(" ", "").replace(",", ""))
    except Exception:
        return None


def parse_int(value: Any) -> int | None:
    text = clean_text(value)
    if not text:
        return None
    try:
        return int(float(text.replace(" ", "").replace(",", "")))
    except Exception:
        return None


def row_to_evidence(
    row: dict[str, Any],
    *,
    source_name: str | None = None,
    source_type: str | None = None,
    source_url: str | None = None,
) -> Evidence:
    deal_cost = parse_float(row.get("deal_cost"))
    amount = parse_float(row.get("amount"))

    raw_text = "\n".join(
        [
            f"Lot raqami: {clean_text(row.get('lot_display_no'))}",
            f"Shartnoma tuzilgan sana: {clean_text(row.get('deal_date'))}",
            f"Kontrakt raqami: {clean_text(row.get('contract_number'))}",
            f"Shartnoma summasi: {clean_text(row.get('deal_cost'))}",
            f"Tovar toifasi: {clean_text(row.get('category_name'))}",
            f"Tovar: {clean_text(row.get('product_name'))}",
            f"Buyurtmachi: {clean_text(row.get('customer_name'))}",
            f"Buyurtmachi STIRi: {clean_text(row.get('customer_inn'))}",
            f"Soni: {clean_text(row.get('amount'))}",
            f"Berilgan takliflar soni: {clean_text(row.get('participants_count'))}",
            f"Buyurtmachining hududi: {clean_text(row.get('region'))}",
            f"G'olib: {clean_text(row.get('provider_name'))}",
            f"G'olib STIRi: {clean_text(row.get('provider_inn'))}",
            f"Ijrochi hududi: {clean_text(row.get('provider_region_name'))}",
            f"Tovarning xususiyatlari: {clean_text(row.get('condition'))}",
            f"Shartnoma turi: {clean_text(row.get('procedure_type'))}",
            f"Bitim xolati: {clean_text(row.get('deal_status_name'))}",
            f"G'aznachilikka to'lov: {clean_text(row.get('payment_status'))}",
            f"G'aznachilik holati ID: {clean_text(row.get('status_code'))}",
        ]
    )

    return Evidence(
        source_name=clean_text(row.get("source_name")) or source_name or "xarid.uzex.uz",
        source_type=clean_text(row.get("source_type")) or source_type or "government_completed_deals_shop",
        source_url=clean_text(row.get("source_url")) or source_url or SHOP_URL,
        lot_id=clean_text(row.get("lot_id")) or clean_text(row.get("lot_display_no")) or None,
        lot_display_no=clean_text(row.get("lot_display_no")) or None,
        product_name=clean_text(row.get("product_name")) or None,
        category_name=clean_text(row.get("category_name")) or None,
        condition=clean_text(row.get("condition")) or None,
        amount=amount,
        deal_cost=deal_cost,
        unit_price=(round(deal_cost / amount, 2) if deal_cost is not None and amount and amount > 0 else None),
        currency=clean_text(row.get("currency")) or "UZS",
        region=clean_text(row.get("region")) or None,
        provider_name=clean_text(row.get("provider_name")) or None,
        deal_date=clean_text(row.get("deal_date")) or None,
        deal_status_name=clean_text(row.get("deal_status_name")) or None,
        payment_status=clean_text(row.get("payment_status")) or None,
        raw_payload=row,
        raw_text=raw_text,
        participants_count=parse_int(row.get("participants_count")),
        customer_name=clean_text(row.get("customer_name")) or None,
        customer_inn=clean_text(row.get("customer_inn")) or None,
        provider_inn=clean_text(row.get("provider_inn")) or None,
        start_cost=parse_float(row.get("start_cost")),
        contract_number=clean_text(row.get("contract_number")) or None,
        procedure_type=clean_text(row.get("procedure_type")) or None,
        status_code=clean_text(row.get("status_code")) or None,
        begin_date=clean_text(row.get("registration_date")) or None,
        measure=clean_text(row.get("measure")) or None,
    )


def parse_api_rows(payload: Any) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return [row for row in payload if isinstance(row, dict)]

    if isinstance(payload, dict):
        for key in ("data", "rows", "result"):
            value = payload.get(key)
            if isinstance(value, list):
                return [row for row in value if isinstance(row, dict)]
            if isinstance(value, dict):
                nested = parse_api_rows(value)
                if nested:
                    return nested

        # Some endpoints return {"result": {"data": [...]}}
        nested_result = payload.get("result")
        if isinstance(nested_result, dict):
            nested = parse_api_rows(nested_result)
            if nested:
                return nested

    return []


DETAIL_FIELD_MAP: dict[str, tuple[str, Any]] = {
    "shartnoma tuzilgan sana": ("deal_date", clean_text),
    "kontrakt raqami": ("contract_number", clean_text),
    "shartnoma summasi": ("deal_cost", parse_float),
    "tovar toifasi": ("category_name", clean_text),
    "tovar": ("product_name", clean_text),
    "tovar nomi": ("product_name", clean_text),
    "buyurtmachi": ("customer_name", clean_text),
    "buyurtmachi stiri": ("customer_inn", clean_text),
    "soni": ("amount", parse_float),
    "tovar soni": ("amount", parse_float),
    "o'lchov birligi": ("measure", clean_text),
    "berilgan takliflar soni": ("participants_count", parse_int),
    "buyurtmachining hududi": ("region", clean_text),
    "g'olib": ("provider_name", clean_text),
    "g'olib stiri": ("provider_inn", clean_text),
    "ijrochi hududi": ("provider_region_name", clean_text),
    "texnik parametrlar": ("condition", clean_text),
    "xususiyatlar": ("condition", clean_text),
    "shartnoma turi": ("procedure_type", clean_text),
    "bitim xolati": ("deal_status_name", clean_text),
    "g'aznachilikda shartnomaning holati": ("kazna_contract_status", clean_text),
    "ro'yxatdan o'tish sanasi": ("registration_date", clean_text),
    "g'aznachilikka to'lov": ("payment_status", clean_text),
    "ishlab chiqarilgan mamlakat": ("country_of_origin", clean_text),
    "tovar birligining narxi": ("unit_price", parse_float),
}


API_FIELD_MAP: dict[str, str] = {
    "lot_id": "lot_id",
    "lot_display_no": "lot_display_no",
    "product_name": "product_name",
    "category_name": "category_name",
    "condition": "condition",
    "amount": "amount",
    "measure": "measure",
    "deal_cost": "deal_cost",
    "deal_date": "deal_date",
    "deal_status_name": "deal_status_name",
    "customer_name": "customer_name",
    "customer_inn": "customer_inn",
    "customer_region_name": "region",
    "provider_name": "provider_name",
    "provider_inn": "provider_inn",
    "provider_region_name": "provider_region_name",
    "type_name": "procedure_type",
    "kazna_payment_status": "payment_status",
    "kazna_status_id": "status_code",
    "kazna_created_date": "kazna_created_date",
    "pcp_count": "participants_count",
}


def parse_detail_blocks(body_text: str) -> list[dict[str, Any]]:
    lines = [line.strip() for line in body_text.splitlines() if clean_text(line)]
    blocks: list[list[str]] = []
    current: list[str] = []

    def is_lot_header(index: int) -> bool:
        if index + 1 >= len(lines):
            return False
        return normalize_label(lines[index]) == "lot raqami" and re.search(r"\d", lines[index + 1]) is not None

    for index, line in enumerate(lines):
        if is_lot_header(index):
            if current:
                blocks.append(current)
            current = [line]
            continue

        if current:
            current.append(line)

    if current:
        blocks.append(current)

    rows: list[dict[str, Any]] = []

    for block in blocks:
        if len(block) < 2:
            continue

        row: dict[str, Any] = {
            "lot_display_no": clean_text(block[1]),
        }
        index = 2

        while index < len(block):
            label = normalize_label(block[index])
            if label not in DETAIL_FIELD_MAP:
                index += 1
                continue

            field_name, converter = DETAIL_FIELD_MAP[label]
            index += 1
            value_parts: list[str] = []

            while index < len(block):
                candidate = block[index]
                candidate_label = normalize_label(candidate)

                if candidate_label in DETAIL_FIELD_MAP:
                    break
                if candidate_label == "lot raqami":
                    break
                if candidate_label and candidate_label.endswith(":") and candidate_label[:-1] in DETAIL_FIELD_MAP:
                    break
                if candidate_label in {"tovarning xususiyatlari"}:
                    index += 1
                    continue

                value_parts.append(candidate)
                index += 1

            raw_value = " ".join(part for part in value_parts if clean_text(part)).strip()
            row[field_name] = converter(raw_value) if raw_value else None

        rows.append(row)

    return rows


def merge_rows(api_rows: list[dict[str, Any]], detail_rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    api_by_lot = {
        clean_text(row.get("lot_display_no")): row
        for row in api_rows
        if clean_text(row.get("lot_display_no"))
    }
    detail_by_lot = {
        clean_text(row.get("lot_display_no")): row
        for row in detail_rows
        if clean_text(row.get("lot_display_no"))
    }

    merged: list[dict[str, Any]] = []
    ordered_lots = list(api_by_lot.keys())
    for lot in detail_by_lot:
        if lot not in api_by_lot:
            ordered_lots.append(lot)

    for lot in ordered_lots:
        api_row = api_by_lot.get(lot, {})
        detail_row = detail_by_lot.get(lot, {})
        combined: dict[str, Any] = {
            "lot_display_no": lot or clean_text(api_row.get("lot_display_no")) or clean_text(detail_row.get("lot_display_no")),
            "source_name": "xarid.uzex.uz",
            "source_type": "government_completed_deals_shop",
            "source_url": SHOP_URL,
            "currency": "UZS",
        }

        for api_key, final_key in API_FIELD_MAP.items():
            value = api_row.get(api_key)
            if final_key == "status_code":
                value = str(value) if value is not None else None
            if final_key == "participants_count":
                value = parse_int(value)
            combined[final_key] = value if value not in {"", None} else combined.get(final_key)

        for key, value in detail_row.items():
            if key == "lot_display_no":
                continue
            if value in {"", None}:
                continue
            # DOM detail is only used to fill gaps or add extra site-only fields.
            combined.setdefault(key, value)
            if combined.get(key) in {None, ""}:
                combined[key] = value

        if combined.get("deal_cost") is None and combined.get("deal_cost") != 0:
            combined["deal_cost"] = parse_float(detail_row.get("deal_cost"))
        if combined.get("amount") is None and combined.get("amount") != 0:
            combined["amount"] = parse_float(detail_row.get("amount"))
        if combined.get("participants_count") is None:
            combined["participants_count"] = parse_int(detail_row.get("participants_count"))

        deal_cost = parse_float(combined.get("deal_cost"))
        amount = parse_float(combined.get("amount"))
        if deal_cost is not None:
            combined["deal_cost"] = deal_cost
        if amount is not None:
            combined["amount"] = amount
        if deal_cost is not None and amount and amount > 0:
            combined["unit_price"] = round(deal_cost / amount, 2)
        else:
            combined["unit_price"] = None

        merged.append(combined)

    return merged


def build_field_origin_report(api_rows: list[dict[str, Any]], detail_rows: list[dict[str, Any]]) -> dict[str, Any]:
    api_keys = set()
    for row in api_rows:
        api_keys.update(key for key, value in row.items() if clean_text(value))

    detail_keys = set()
    for row in detail_rows:
        detail_keys.update(key for key, value in row.items() if clean_text(value))

    final_fields = {
        "lot_id",
        "lot_display_no",
        "product_name",
        "category_name",
        "condition",
        "amount",
        "deal_cost",
        "unit_price",
        "currency",
        "region",
        "provider_name",
        "deal_date",
        "deal_status_name",
        "payment_status",
        "customer_name",
        "customer_inn",
        "provider_inn",
        "participants_count",
        "procedure_type",
        "contract_number",
        "status_code",
        "kazna_created_date",
        "registration_date",
        "measure",
        "country_of_origin",
    }

    api_final_fields = {final for api_key, final in API_FIELD_MAP.items() if api_key in api_keys}
    detail_final_fields = {field for field, _ in DETAIL_FIELD_MAP.values() if field in detail_keys}

    return {
        "api_keys": sorted(api_keys),
        "detail_keys": sorted(detail_keys),
        "final_fields_in_api": sorted(api_final_fields),
        "final_fields_in_detail": sorted(detail_final_fields),
        "final_fields_missing_both": sorted(final_fields - api_final_fields - detail_final_fields),
        "final_fields_only_api": sorted(api_final_fields - detail_final_fields),
        "final_fields_only_detail": sorted(detail_final_fields - api_final_fields),
        "final_fields_in_both": sorted(api_final_fields & detail_final_fields),
    }


async def audit_page(
    page_url: str,
    *,
    output_dir: Path,
    headless: bool,
) -> dict[str, Any]:
    if async_playwright is None:
        raise RuntimeError(
            "playwright o'rnatilmagan. O'rnatish: `pip install playwright` "
            "va keyin `python -m playwright install chromium`."
        )

    api_payloads: list[Any] = []
    response_tasks: list[asyncio.Task[Any]] = []
    body_text = ""
    final_url = page_url
    title = ""

    async def capture_response(response) -> None:
        if "/Common/GetCompletedDeals" not in response.url:
            return
        try:
            api_payloads.append(await response.json())
        except Exception:
            return

    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=headless)
        context = await browser.new_context(viewport={"width": 1600, "height": 1200})
        page = await context.new_page()

        def on_response(response) -> None:
            if "/Common/GetCompletedDeals" in response.url:
                response_tasks.append(asyncio.create_task(capture_response(response)))

        page.on("response", on_response)
        await page.goto(page_url, wait_until="networkidle", timeout=120_000)
        await page.wait_for_timeout(1500)

        for _ in range(25):
            load_more = page.get_by_role("button", name=re.compile(r"Yana yuklash", re.I))
            try:
                if await load_more.count() == 0:
                    break
                button = load_more.first
                if not await button.is_visible():
                    break
                before = await page.locator("body").inner_text()
                await button.click()
                await page.wait_for_timeout(1500)
                try:
                    await page.wait_for_load_state("networkidle", timeout=5000)
                except Exception:
                    pass
                after = await page.locator("body").inner_text()
                if after == before:
                    break
            except Exception:
                break

        final_url = page.url
        title = await page.title()
        # DOM extraction for auction modals
        auction_modal_texts = ""
        if "/auction" in final_url:
            # Remove any modal backdrops/overlays that block clicks
            await page.evaluate("""
                document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                document.querySelectorAll('.modal.show').forEach(el => {
                    el.style.display = 'none';
                    el.classList.remove('show');
                });
                document.body.classList.remove('modal-open');
                document.body.style.overflow = '';
            """)
            await page.wait_for_timeout(500)

            # Expand all accordions using JS click to bypass any overlay issues
            headers = await page.locator("mat-expansion-panel-header").all()
            for header in headers:
                try:
                    await header.evaluate("el => el.click()")
                    await page.wait_for_timeout(150)
                except Exception:
                    pass
            await page.wait_for_timeout(500)

            # Remove backdrops again in case accordion opening triggered one
            await page.evaluate("""
                document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                document.querySelectorAll('.modal.show').forEach(el => {
                    el.style.display = 'none';
                    el.classList.remove('show');
                });
                document.body.classList.remove('modal-open');
                document.body.style.overflow = '';
            """)
            await page.wait_for_timeout(300)

            # Find and click eye buttons
            buttons = await page.locator("button.btn.btn-info").all()
            for btn in buttons:
                try:
                    is_visible = await btn.is_visible()
                    # Try JS click even if not "visible" to bypass overlay
                    await btn.evaluate("el => el.click()")
                    await page.wait_for_timeout(1000)

                    modal = page.locator("div.modal-content").last
                    if await modal.is_visible():
                        modal_html = await modal.inner_html()
                        soup = BeautifulSoup(modal_html, "html.parser")

                        lot_no_match = re.search(r'Lot raqami\s*(\d+)', soup.get_text())
                        if lot_no_match:
                            lot_no = lot_no_match.group(1)
                            table = soup.find("table")
                            if table:
                                ths = [th.get_text(strip=True) for th in table.find_all("th")]
                                trs = table.find_all("tr")[1:]
                                for row in trs:
                                    tds = [td.get_text(separator=" ", strip=True) for td in row.find_all("td")]
                                    auction_modal_texts += f"\nLot raqami\n{lot_no}\n"
                                    for h, c in zip(ths, tds):
                                        auction_modal_texts += f"{h}\n{c}\n"

                        # Close modal
                        close_btn = page.locator("button.close").last
                        try:
                            await close_btn.evaluate("el => el.click()")
                        except Exception:
                            await page.keyboard.press("Escape")
                        await page.wait_for_timeout(400)

                        # Clean up backdrop after close
                        await page.evaluate("""
                            document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                            document.body.classList.remove('modal-open');
                            document.body.style.overflow = '';
                        """)
                        await page.wait_for_timeout(200)
                except Exception:
                    pass



        html_content = await page.content()
        body_text = BeautifulSoup(html_content, "html.parser").get_text(separator="\n", strip=True)
        body_text += "\n" + auction_modal_texts


        if response_tasks:
            await asyncio.gather(*response_tasks, return_exceptions=True)

        await browser.close()

    api_rows: list[dict[str, Any]] = []
    for payload in api_payloads:
        api_rows.extend(parse_api_rows(payload))

    detail_rows = parse_detail_blocks(body_text)
    merged_rows = merge_rows(api_rows, detail_rows)

    report = {
        "source_url": page_url,
        "final_url": final_url,
        "title": title,
        "api_row_count": len(api_rows),
        "detail_row_count": len(detail_rows),
        "merged_row_count": len(merged_rows),
        "api_rows": api_rows,
        "detail_rows": detail_rows,
        "merged_rows": merged_rows,
        "field_origin_report": build_field_origin_report(api_rows, detail_rows),
    }

    output_dir.mkdir(parents=True, exist_ok=True)
    prefix = safe_filename(page_url)
    (output_dir / f"{prefix}_audit.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    (output_dir / f"{prefix}_body.txt").write_text(body_text, encoding="utf-8")

    summary_lines = [
        "# Xarid Completed Deals Shop Audit",
        "",
        f"- URL: `{page_url}`",
        f"- Final URL: `{final_url}`",
        f"- API rows: `{len(api_rows)}`",
        f"- Detail blocks: `{len(detail_rows)}`",
        f"- Merged rows: `{len(merged_rows)}`",
        "",
        "## Final fields by origin",
        "",
        f"- API only: `{', '.join(report['field_origin_report']['final_fields_only_api']) or 'none'}`",
        f"- DOM only: `{', '.join(report['field_origin_report']['final_fields_only_detail']) or 'none'}`",
        f"- Both: `{', '.join(report['field_origin_report']['final_fields_in_both']) or 'none'}`",
        f"- Missing both: `{', '.join(report['field_origin_report']['final_fields_missing_both']) or 'none'}`",
    ]
    (output_dir / f"{prefix}_summary.md").write_text("\n".join(summary_lines), encoding="utf-8")

    return report


def build_default_output_dir(page_url: str) -> Path:
    if page_url.rstrip("/").endswith("/auction"):
        suffix = "auction"
    elif page_url.rstrip("/").endswith("/national"):
        suffix = "national"
    else:
        suffix = "shop"
    return Path(f"shop_{suffix}_audit_output")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Xarid uzex completed-deals shop sahifasi uchun API + DOM audit."
    )
    parser.add_argument("--url", default=SHOP_URL, help="Audit qilinadigan sahifa URL'i.")
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR, help="Natija saqlanadigan papka.")
    parser.add_argument("--headed", action="store_true", help="Brauzerni ko'rinadigan rejimda ishga tushiradi.")
    return parser.parse_args()


async def main_async() -> None:
    args = parse_args()
    report = await audit_page(args.url, output_dir=args.output_dir, headless=not args.headed)
    print(json.dumps(
        {
            "source_url": report["source_url"],
            "output_dir": str(args.output_dir),
            "api_row_count": report["api_row_count"],
            "detail_row_count": report["detail_row_count"],
            "merged_row_count": report["merged_row_count"],
            "final_fields_only_api": report["field_origin_report"]["final_fields_only_api"],
            "final_fields_only_detail": report["field_origin_report"]["final_fields_only_detail"],
            "final_fields_in_both": report["field_origin_report"]["final_fields_in_both"],
            "final_fields_missing_both": report["field_origin_report"]["final_fields_missing_both"],
        },
        ensure_ascii=False,
        indent=2,
    ))


def main() -> None:
    asyncio.run(main_async())


if __name__ == "__main__":
    main()
