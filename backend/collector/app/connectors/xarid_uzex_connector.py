import asyncio
import time
from typing import Any

import httpx

from app.connectors.common import build_raw_text, maybe_float, maybe_int, pick_text
from app.schemas import ProductCandidate, Evidence
from app.services.env_config import env_int


class XaridUzexConnector:
    source_name = "xarid.uzex.uz"
    source_type = "government_completed_deals_shop"

    VIEW_SHOP = "shop"
    VIEW_NATIONAL = "national"
    VIEW_AUCTION = "auction"

    TRADE_API = "https://xarid-api-trade.uzex.uz"
    SHOP_API = "https://xarid-api-shop.uzex.uz"
    AUCTION_API = "https://xarid-api-auction.uzex.uz"

    HEADERS = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
        "Origin": "https://xarid.uzex.uz",
        "Referer": "https://xarid.uzex.uz/completed-deals/shop/shop",
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 Chrome/120 Safari/537.36"
        ),
    }

    SUCCESS_DEAL_STATUSES = {"РћРїР»Р°С‡РµРЅР°", "РџРѕСЃС‚Р°РІР»РµРЅР°", "РџРѕСЃС‚Р°РІР»РµРЅР° (Р’РѕСЃСЃС‚Р°РЅРѕРІР»РµРЅР°)"}
    SUCCESS_PAYMENT_STATUSES = {"РћРїР»Р°С‡РµРЅ"}

    _categories_cache: list[dict[str, Any]] | None = None
    _categories_cache_expires_at: float = 0.0
    _categories_cache_lock: asyncio.Lock | None = None

    _VIEW_CONFIG: dict[str, dict[str, Any]] = {
        VIEW_SHOP: {
            "source_name": "xarid.uzex.uz",
            "source_type": "government_completed_deals_shop",
            "display_on_shop": 1,
            "display_on_national": 0,
            "referer_path": "/completed-deals/shop/shop",
            "source_url": "https://xarid.uzex.uz/completed-deals/shop/shop",
            "deals_api_base": SHOP_API,
        },
        VIEW_NATIONAL: {
            "source_name": "xarid.uzex.uz/national",
            "source_type": "government_completed_deals_national",
            "display_on_shop": 0,
            "display_on_national": 1,
            "referer_path": "/completed-deals/shop/national",
            "source_url": "https://xarid.uzex.uz/completed-deals/shop/national",
            "deals_api_base": SHOP_API,
        },
        VIEW_AUCTION: {
            "source_name": "xarid.uzex.uz/auction",
            "source_type": "government_completed_deals_auction",
            "display_on_shop": 0,
            "display_on_national": 0,
            "referer_path": "/completed-deals/auction",
            "source_url": "https://xarid.uzex.uz/completed-deals/auction",
            "deals_api_base": AUCTION_API,
        },
    }

    def __init__(self, view: str = VIEW_SHOP):
        if view not in {self.VIEW_SHOP, self.VIEW_NATIONAL, self.VIEW_AUCTION}:
            raise ValueError(f"Unsupported view: {view}")

        self.view = view

        config = self._VIEW_CONFIG[view]

        self.source_name = config["source_name"]
        self.source_type = config["source_type"]
        self._display_on_shop = config["display_on_shop"]
        self._display_on_national = config["display_on_national"]
        self._referer_path = config["referer_path"]
        self._source_url = config["source_url"]
        self._deals_api_base = config["deals_api_base"]

        self.headers = dict(self.HEADERS)
        self.headers["Referer"] = f"https://xarid.uzex.uz{self._referer_path}"

    def _safe_json_list(self, response: httpx.Response, *, context: str) -> list[dict[str, Any]]:
        try:
            data = response.json()
        except Exception:
            print(f"{context} invalid JSON:", response.status_code, response.text[:300])
            return []

        return data if isinstance(data, list) else []

    @classmethod
    def _get_categories_cache_lock(cls) -> asyncio.Lock:
        if cls._categories_cache_lock is None:
            cls._categories_cache_lock = asyncio.Lock()
        return cls._categories_cache_lock

    @staticmethod
    def _get_categories_cache_ttl_seconds() -> int:
        return env_int("XARID_CATEGORY_CACHE_TTL_SECONDS", 1800)

    @staticmethod
    def _get_page_concurrency() -> int:
        return env_int("XARID_PAGE_CONCURRENCY", 2)

    @staticmethod
    def _get_request_timeout_seconds() -> int:
        return env_int("XARID_REQUEST_TIMEOUT_SECONDS", 60)

    @staticmethod
    def _get_request_retries() -> int:
        return env_int("XARID_REQUEST_RETRIES", 3)

    @staticmethod
    def _get_retry_delay_seconds() -> int:
        return env_int("XARID_REQUEST_RETRY_DELAY_SECONDS", 2)

    async def _request_json_list(
        self,
        client: httpx.AsyncClient,
        *,
        method: str,
        url: str,
        context: str,
        params: dict[str, Any] | None = None,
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
                    headers=self.headers,
                    params=params,
                    json=json_payload,
                    timeout=timeout_value,
                )
                if response.status_code != 200:
                    response_text = response.text[:300]
                    if response.status_code == 500 and self._is_upstream_no_data_response(response_text):
                        print(f"{context} upstream returned no data; treating as empty result.")
                        return []
                    if response.status_code in retryable_status_codes and attempt < retries:
                        print(
                            f"{context} HTTP {response.status_code}, retry {attempt}/{retries}:",
                            response_text,
                        )
                        await asyncio.sleep(retry_delay * attempt)
                        continue
                    print(f"{context} failed:", response.status_code, response_text)
                    return []
                return self._safe_json_list(response, context=context)
            except (httpx.TimeoutException, httpx.RequestError) as exc:
                if attempt >= retries:
                    print(f"{context} failed after {retries} attempts:", str(exc)[:300])
                    return []
                print(f"{context} timeout/network error, retry {attempt}/{retries}:", str(exc)[:300])
                await asyncio.sleep(retry_delay * attempt)

        return []

    @staticmethod
    def _is_upstream_no_data_response(response_text: str | None) -> bool:
        text = (response_text or "").lower()
        return "ora-01403" in text or "no_data_found" in text or "no data found" in text

    @staticmethod
    def _first_text_value(record: dict[str, Any], *keys: str) -> str | None:
        for key in keys:
            text = pick_text(record.get(key))
            if text:
                return text
        return None

    @classmethod
    def _pick_condition(cls, deal: dict[str, Any]) -> str | None:
        # Auditga ko'ra completed-deals uchun `condition` aynan tovar xususiyatlari.
        # Faqat shu semantikaga yaqin fieldlarni qabul qilamiz.
        return cls._first_text_value(
            deal,
            "condition",
            "product_condition",
            "product_characteristics",
            "product_characteristic",
            "technical_parameter",
            "technical_parameters",
            "texnik_parametrlar",
        )

    async def get_categories(self, client: httpx.AsyncClient) -> list[dict[str, Any]]:
        now = time.monotonic()
        cached = self.__class__._categories_cache
        if cached and self.__class__._categories_cache_expires_at > now:
            return list(cached)

        lock = self.__class__._get_categories_cache_lock()
        async with lock:
            now = time.monotonic()
            cached = self.__class__._categories_cache
            if cached and self.__class__._categories_cache_expires_at > now:
                return list(cached)

            categories = await self._request_json_list(
                client,
                method="GET",
                url=f"{self.TRADE_API}/Lib/GetCategories",
                context="GetCategories",
                timeout_seconds=30,
            )

            if categories:
                self.__class__._categories_cache = categories
                self.__class__._categories_cache_expires_at = (
                    time.monotonic() + self._get_categories_cache_ttl_seconds()
                )
                return list(categories)

            return list(cached or [])

    async def get_products(
        self,
        client: httpx.AsyncClient,
        category_id: int,
        keyword: str,
    ) -> list[dict[str, Any]]:
        return await self._request_json_list(
            client,
            method="GET",
            url=f"{self.TRADE_API}/Lib/GetProducts/{category_id}",
            context="GetProducts",
            params={"keyword": keyword},
            timeout_seconds=self._get_request_timeout_seconds(),
        )

    async def find_product_candidates(
        self,
        keywords: list[str],
        max_candidates: int = 10,
    ) -> list[ProductCandidate]:
        async with httpx.AsyncClient(follow_redirects=True) as client:
            categories = await self.get_categories(client)

            candidates: list[ProductCandidate] = []

            for keyword in keywords:
                for category in categories:
                    products = await self.get_products(
                        client=client,
                        category_id=category["id"],
                        keyword=keyword,
                    )

                    for product in products:
                        candidate = ProductCandidate(
                            id=product["id"],
                            product_code=product["product_code"],
                            name=product["name"],
                            category_id=product["category_id"],
                            category_name=product["category_name"],
                            score=self._score_product_candidate(
                                keyword=keyword,
                                product=product,
                            ),
                        )
                        candidates.append(candidate)

                    await asyncio.sleep(0.05)

            # duplicate product_code larni olib tashlaymiz
            unique: dict[str, ProductCandidate] = {}

            for candidate in candidates:
                if candidate.product_code not in unique:
                    unique[candidate.product_code] = candidate
                else:
                    if candidate.score > unique[candidate.product_code].score:
                        unique[candidate.product_code] = candidate

            sorted_candidates = sorted(
                unique.values(),
                key=lambda x: x.score,
                reverse=True,
            )

            return sorted_candidates[:max_candidates]

    def _score_product_candidate(
        self,
        keyword: str,
        product: dict[str, Any],
    ) -> float:
        """
        Universal candidate scoring.
        Product nomi keywordga qanchalik yaqinligini baholaydi.
        """
        keyword_lower = keyword.lower()
        name = (product.get("name") or "").lower()
        category_name = (product.get("category_name") or "").lower()

        score = 0.0

        if keyword_lower == name:
            score += 1.0

        if keyword_lower in name:
            score += 0.7

        if name in keyword_lower:
            score += 0.5

        if keyword_lower in category_name:
            score += 0.2

        # NotoвЂgвЂri avtomobil "komРјСѓС‚Р°С‚РѕСЂ Р·Р°Р¶РёРіР°РЅРёСЏ" kabi narsalarni kamaytirish
        bad_words = ["Р°РІС‚РѕРјРѕР±", "Р·Р°Р¶РёРіР°РЅРёСЏ", "РїСЂРёС†РµРї"]
        if any(word in name or word in category_name for word in bad_words):
            score -= 0.5

        return round(max(score, 0.0), 2)

    async def get_completed_deals(
        self,
        client: httpx.AsyncClient,
        candidate: ProductCandidate,
        year_id: int,
        from_row: int,
        to_row: int,
    ) -> list[dict[str, Any]]:
        payload = {
            "region_ids": [],
            "year_id": year_id,
            "from": from_row,
            "to": to_row,
            "category_id": candidate.category_id,
            "product_code": candidate.product_code,
        }

        if self.view != self.VIEW_AUCTION:
            payload["display_on_shop"] = self._display_on_shop
            payload["display_on_national"] = self._display_on_national

        return await self._request_json_list(
            client,
            method="POST",
            url=f"{self._deals_api_base}/Common/GetCompletedDeals",
            context="GetCompletedDeals",
            json_payload=payload,
            timeout_seconds=60,
        )

    async def get_deal_products(
        self,
        client: httpx.AsyncClient,
        lot_id: int | str,
    ) -> list[dict[str, Any]]:
        """Fetch product details for an auction lot via GetLot API."""
        try:
            res = await client.get(
                f"{self.AUCTION_API}/Common/GetLot/{lot_id}",
                headers=self.headers,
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
                    return products
        except Exception as exc:
            print(f"GetLot({lot_id}) failed: {exc}")
        return []

    async def collect_evidences_for_candidate(
        self,
        candidate: ProductCandidate,
        year_id: int = 2026,
        page_size: int = 20,
        max_pages: int = 3,
    ) -> list[Evidence]:
        all_deals: list[dict[str, Any]] = []
        page_concurrency = max(1, min(max_pages, self._get_page_concurrency()))
        semaphore = asyncio.Semaphore(page_concurrency)

        async def fetch_page(page: int, client: httpx.AsyncClient) -> tuple[int, list[dict[str, Any]]]:
            from_row = page * page_size + 1
            to_row = (page + 1) * page_size

            async with semaphore:
                deals = await self.get_completed_deals(
                    client=client,
                    candidate=candidate,
                    year_id=year_id,
                    from_row=from_row,
                    to_row=to_row,
                )
                if deals:
                    await asyncio.sleep(0.05)
                return page, deals

        async with httpx.AsyncClient(follow_redirects=True) as client:
            page_results = await asyncio.gather(
                *(fetch_page(page, client) for page in range(max_pages))
            )

        for _, deals in sorted(page_results, key=lambda item: item[0]):
            if not deals:
                break
            all_deals.extend(deals)

        # For auction lots, fetch detailed product info via GetCompletedDealProducts.
        # Each lot may have multiple products — we expand those into separate evidences.
        if self.view == self.VIEW_AUCTION and all_deals:
            product_semaphore = asyncio.Semaphore(page_concurrency)

            async def fetch_products(
                deal: dict[str, Any],
                client: httpx.AsyncClient,
            ) -> tuple[dict[str, Any], list[dict[str, Any]]]:
                lot_id = deal.get("lot_id")
                if not lot_id:
                    return deal, []
                async with product_semaphore:
                    products = await self.get_deal_products(client, lot_id)
                    await asyncio.sleep(0.05)
                return deal, products

            async with httpx.AsyncClient(follow_redirects=True) as client:
                product_results = await asyncio.gather(
                    *(fetch_products(deal, client) for deal in all_deals)
                )

            evidences: list[Evidence] = []
            for deal, products in product_results:
                if products:
                    for product in products:
                        evidences.extend(self._build_evidence_from_product(deal, product))
                else:
                    evidences.append(self._build_evidence(deal))
            return evidences

        return [self._build_evidence(deal) for deal in all_deals]

    def _is_successful_deal(self, deal: dict[str, Any]) -> bool:
        deal_status_name = pick_text(deal.get("deal_status_name") or deal.get("kazna_status")).casefold()
        payment_status = pick_text(deal.get("kazna_payment_status") or deal.get("payment_status")).casefold()

        return (
            deal_status_name in {pick_text(value).casefold() for value in self.SUCCESS_DEAL_STATUSES}
            or payment_status in {pick_text(value).casefold() for value in self.SUCCESS_PAYMENT_STATUSES}
        )

    def _get_unit_price(self, deal: dict[str, Any]) -> float | None:
        deal_cost = deal.get("deal_cost")
        amount = deal.get("amount")

        if not isinstance(deal_cost, (int, float)):
            return None

        if not isinstance(amount, (int, float)) or amount <= 0:
            return None

        return float(deal_cost) / float(amount)

    def _build_source_url(self, deal: dict[str, Any]) -> str:
        lot_id = deal.get("lot_id")
        base_url = self._source_url

        if lot_id:
            return f"{base_url}?lot_id={lot_id}"

        return base_url

    @staticmethod
    def _format_product_condition(product: dict[str, Any]) -> str | None:
        """Build a human-readable condition string from a product item."""
        parts: list[str] = []

        description = pick_text(product.get("description"))
        if description:
            parts.append(description)

        props: list[dict[str, Any]] = product.get("js_properties") or []
        for prop in props:
            prop_name = pick_text(prop.get("property_name"))
            prop_val = pick_text(prop.get("user_value"))
            if prop_name and prop_val:
                parts.append(f"{prop_name}: {prop_val}")

        country = pick_text(product.get("_country_name"))
        if country:
            parts.append(f"Ishlab chiqarilgan mamlakat: {country}")
            
        conditions = product.get("_js_conditions") or []
        for cond in conditions:
            c_name = pick_text(cond.get("condition_name"))
            if c_name:
                parts.append(c_name)

        return "; ".join(parts) if parts else None

    @staticmethod
    def _get_measure_from_product(product: dict[str, Any]) -> str | None:
        """Extract unit of measure from js_properties (Единица измерения)."""
        props: list[dict[str, Any]] = product.get("js_properties") or []
        for prop in props:
            name = (pick_text(prop.get("property_name")) or "").lower()
            if "единица" in name or "o'lchov" in name or "olchov" in name:
                return pick_text(prop.get("user_value"))
        return None

    def _build_evidence_from_product(
        self, deal: dict[str, Any], product: dict[str, Any]
    ) -> list["Evidence"]:
        """Build one Evidence from an auction lot + a single product row."""
        deal_cost = maybe_float(deal.get("deal_cost"))
        start_cost = maybe_float(deal.get("start_cost"))
        region = self._first_text_value(deal, "customer_region_name", "customer_region", "region")
        participants_count = maybe_int(deal.get("pcp_count"))
        category_name = self._first_text_value(deal, "category_name")
        procedure_type = self._first_text_value(deal, "type_name", "procedure_type")
        deal_status_name = self._first_text_value(deal, "deal_status_name", "kazna_status")
        payment_status = self._first_text_value(deal, "kazna_payment_status", "payment_status")
        provider_name = self._first_text_value(deal, "provider_name")
        customer_name = self._first_text_value(deal, "customer_name")
        customer_inn = self._first_text_value(deal, "customer_inn")
        provider_inn = self._first_text_value(deal, "provider_inn")
        deal_date = self._first_text_value(deal, "deal_date")
        begin_date = self._first_text_value(deal, "lot_start_date")
        end_date = self._first_text_value(deal, "lot_end_date")
        status_code_value = deal.get("kazna_status_id")
        status_code = str(status_code_value) if status_code_value is not None and status_code_value != "" else None
        deal_id = deal.get("deal_id")
        contract_number = str(deal_id) if deal_id is not None and deal_id != "" else None

        # Product-level fields
        product_name = pick_text(product.get("product_name")) or self._first_text_value(deal, "product_name", "category_name")
        amount = maybe_float(product.get("quantity"))
        unit_price = maybe_float(product.get("price"))
        currency = pick_text(product.get("currency_name")) or "UZS"
        condition = self._format_product_condition(product)
        measure = self._get_measure_from_product(product)

        # Fallback: if unit_price missing but deal has single product, derive from deal_cost
        if unit_price is None and deal_cost is not None and amount and amount > 0:
            unit_price = deal_cost / amount

        raw_text = build_raw_text(
            [
                ("Manba", self.source_name),
                ("Lot raqami", deal.get("lot_display_no")),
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
                ("Hudud", region),
                ("Yetkazib beruvchi", provider_name),
                ("Bitim sanasi", deal_date),
                ("Bitim holati", deal_status_name),
                ("To'lov holati", payment_status),
                ("Kazna holati ID", status_code),
            ]
        )

        enriched_deal = {**deal, "_product": product}

        return [Evidence(
            source_name=self.source_name,
            source_type=self.source_type,
            source_url=self._build_source_url(deal),
            lot_id=deal.get("lot_id"),
            lot_display_no=deal.get("lot_display_no"),
            product_name=product_name,
            category_name=category_name,
            condition=condition,
            procedure_type=procedure_type,
            amount=amount,
            measure=measure,
            deal_cost=deal_cost,
            unit_price=unit_price,
            currency=currency,
            region=region,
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
            contract_number=contract_number,
            status_code=status_code,
        )]

    def _build_evidence(self, deal: dict[str, Any]) -> Evidence:
        deal_cost = maybe_float(deal.get("deal_cost"))
        amount = maybe_float(deal.get("amount"))
        unit_price = deal_cost / amount if deal_cost is not None and amount and amount > 0 else None

        region = self._first_text_value(deal, "customer_region_name", "customer_region", "region")
        pcp_count = deal.get("pcp_count")
        participants_count = maybe_int(pcp_count)

        product_name = self._first_text_value(deal, "product_name", "category_name")
        category_name = self._first_text_value(deal, "category_name")
        procedure_type = self._first_text_value(deal, "type_name", "procedure_type")
        condition = self._pick_condition(deal)
        deal_status_name = self._first_text_value(deal, "deal_status_name", "kazna_status")
        payment_status = self._first_text_value(deal, "kazna_payment_status", "payment_status")
        provider_name = self._first_text_value(deal, "provider_name")
        customer_name = self._first_text_value(deal, "customer_name")
        customer_inn = self._first_text_value(deal, "customer_inn")
        provider_inn = self._first_text_value(deal, "provider_inn")
        deal_date = self._first_text_value(deal, "deal_date")
        begin_date = self._first_text_value(deal, "lot_start_date")
        end_date = self._first_text_value(deal, "lot_end_date")
        measure = self._first_text_value(deal, "measure")
        start_cost = maybe_float(deal.get("start_cost"))
        status_code_value = deal.get("kazna_status_id")
        status_code = str(status_code_value) if status_code_value is not None and status_code_value != "" else None
        deal_id = deal.get("deal_id")
        contract_number = str(deal_id) if deal_id is not None and deal_id != "" else None

        raw_text = build_raw_text(
            [
                ("Manba", self.source_name),
                ("Lot raqami", deal.get("lot_display_no")),
                ("Mahsulot", product_name),
                ("Kategoriya", category_name),
                ("Savdo turi", procedure_type),
                ("Tovarning xususiyatlari", condition),
                ("Miqdor", amount),
                ("O'lchov birligi", measure),
                ("Boshlang'ich narx", start_cost),
                ("Umumiy bitim summasi", deal_cost),
                ("Bitta dona narxi", unit_price),
                ("Ishtirokchilar soni", participants_count),
                ("Hudud", region),
                ("Yetkazib beruvchi", provider_name),
                ("Bitim sanasi", deal_date),
                ("Bitim holati", deal_status_name),
                ("To'lov holati", payment_status),
                ("Kazna holati ID", status_code),
            ]
        )

        return Evidence(
            source_name=self.source_name,
            source_type=self.source_type,
            source_url=self._build_source_url(deal),
            lot_id=deal.get("lot_id"),
            lot_display_no=deal.get("lot_display_no"),
            product_name=product_name,
            category_name=category_name,
            condition=condition,
            procedure_type=procedure_type,
            amount=amount,
            measure=measure,
            deal_cost=deal_cost,
            unit_price=unit_price,
            currency="UZS",
            region=region,
            provider_name=provider_name,
            deal_date=deal_date,
            begin_date=begin_date,
            end_date=end_date,
            deal_status_name=deal_status_name,
            payment_status=payment_status,
            raw_payload=deal,
            raw_text=raw_text,
            customer_name=customer_name,
            customer_inn=customer_inn,
            provider_inn=provider_inn,
            participants_count=participants_count,
            start_cost=start_cost,
            contract_number=contract_number,
            status_code=status_code,
        )

    def build_evidence(self, deal: dict[str, Any]) -> Evidence:
        return self._build_evidence(deal)

    def is_successful_deal(self, deal: dict[str, Any]) -> bool:
        return self._is_successful_deal(deal)
