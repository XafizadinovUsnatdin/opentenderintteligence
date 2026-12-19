from __future__ import annotations

import asyncio
import ssl
from datetime import datetime, timedelta
from typing import Any

import httpx

from app.schemas import Evidence
from app.services.env_config import env_int


class EtenderUzexConnector:
    source_name = "etender.uzex.uz"
    source_type = "government_etender_deals"

    API_BASE = "https://apietender.uzex.uz/api"
    SUCCESS_DEAL_STATUSES = {"Ғолиб томонидан қабул қилинган (Амалга ошган)", "Бажарилган"}
    SUCCESS_PAYMENT_STATUSES = {"Qabul qilingan", "Оплачен"}

    HEADERS = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
        "Origin": "https://etender.uzex.uz",
        "Referer": "https://etender.uzex.uz/deals-list",
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 Chrome/120 Safari/537.36"
        ),
    }

    def _safe_json_list(self, response: httpx.Response, *, context: str) -> list[dict[str, Any]]:
        try:
            data = response.json()
        except Exception:
            print(f"{context} invalid JSON:", response.status_code, response.text[:300])
            return []

        return data if isinstance(data, list) else []

    @staticmethod
    def _get_request_timeout_seconds() -> int:
        return env_int("ETENDER_REQUEST_TIMEOUT_SECONDS", 60)

    @staticmethod
    def _get_request_retries() -> int:
        return env_int("ETENDER_REQUEST_RETRIES", 3)

    @staticmethod
    def _get_retry_delay_seconds() -> int:
        return env_int("ETENDER_REQUEST_RETRY_DELAY_SECONDS", 2)

    async def _request_json_list(
        self,
        client: httpx.AsyncClient,
        *,
        method: str,
        url: str,
        context: str,
        json_payload: dict[str, Any] | None = None,
        timeout_seconds: int | None = None,
    ) -> list[dict[str, Any]]:
        retries = max(1, self._get_request_retries())
        timeout_value = timeout_seconds or self._get_request_timeout_seconds()
        retry_delay = max(0, self._get_retry_delay_seconds())
        retryable_status_codes = {429, 500, 502, 503, 504}

        for attempt in range(1, retries + 1):
            try:
                response = await client.request(
                    method,
                    url,
                    headers=self.HEADERS,
                    json=json_payload,
                    timeout=timeout_value,
                )
                if response.status_code != 200:
                    if response.status_code in retryable_status_codes and attempt < retries:
                        print(
                            f"{context} HTTP {response.status_code}, retry {attempt}/{retries}:",
                            response.text[:500],
                        )
                        await asyncio.sleep(retry_delay * attempt)
                        continue
                    print(f"{context} failed:", response.status_code, response.text[:500])
                    return []
                return self._safe_json_list(response, context=context)
            except (httpx.TimeoutException, httpx.RequestError, ssl.SSLError) as exc:
                if attempt >= retries:
                    print(f"{context} failed after {retries} attempts:", str(exc)[:300])
                    return []
                print(f"{context} timeout/network error, retry {attempt}/{retries}:", str(exc)[:300])
                await asyncio.sleep(retry_delay * attempt)

        return []

    async def search(
        self,
        query: str,
        period_months: int = 12,
        page_size: int = 20,
        max_pages: int = 3,
    ) -> list[Evidence]:
        all_deals: list[dict[str, Any]] = []

        async with httpx.AsyncClient(follow_redirects=True) as client:
            for page in range(max_pages):
                from_row = page * page_size + 1
                to_row = (page + 1) * page_size

                deals = await self._get_deals_list(
                    client=client,
                    keyword=query,
                    from_row=from_row,
                    to_row=to_row,
                )

                if not deals:
                    break

                all_deals.extend(deals)
                await asyncio.sleep(0.2)

        evidences = [
            self._build_evidence(deal)
            for deal in all_deals
        ]

        evidences = self._filter_by_period(
            evidences=evidences,
            period_months=period_months,
        )

        return evidences

    async def _get_deals_list(
        self,
        client: httpx.AsyncClient,
        keyword: str | None,
        from_row: int,
        to_row: int,
    ) -> list[dict[str, Any]]:
        payload: dict[str, Any] = {
            "From": from_row,
            "To": to_row,
            "currencyId": None,
            "System_Id": 0,
        }

        if keyword:
            payload["Keyword"] = keyword

        summary_deals = await self._request_json_list(
            client,
            method="POST",
            url=f"{self.API_BASE}/common/DealsList",
            context="Etender DealsList",
            json_payload=payload,
            timeout_seconds=self._get_request_timeout_seconds(),
        )

        import json
        async def enrich(deal: dict[str, Any]) -> list[dict[str, Any]]:
            trade_id = deal.get("trade_id")
            if not trade_id:
                return [deal]
            url = f"{self.API_BASE}/common/GetTrade/{trade_id}/0"
            try:
                response = await client.get(url, headers=self.HEADERS, timeout=self._get_request_timeout_seconds())
                if response.status_code != 200:
                    return [deal]
                details = response.json()
            except Exception:
                return [deal]

            products = []
            products_str = details.get("products") or details.get("budget_products")
            if products_str and isinstance(products_str, str):
                try:
                    products = json.loads(products_str)
                except Exception:
                    pass
            elif products_str and isinstance(products_str, list):
                products = products_str

            js_fields = details.get("js_fields")
            lot_info_lines = []
            if js_fields and isinstance(js_fields, list):
                for f in js_fields:
                    label = (f.get("label") or "").strip()
                    desc = (f.get("description") or "").strip()
                    if label or desc:
                        lot_info_lines.append(f"Talab: {label}\nTa'rif: {desc}")
            lot_info_text = "\n\n".join(lot_info_lines)

            lot_extras = {
                "advance_payment_perc": details.get("advance_payment_perc"),
                "term_payment_days": details.get("term_payment_days"),
                "payment_type_name": details.get("payment_type_name"),
                "type_name": details.get("type_name"),
                "start_date": details.get("start_date"),
                "end_date": details.get("end_date"),
                "lot_information": lot_info_text,
            }

            if not products:
                deal.update(lot_extras)
                return [deal]

            enriched = []
            for p in products:
                sub_deal = dict(deal)
                sub_deal.update(lot_extras)
                sub_deal["_product"] = p
                enriched.append(sub_deal)
            return enriched

        if not summary_deals:
            return []

        from app.connectors.common import should_query_detail_api

        trade_ids = [str(d.get("trade_id")) for d in summary_deals if d.get("trade_id")]
        existing_statuses = {}
        if hasattr(self, "repository") and self.repository and trade_ids:
            existing_statuses = await asyncio.to_thread(
                self.repository.get_existing_lots_status,
                self.source_name,
                trade_ids
            )

        deals_to_query = []
        for deal in summary_deals:
            trade_id = str(deal.get("trade_id") or "")
            if not trade_id:
                deals_to_query.append(deal)
                continue

            existing = existing_statuses.get(trade_id)
            if not existing:
                deals_to_query.append(deal)
                continue

            if should_query_detail_api(existing, deal.get("deal_date"), None):
                deals_to_query.append(deal)

        skipped_count = len(summary_deals) - len(deals_to_query)
        if skipped_count > 0:
            import logging
            logging.getLogger("tenderai.full_collector").info(
                "etender connector (%s): skipped querying details for %d completed/active lots already in DB",
                self.source_name, skipped_count
            )

        tasks = [enrich(d) for d in deals_to_query]
        results = await asyncio.gather(*tasks)
        return [item for sublist in results for item in sublist]

    async def get_deals_page(
        self,
        client: httpx.AsyncClient,
        keyword: str | None,
        from_row: int,
        to_row: int,
    ) -> list[dict[str, Any]]:
        return await self._get_deals_list(
            client=client,
            keyword=keyword,
            from_row=from_row,
            to_row=to_row,
        )

    def _build_source_url(self, deal: dict[str, Any]) -> str:
        """
        Hozircha deals-list sahifasiga display_no bilan link beramiz.
        Agar aniq detail route topilsa, shu joyni keyin almashtiramiz.
        """
        display_no = deal.get("display_no")
        trade_id = deal.get("trade_id")

        base_url = "https://etender.uzex.uz/deals-list"

        if trade_id:
            return f"{base_url}?trade_id={trade_id}"

        if display_no:
            return f"{base_url}?display_no={display_no}"

        return base_url

    def _build_evidence(self, deal: dict[str, Any]) -> Evidence:
        deal_cost = deal.get("deal_cost")
        unit_price = None
        amount = None
        measure = None
        product_name = deal.get("category_name") or deal.get("display_no")
        category_name = deal.get("category_name")
        product_code = None
        delivery_term = None
        guarantee_term = None
        month_name = None
        condition_text = None

        p = deal.get("_product")
        if p:
            product_name = p.get("Product_Name") or product_name
            category_name = p.get("Category_Name") or category_name
            amount = p.get("Quantity")
            unit_price = p.get("Price") or p.get("Price_Per_Unit")
            deal_cost = p.get("Cost") or deal_cost
            delivery_term = p.get("Delivery_Term")
            guarantee_term = p.get("Guarantee_Term")
            product_code = p.get("Product_Code")
            month_name = p.get("Month_Name")

            js_props = p.get("Js_Properties")
            props_list = []
            if js_props and isinstance(js_props, list):
                for prop in js_props:
                    prop_name = prop.get("Property_Name")
                    user_val = prop.get("User_Value")
                    if prop_name == "Единица измерения":
                        measure = user_val
                    elif prop_name and user_val:
                        props_list.append(f"{prop_name}: {user_val}")
            if props_list:
                condition_text = "Xususiyatlar:\n" + "\n".join(props_list)
            
            desc = p.get("Description")
            if desc:
                desc_text = f"Batafsil ma'lumot: {desc.strip()}"
                if condition_text:
                    condition_text = f"{condition_text}\n\n{desc_text}"
                else:
                    condition_text = desc_text

        raw_text = f"""
Manba: etender.uzex.uz
Bitim raqami: {deal.get("display_no")}
Trade ID: {deal.get("trade_id")}
Deal ID: {deal.get("deal_id")}
Kategoriya: {category_name}
Mahsulot: {product_name}
Boshlang‘ich narx: {deal.get("start_cost")}
Bitim narxi: {deal_cost}
Valyuta: {deal.get("currency_name")}
Ishtirokchilar soni: {deal.get("participants_count")}
Buyurtmachi: {deal.get("customer_name")}
Buyurtmachi INN: {deal.get("customer_inn")}
Yetkazib beruvchi: {deal.get("provider_name")}
Yetkazib beruvchi INN: {deal.get("provider_inn")}
Bitim sanasi: {deal.get("deal_date")}
Bitim holati: {deal.get("deal_status_name")}
Taklif/protokol holati: {deal.get("proposal_status_name")}
Shartnoma holati: {deal.get("deal_contract_status_name")}
Kazna holati: {deal.get("deal_contract_kazna_status_name")}
Shartnoma fayl yo‘li: {deal.get("contract_file_path")}
""".strip()

        base = "https://etender.uzex.uz"
        cfp = deal.get("contract_file_path")
        if cfp and not cfp.startswith("http"):
            cfp = base + (cfp if cfp.startswith("/") else "/" + cfp)

        apfp = deal.get("additional_protocol_file_path")
        if apfp and not apfp.startswith("http"):
            apfp = base + (apfp if apfp.startswith("/") else "/" + apfp)

        return Evidence(
            source_name=self.source_name,
            source_type=self.source_type,
            source_url=self._build_source_url(deal),
            lot_id=deal.get("trade_id"),
            lot_display_no=deal.get("display_no"),
            product_name=product_name,
            category_name=category_name,
            condition=condition_text,
            amount=amount,
            deal_cost=deal_cost,
            unit_price=unit_price,
            currency=deal.get("currency_name") or "UZS",
            region=None,
            provider_name=deal.get("provider_name"),
            deal_date=deal.get("deal_date"),
            deal_status_name=deal.get("deal_status_name"),
            payment_status=deal.get("deal_contract_kazna_status_name"),
            raw_payload=deal,
            raw_text=raw_text,
            participants_count=deal.get("participants_count"),
            customer_name=deal.get("customer_name"),
            customer_inn=deal.get("customer_inn"),
            provider_inn=deal.get("provider_inn"),
            start_cost=deal.get("start_cost"),
            contract_file_path=cfp,
            additional_protocol_file_path=apfp,
            product_code=product_code,
            measure=measure,
            delivery_term=delivery_term,
            guarantee_term=guarantee_term,
            advance_payment_perc=deal.get("advance_payment_perc"),
            payment_type_name=deal.get("payment_type_name"),
            term_payment_days=deal.get("term_payment_days"),
            procedure_type=deal.get("customer_type_name"),
            begin_date=deal.get("start_date"),
            end_date=deal.get("end_date"),
            month_name=month_name,
            lot_information=deal.get("lot_information"),
        )

    def build_evidence(self, deal: dict[str, Any]) -> Evidence:
        return self._build_evidence(deal)

    def _is_successful_deal(self, deal: dict[str, Any]) -> bool:
        return (
            deal.get("deal_status_name") in self.SUCCESS_DEAL_STATUSES
            or deal.get("deal_contract_kazna_status_name") in self.SUCCESS_PAYMENT_STATUSES
        )

    def is_successful_deal(self, deal: dict[str, Any]) -> bool:
        return self._is_successful_deal(deal)

    def _filter_by_period(
        self,
        evidences: list[Evidence],
        period_months: int,
    ) -> list[Evidence]:
        cutoff = datetime.now() - timedelta(days=period_months * 31)

        filtered = []

        for ev in evidences:
            deal_date = self._parse_date(ev.deal_date)

            if deal_date is None:
                continue

            if deal_date >= cutoff:
                filtered.append(ev)

        return filtered

    def _parse_date(self, value: str | None):
        if not value:
            return None

        try:
            return datetime.fromisoformat(value.replace("Z", ""))
        except Exception:
            return None
