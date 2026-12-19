from __future__ import annotations

import asyncio
from typing import Any

import httpx

from app.connectors.common import build_raw_text, maybe_float, maybe_int, pick_text
from app.schemas import Evidence


class NewXaridPublicConnector:
    API_BASE = "https://xarid-api-auction.uzex.uz"
    SOURCE_NAME = "new-xarid.uzex.uz/completed-deals"
    SOURCE_TYPE = "new_xarid_completed_deals"
    SOURCE_URL = "https://new-xarid.uzex.uz/"
    HEADERS = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
        "Origin": "https://new-xarid.uzex.uz",
        "Referer": "https://new-xarid.uzex.uz/",
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 Chrome/120 Safari/537.36"
        ),
    }

    async def fetch_page(
        self,
        client: httpx.AsyncClient,
        *,
        page_index: int,
        page_size: int,
    ) -> tuple[list[Evidence], bool]:
        from_row = page_index * page_size + 1
        to_row = (page_index + 1) * page_size
        response = await client.post(
            f"{self.API_BASE}/Common/GetCompletedDeals",
            json={"from": from_row, "to": to_row},
            headers=self.HEADERS,
            timeout=60,
        )
        response.raise_for_status()
        rows = response.json()
        if not isinstance(rows, list):
            rows = []

        # Fetch products for each deal in parallel
        product_semaphore = asyncio.Semaphore(2)

        async def fetch_products(row: dict[str, Any]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
            lot_id = row.get("lot_id")
            if not lot_id:
                return row, []
            try:
                async with product_semaphore:
                    res = await client.get(
                        f"{self.API_BASE}/Common/GetLot/{lot_id}",
                        headers=self.HEADERS,
                        timeout=30,
                    )
                    if res.status_code == 200:
                        data = res.json()
                        if isinstance(data, dict):
                            products = data.get("js_details") or []
                            conditions = data.get("js_conditions") or []
                            country_name = data.get("country_name")
                            for p in products:
                                p["_js_conditions"] = conditions
                                p["_country_name"] = country_name
                            return row, products
                return row, []
            except Exception:
                return row, []

        # Bulk check db for existing lots
        lot_ids = [str(r.get("lot_id")) for r in rows if isinstance(r, dict) and r.get("lot_id")]
        existing_statuses = {}
        if hasattr(self, "repository") and self.repository and lot_ids:
            existing_statuses = await asyncio.to_thread(
                self.repository.get_existing_lots_status,
                self.SOURCE_NAME,
                lot_ids
            )

        from app.connectors.common import should_query_detail_api

        rows_to_query = []
        for r in rows:
            if not isinstance(r, dict):
                continue
            lot_id = str(r.get("lot_id") or "")
            if not lot_id:
                rows_to_query.append(r)
                continue

            existing = existing_statuses.get(lot_id)
            if not existing:
                rows_to_query.append(r)
                continue

            if should_query_detail_api(existing, r.get("deal_date"), r.get("lot_end_date")):
                rows_to_query.append(r)

        skipped_count = len(rows) - len(rows_to_query)
        if skipped_count > 0:
            import logging
            logging.getLogger("tenderai.full_collector").info(
                "new_xarid_public connector (%s): skipped querying details for %d completed/active lots already in DB",
                self.SOURCE_NAME, skipped_count
            )

        product_results = await asyncio.gather(
            *(fetch_products(row) for row in rows_to_query)
        )

        evidences: list[Evidence] = []
        for row, products in product_results:
            if products:
                for product in products:
                    evidences.extend(self.build_evidence_from_product(row, product))
            else:
                evidences.append(self.build_evidence(row))

        return evidences, len(rows) >= page_size

    def _format_product_condition(self, product: dict[str, Any]) -> str | None:
        parts: list[str] = []
        description = pick_text(product.get("description"))
        if description:
            parts.append(description)
        props: list[dict[str, Any]] = product.get("js_properties") or []
        for prop in props:
            name = pick_text(prop.get("property_name"))
            val = pick_text(prop.get("user_value"))
            if name and val:
                parts.append(f"{name}: {val}")
        country = pick_text(product.get("_country_name"))
        if country:
            parts.append(f"Ishlab chiqarilgan mamlakat: {country}")
            
        conditions = product.get("_js_conditions") or []
        for cond in conditions:
            c_name = pick_text(cond.get("condition_name"))
            if c_name:
                parts.append(c_name)
                
        return "; ".join(parts) if parts else None

    def _get_measure_from_product(self, product: dict[str, Any]) -> str | None:
        props: list[dict[str, Any]] = product.get("js_properties") or []
        for prop in props:
            name = (pick_text(prop.get("property_name")) or "").lower()
            if "единица" in name or "o'lchov" in name or "olchov" in name:
                return pick_text(prop.get("user_value"))
        return None

    def build_evidence_from_product(self, row: dict[str, Any], product: dict[str, Any]) -> list[Evidence]:
        deal_cost = maybe_float(row.get("deal_cost"))
        start_cost = maybe_float(row.get("start_cost"))
        participants_count = maybe_int(row.get("pcp_count"))
        category_name = pick_text(row.get("category_name"))
        procedure_type = pick_text(row.get("type_name")) or "completed-deals"
        deal_status_name = pick_text(row.get("kazna_status"))
        payment_status = pick_text(row.get("kazna_payment_status"))
        provider_name = pick_text(row.get("provider_name"))
        customer_name = pick_text(row.get("customer_name"))
        customer_inn = pick_text(row.get("customer_inn"))
        provider_inn = pick_text(row.get("provider_inn"))
        deal_date = pick_text(row.get("deal_date"))
        begin_date = pick_text(row.get("lot_start_date"))
        end_date = pick_text(row.get("lot_end_date"))
        status_code = pick_text(row.get("kazna_status_id"))

        product_name = pick_text(product.get("product_name")) or pick_text(row.get("category_name"))
        amount = maybe_float(product.get("quantity"))
        unit_price = maybe_float(product.get("price"))
        currency = pick_text(product.get("currency_name")) or pick_text(row.get("currency_name")) or "UZS"
        condition = self._format_product_condition(product)
        measure = self._get_measure_from_product(product)

        if unit_price is None and deal_cost is not None and amount and amount > 0:
            unit_price = deal_cost / amount

        raw_text = build_raw_text(
            [
                ("Manba", self.SOURCE_NAME),
                ("Lot raqami", row.get("lot_display_no")),
                ("Mahsulot", product_name),
                ("Kategoriya", category_name),
                ("Savdo turi", procedure_type),
                ("Tovarning xususiyatlari", condition),
                ("Miqdor", amount),
                ("O'lchov birligi", measure),
                ("Boshlang'ich narx", start_cost),
                ("Umumiy bitim summasi", deal_cost),
                ("Bitta dona narxi", unit_price),
                ("Ishlab chiqarilgan mamlakat", pick_text(product.get("country_name"))),
                ("Ishtirokchilar soni", participants_count),
                ("Hudud", pick_text(row.get("customer_region"))),
                ("Yetkazib beruvchi", provider_name),
                ("Bitim sanasi", deal_date),
                ("Bitim holati", deal_status_name),
                ("To'lov holati", payment_status),
                ("Kazna holati ID", status_code),
            ]
        )

        enriched_deal = {**row, "_product": product}

        return [Evidence(
            source_name=self.SOURCE_NAME,
            source_type=self.SOURCE_TYPE,
            source_url=self.SOURCE_URL,
            lot_id=str(row.get("lot_id") or row.get("deal_id") or row.get("lot_display_no") or ""),
            lot_display_no=pick_text(row.get("lot_display_no")) or None,
            product_name=product_name,
            category_name=category_name,
            condition=condition,
            procedure_type=procedure_type,
            amount=amount,
            measure=measure,
            deal_cost=deal_cost,
            unit_price=unit_price,
            currency=currency,
            region=pick_text(row.get("customer_region")) or None,
            provider_name=provider_name,
            deal_date=deal_date,
            begin_date=begin_date,
            end_date=end_date,
            deal_status_name=deal_status_name,
            payment_status=payment_status,
            raw_payload=enriched_deal,
            raw_text=raw_text,
            customer_name=customer_name,
            customer_inn=customer_inn,
            provider_inn=provider_inn,
            participants_count=participants_count,
            start_cost=start_cost,
            contract_number=str(row.get("deal_id")) if row.get("deal_id") is not None else None,
            status_code=status_code,
        )]

    def build_evidence(self, row: dict[str, Any]) -> Evidence:
        raw_text = build_raw_text(
            [
                ("Manba", self.SOURCE_NAME),
                ("Lot", row.get("lot_display_no")),
                ("Kategoriya", row.get("category_name")),
                ("Boshlang'ich narx", row.get("start_cost")),
                ("Bitim narxi", row.get("deal_cost")),
                ("Buyurtmachi", row.get("customer_name")),
                ("Buyurtmachi STIR", row.get("customer_inn")),
                ("Yetkazib beruvchi", row.get("provider_name")),
                ("Yetkazib beruvchi STIR", row.get("provider_inn")),
                ("Boshlanish", row.get("lot_start_date")),
                ("Tugash", row.get("lot_end_date")),
                ("Bitim sanasi", row.get("deal_date")),
                ("Kazna holati", row.get("kazna_status")),
                ("To'lov holati", row.get("kazna_payment_status")),
            ]
        )
        return Evidence(
            source_name=self.SOURCE_NAME,
            source_type=self.SOURCE_TYPE,
            source_url=self.SOURCE_URL,
            lot_id=str(row.get("lot_id") or row.get("deal_id") or row.get("lot_display_no") or ""),
            lot_display_no=pick_text(row.get("lot_display_no")) or None,
            product_name=pick_text(row.get("category_name")) or pick_text(row.get("lot_display_no")) or None,
            category_name=pick_text(row.get("category_name")) or None,
            condition=None,
            amount=None,
            deal_cost=maybe_float(row.get("deal_cost")),
            unit_price=None,
            currency=pick_text(row.get("currency_name")) or "UZS",
            region=pick_text(row.get("customer_region")) or None,
            provider_name=pick_text(row.get("provider_name")) or None,
            deal_date=pick_text(row.get("deal_date")) or None,
            deal_status_name=pick_text(row.get("kazna_status")) or None,
            payment_status=pick_text(row.get("kazna_payment_status")) or None,
            raw_payload=row,
            raw_text=raw_text,
            participants_count=maybe_int(row.get("pcp_count")),
            customer_name=pick_text(row.get("customer_name")) or None,
            customer_inn=pick_text(row.get("customer_inn")) or None,
            provider_inn=pick_text(row.get("provider_inn")) or None,
            start_cost=maybe_float(row.get("start_cost")),
            contract_file_path=None,
            additional_protocol_file_path=None,
            procedure_type="completed-deals",
            contract_number=str(row.get("deal_id")) if row.get("deal_id") is not None else None,
            begin_date=pick_text(row.get("lot_start_date")) or None,
            end_date=pick_text(row.get("lot_end_date")) or None,
            address=None,
            district=None,
            country=None,
            measure=None,
            manufacturer_country=None,
            status_code=pick_text(row.get("kazna_status_id")) or None,
        )
