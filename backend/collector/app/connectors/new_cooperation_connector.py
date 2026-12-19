from __future__ import annotations

import asyncio
from typing import Any

import httpx

from app.connectors.common import build_raw_text, maybe_float, maybe_int, pick_region_name, pick_text
from app.schemas import Evidence


class NewCooperationConnector:
    SITE_URL = "https://new.cooperation.uz"
    CABINET_API_URL = "https://cabinet.cooperation.uz/api"
    CLIENT_API_URL = "https://new.cooperation.uz/ocelot/api-client"
    AUCTION_URL = "https://new.cooperation.uz/auction"
    E_CATALOG_URL = "https://new.cooperation.uz/e-catalog?type=product"
    E_SHOP_URL = "https://new.cooperation.uz/e-shop"
    LOCAL_SHOP_URL = "https://new.cooperation.uz/local-shop"
    HEADERS = {
        "Accept": "application/json, text/plain, */*",
        "Origin": SITE_URL,
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 Chrome/120 Safari/537.36"
        ),
    }

    AUCTION_DATASET = {
        "key": "auction",
        "source_name": "new.cooperation.uz/auction",
        "source_type": "cooperation_public_auction",
        "source_url": AUCTION_URL,
    }
    E_CATALOG_DATASET = {
        "key": "e-catalog",
        "source_name": "new.cooperation.uz/e-catalog",
        "source_type": "cooperation_public_ecatalog",
        "source_url": E_CATALOG_URL,
    }
    E_SHOP_DATASET = {
        "key": "e-shop",
        "source_name": "new.cooperation.uz/e-shop",
        "source_type": "cooperation_public_eshop",
        "source_url": E_SHOP_URL,
        "api_path": "offer/public/offers",
        "api_params": {"OfferType": 2},
    }
    LOCAL_SHOP_DATASET = {
        "key": "local-shop",
        "source_name": "new.cooperation.uz/local-shop",
        "source_type": "cooperation_public_local_shop",
        "source_url": LOCAL_SHOP_URL,
        "api_path": "local-offer/public/offers",
        "api_params": {},
    }
    OFFER_DATASET = E_SHOP_DATASET
    DATASETS = [
        AUCTION_DATASET,
        E_CATALOG_DATASET,
        E_SHOP_DATASET,
        LOCAL_SHOP_DATASET,
    ]

    def _headers(self, referer: str) -> dict[str, str]:
        headers = dict(self.HEADERS)
        headers["Referer"] = referer
        return headers

    async def _get_json(
        self,
        client: httpx.AsyncClient,
        *,
        base_url: str,
        path: str,
        referer: str,
        params: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        response = await client.get(
            f"{base_url}/{path}",
            params=params,
            headers=self._headers(referer),
            timeout=60,
        )
        response.raise_for_status()
        data = response.json()
        return data if isinstance(data, dict) else {}

    async def _get_auction_detail(self, client: httpx.AsyncClient, lot_id: int, *, referer: str) -> dict[str, Any]:
        payload = await self._get_json(
            client,
            base_url=self.CABINET_API_URL,
            path=f"auction/public/lots/{lot_id}",
            referer=referer,
        )
        data = payload.get("data")
        return data if isinstance(data, dict) else {}

    def _build_auction_evidences(self, dataset: dict[str, Any], detail: dict[str, Any]) -> list[Evidence]:
        delivery = detail.get("deliveryInformation") if isinstance(detail.get("deliveryInformation"), dict) else {}
        general = detail.get("generalInformation") if isinstance(detail.get("generalInformation"), dict) else {}
        lot_products = detail.get("lotProducts") if isinstance(detail.get("lotProducts"), list) else []

        evidences: list[Evidence] = []
        for product in lot_products or [None]:
            quantity = maybe_float(product.get("quantity")) if isinstance(product, dict) else None
            current_price = maybe_float(product.get("currentPrice")) if isinstance(product, dict) else maybe_float(general.get("currentPrice"))
            next_price = maybe_float(product.get("nextPrice")) if isinstance(product, dict) else maybe_float(general.get("price"))
            start_price = maybe_float(product.get("startPrice")) if isinstance(product, dict) else maybe_float(general.get("startingPrice"))
            
            unit_price = None
            if quantity not in {None, 0}:
                if start_price:
                    unit_price = start_price / quantity

            raw_text = build_raw_text(
                [
                    ("Manba", dataset["source_name"]),
                    ("Lot", detail.get("lotNumber")),
                    ("Mahsulot", pick_text(product.get("name")) if isinstance(product, dict) else detail.get("name")),
                    ("Kod", pick_text(product.get("code")) if isinstance(product, dict) else None),
                    ("Miqdor", quantity),
                    ("Boshlang'ich narx", start_price),
                    ("Joriy narx", current_price),
                    ("Keyingi narx", next_price),
                    ("Buyurtmachi", detail.get("companyName")),
                    ("Hudud", detail.get("region")),
                    ("Tuman", delivery.get("district")),
                    ("Manzil", delivery.get("address")),
                    ("Boshlanish", detail.get("beginDate")),
                    ("Tugash", detail.get("endDate")),
                    ("Tavsif", product.get("description") if isinstance(product, dict) else None),
                ]
            )
            evidences.append(
                Evidence(
                    source_name=dataset["source_name"],
                    source_type=dataset["source_type"],
                    source_url=dataset["source_url"],
                    lot_id=str(detail.get("id") or detail.get("lotNumber") or ""),
                    lot_display_no=pick_text(detail.get("lotNumber")) or None,
                    product_name=pick_text(product.get("name")) if isinstance(product, dict) else pick_text(detail.get("name")),
                    category_name=None,
                    condition=pick_text(product.get("description")) if isinstance(product, dict) else None,
                    amount=quantity,
                    deal_cost=next_price,
                    unit_price=unit_price,
                    currency="UZS",
                    region=pick_region_name(detail.get("region")),
                    provider_name=None,
                    deal_date=pick_text(detail.get("beginDate")) or None,
                    deal_status_name=pick_text(detail.get("lotStatus")) or None,
                    payment_status=None,
                    raw_payload=detail,
                    raw_text=raw_text,
                    participants_count=maybe_int(detail.get("providerCount")),
                    customer_name=pick_text(detail.get("companyName")) or None,
                    customer_inn=None,
                    provider_inn=None,
                    start_cost=start_price,
                    contract_file_path=None,
                    additional_protocol_file_path=None,
                    procedure_type="auction",
                    contract_number=None,
                    begin_date=pick_text(detail.get("beginDate")) or None,
                    end_date=pick_text(detail.get("endDate")) or None,
                    address=pick_text(delivery.get("address")) or None,
                    district=pick_region_name(delivery.get("district")),
                    country=None,
                    measure=pick_text(product.get("measure")) if isinstance(product, dict) else None,
                    manufacturer_country=None,
                    status_code=pick_text(detail.get("lotStatus")) or None,
                    delivery_term=maybe_int(detail.get("deliveryDay")),
                )
            )
        return evidences

    def _build_market_evidence(self, dataset: dict[str, Any], row: dict[str, Any]) -> Evidence:
        raw_text = build_raw_text(
            [
                ("Manba", dataset["source_name"]),
                ("Taklif", row.get("offerNumber")),
                ("Mahsulot", row.get("name")),
                ("Kod", row.get("enktCode")),
                ("Narx", row.get("price")),
                ("Min miqdor", row.get("minQuantity")),
                ("Max miqdor", row.get("maxQuantity")),
                ("Boshlanish", row.get("startDate")),
                ("Tugash", row.get("endDate")),
            ]
        )
        amount = maybe_float(row.get("maxQuantity")) or maybe_float(row.get("minQuantity"))
        return Evidence(
            source_name=dataset["source_name"],
            source_type=dataset["source_type"],
            source_url=dataset["source_url"],
            lot_id=str(row.get("id") or row.get("offerNumber") or ""),
            lot_display_no=pick_text(row.get("offerNumber")) or None,
            product_name=pick_text(row.get("name")) or None,
            category_name=None,
            condition=None,
            amount=amount,
            deal_cost=None,
            unit_price=maybe_float(row.get("price")),
            currency="UZS",
            region=None,
            provider_name=None,
            deal_date=pick_text(row.get("startDate")) or None,
            deal_status_name=pick_text(row.get("status")) or None,
            payment_status=None,
            raw_payload=row,
            raw_text=raw_text,
            participants_count=None,
            customer_name=None,
            customer_inn=None,
            provider_inn=None,
            start_cost=None,
            contract_file_path=None,
            additional_protocol_file_path=None,
            procedure_type=dataset["key"],
            contract_number=None,
            begin_date=pick_text(row.get("startDate")) or None,
            end_date=pick_text(row.get("endDate")) or None,
            address=None,
            district=None,
            country=None,
            measure=pick_text(row.get("measure")) or None,
            manufacturer_country=None,
            status_code=pick_text(row.get("status")) or None,
        )

    def _build_catalog_evidence(self, row: dict[str, Any]) -> Evidence:
        category = row.get("category") if isinstance(row.get("category"), dict) else {}
        company = row.get("company") if isinstance(row.get("company"), dict) else {}
        raw_text = build_raw_text(
            [
                ("Manba", self.E_CATALOG_DATASET["source_name"]),
                ("Taklif", row.get("offerNumber")),
                ("Mahsulot", row.get("productName")),
                ("Kod", row.get("code")),
                ("Kategoriya", category.get("name")),
                ("Birlik", row.get("measureName")),
                ("Birlik narx", row.get("unitPrice")),
                ("Miqdor", row.get("productQuantity")),
                ("Min partiya", row.get("minPart")),
                ("Max partiya", row.get("maxPart")),
                ("Tugash", row.get("publicEndDate")),
                ("Ta'minotchi", company.get("name")),
                ("Ta'minotchi STIR", company.get("tin")),
                ("Hudud", company.get("companyRegion")),
            ]
        )
        return Evidence(
            source_name=self.E_CATALOG_DATASET["source_name"],
            source_type=self.E_CATALOG_DATASET["source_type"],
            source_url=self.E_CATALOG_DATASET["source_url"],
            lot_id=str(row.get("offerNumber") or row.get("id") or ""),
            lot_display_no=pick_text(row.get("offerNumber")) or None,
            product_name=pick_text(row.get("productName")) or None,
            category_name=pick_text(category.get("name")) or None,
            condition=None,
            amount=maybe_float(row.get("productQuantity")) or maybe_float(row.get("maxPart")) or maybe_float(row.get("minPart")),
            deal_cost=None,
            unit_price=maybe_float(row.get("unitPrice")),
            currency="UZS",
            region=pick_region_name(company.get("companyRegion")),
            provider_name=pick_text(company.get("name")) or None,
            deal_date=pick_text(row.get("statusDate")) or None,
            deal_status_name=None,
            payment_status=None,
            raw_payload=row,
            raw_text=raw_text,
            participants_count=None,
            customer_name=None,
            customer_inn=None,
            provider_inn=pick_text(company.get("tin")) or None,
            start_cost=None,
            contract_file_path=pick_text(row.get("photos")) or None,
            additional_protocol_file_path=None,
            procedure_type=self.E_CATALOG_DATASET["key"],
            contract_number=None,
            begin_date=pick_text(row.get("statusDate")) or None,
            end_date=pick_text(row.get("publicEndDate")) or None,
            address=None,
            district=None,
            country=None,
            measure=pick_text(row.get("measureName")) or None,
            manufacturer_country=None,
            status_code=None,
        )

    async def fetch_auction_page(
        self,
        client: httpx.AsyncClient,
        *,
        page_index: int,
        page_size: int,
    ) -> tuple[list[Evidence], bool]:
        payload = await self._get_json(
            client,
            base_url=self.CABINET_API_URL,
            path="auction/public/lots",
            referer=self.AUCTION_DATASET["source_url"],
            params={"pageSize": page_size, "pageIndex": page_index + 1},
        )
        rows = payload.get("data")
        if not isinstance(rows, list):
            rows = []

        lot_ids = [str(row.get("id")) for row in rows if isinstance(row, dict) and row.get("id")]
        existing_statuses = {}
        if hasattr(self, "repository") and self.repository and lot_ids:
            existing_statuses = await asyncio.to_thread(
                self.repository.get_existing_lots_status,
                self.AUCTION_DATASET["source_name"],
                lot_ids
            )

        from app.connectors.common import should_query_detail_api

        rows_to_query = []
        for row in rows:
            if not isinstance(row, dict):
                continue
            lot_id = str(row.get("id") or "")
            if not lot_id:
                rows_to_query.append(row)
                continue

            existing = existing_statuses.get(lot_id)
            if not existing:
                rows_to_query.append(row)
                continue

            deal_date = row.get("statusDate") or row.get("publicEndDate")
            end_date = row.get("publicEndDate")
            if should_query_detail_api(existing, deal_date, end_date):
                rows_to_query.append(row)

        skipped_count = len(rows) - len(rows_to_query)
        if skipped_count > 0:
            import logging
            logging.getLogger("tenderai.full_collector").info(
                "new_cooperation connector (auction): skipped querying details for %d completed/active lots already in DB",
                skipped_count
            )

        detail_tasks = [
            self._get_auction_detail(client, maybe_int(row.get("id")) or 0, referer=self.AUCTION_DATASET["source_url"])
            for row in rows_to_query
        ]
        details = await asyncio.gather(*detail_tasks) if detail_tasks else []

        evidences: list[Evidence] = []
        for detail in details:
            if detail:
                evidences.extend(self._build_auction_evidences(self.AUCTION_DATASET, detail))

        return evidences, len(rows) >= page_size

    async def _enrich_catalog_evidences(
        self,
        client: httpx.AsyncClient,
        evidences: list[Evidence],
    ) -> None:
        semaphore = asyncio.Semaphore(5)

        async def fetch_detail(ev: Evidence) -> None:
            if ev.lot_id and str(ev.lot_id).startswith("O"):
                async with semaphore:
                    try:
                        detail = await self._get_json(
                            client,
                            base_url=self.CLIENT_API_URL,
                            path=f"Client/GetByOffer",
                            params={"offerNumber": ev.lot_id},
                            referer=self.E_CATALOG_DATASET["source_url"],
                        )
                        data = detail.get("result")
                        if isinstance(data, dict):
                            condition_parts = []
                            
                            # General characteristics
                            min_part = data.get("minPart")
                            max_part = data.get("maxPart")
                            measure_name = pick_text(data.get("measureName"))
                            if min_part and max_part and measure_name:
                                condition_parts.append(f"Min/maks partiya: {min_part}-{max_part} {measure_name}")
                            elif measure_name:
                                condition_parts.append(f"O'lchov birligi: {measure_name}")
                                
                            warranty = data.get("warrantyPeriod")
                            if warranty:
                                condition_parts.append(f"Kafolat muddati: {warranty} oy")
                            
                            delivery_day = data.get("deliveryDay")
                            if delivery_day:
                                condition_parts.append(f"Yetkazib berish muddati: {delivery_day} kun")
                                
                            # Functional & Technical characteristics
                            func_char = pick_text(data.get("functionalCharacteristics"))
                            if func_char:
                                condition_parts.append(func_char.replace("||||", "\n"))
                            tech_specs = pick_text(data.get("technicalSpecifications"))
                            if tech_specs:
                                condition_parts.append(tech_specs.replace("||||", "\n"))
                                
                            if condition_parts:
                                ev.condition = "\n\n".join(condition_parts)
                                
                            regions = []
                            offer_delivery_list = data.get("offerDeliveryList", [])
                            if isinstance(offer_delivery_list, list):
                                for delivery in offer_delivery_list:
                                    r_name = pick_text(delivery.get("regionName"))
                                    if r_name and r_name not in regions:
                                        regions.append(r_name)
                            if regions:
                                ev.region = ", ".join(regions)
                                
                            ev.amount = maybe_float(data.get("productQuantity")) or ev.amount
                            ev.unit_price = maybe_float(data.get("unitPrice")) or ev.unit_price
                            ev.deal_cost = ev.unit_price
                            ev.deal_status_name = "Hali yangi"
                            
                            type_val = maybe_int(data.get("typeOffer"))
                            if type_val in [1, 2, 3]:
                                ev.product_type_name = {1: "Tovar", 2: "Ish", 3: "Xizmat"}[type_val]
                                
                            ev.end_date = pick_text(data.get("publicEndDate")) or ev.end_date
                            photos = pick_text(data.get("photos"))
                            if photos and not str(photos).startswith("http"):
                                ev.contract_file_path = f"https://new.cooperation.uz/{photos}"
                            elif photos:
                                ev.contract_file_path = photos
                    except Exception as e:
                        import logging
                        logging.getLogger(__name__).warning(f"Failed to fetch new.cooperation e-catalog detail for {ev.lot_id}: {e}")

        await asyncio.gather(*(fetch_detail(ev) for ev in evidences))

    async def fetch_catalog_page(
        self,
        client: httpx.AsyncClient,
        *,
        page_index: int,
        page_size: int,
    ) -> tuple[list[Evidence], bool]:
        payload = await self._get_json(
            client,
            base_url=self.CLIENT_API_URL,
            path="Client/GetAllOffer",
            referer=self.E_CATALOG_DATASET["source_url"],
            params={
                "OfferType": 1,
                "skip": page_index * page_size,
                "take": page_size,
                "productName": "",
            },
        )
        result = payload.get("result")
        rows = result.get("data") if isinstance(result, dict) else None
        if not isinstance(rows, list):
            rows = []
        evidences = [self._build_catalog_evidence(row) for row in rows if isinstance(row, dict)]
        
        lot_ids = [str(ev.lot_id) for ev in evidences if ev.lot_id]
        existing_statuses = {}
        if hasattr(self, "repository") and self.repository and lot_ids:
            existing_statuses = await asyncio.to_thread(
                self.repository.get_existing_lots_status,
                self.E_CATALOG_DATASET["source_name"],
                lot_ids
            )

        from app.connectors.common import should_query_detail_api

        evidences_to_enrich = []
        for ev in evidences:
            lot_id = str(ev.lot_id or "")
            if not lot_id:
                evidences_to_enrich.append(ev)
                continue

            existing = existing_statuses.get(lot_id)
            if not existing:
                evidences_to_enrich.append(ev)
                continue

            if should_query_detail_api(existing, ev.deal_date, ev.end_date):
                evidences_to_enrich.append(ev)

        skipped_count = len(evidences) - len(evidences_to_enrich)
        if skipped_count > 0:
            import logging
            logging.getLogger("tenderai.full_collector").info(
                "new_cooperation connector (catalog): skipped querying details for %d completed/active lots already in DB",
                skipped_count
            )

        await self._enrich_catalog_evidences(client, evidences_to_enrich)
        return evidences_to_enrich, len(rows) >= page_size

    async def _enrich_market_evidences(
        self,
        client: httpx.AsyncClient,
        dataset: dict[str, Any],
        evidences: list[Evidence],
    ) -> None:
        semaphore = asyncio.Semaphore(5)

        async def fetch_detail(ev: Evidence) -> None:
            if not ev.condition and ev.lot_id:
                async with semaphore:
                    try:
                        detail = await self._get_json(
                            client,
                            base_url=self.CABINET_API_URL,
                            path=f"{dataset['api_path']}/{ev.lot_id}",
                            referer=dataset["source_url"],
                        )
                        data = detail.get("data")
                        if isinstance(data, dict):
                            condition_parts = []
                            
                            min_qty = data.get("minQuantity")
                            max_qty = data.get("maxQuantity")
                            measure = pick_text(data.get("measure"))
                            if min_qty is not None and max_qty is not None and measure:
                                condition_parts.append(f"Min/maks partiya: {min_qty} - {max_qty} {measure}")
                            elif measure:
                                condition_parts.append(f"O'lchov birligi: {measure}")
                                
                            supply_period = data.get("supplyPeriod")
                            if supply_period:
                                condition_parts.append(f"Yetkazib berish vaqti: {supply_period}")
                                
                            exp_date = data.get("expirationDate")
                            if exp_date:
                                condition_parts.append(f"Yaroqlilik muddati: {exp_date}")
                                
                            enkt_code = data.get("enktCode")
                            if enkt_code:
                                condition_parts.append(f"MSK kodi: {enkt_code}")
                                
                            warranty = data.get("warrantyPeriod")
                            if warranty:
                                condition_parts.append(f"Kafolat muddati: {warranty}")
                                
                            offer_props = data.get("offerPropertyValues", [])
                            if isinstance(offer_props, list):
                                for prop in offer_props:
                                    p_name = pick_text(prop.get("propertyName"))
                                    p_val = pick_text(prop.get("propertyValueName"))
                                    if p_name and p_val:
                                        condition_parts.append(f"{p_name}: {p_val}")
                                        
                            warranty_terms = pick_text(data.get("warrantyTerms"))
                            if warranty_terms:
                                condition_parts.append(f"Kafolat shartlari: {warranty_terms}")
                                
                            tech_params = pick_text(data.get("technicalParameters"))
                            if tech_params:
                                condition_parts.append(tech_params)
                                
                            if condition_parts:
                                ev.condition = "\n\n".join(condition_parts)
                                
                            ev.amount = maybe_float(data.get("productQuantity")) or ev.amount
                            price = maybe_float(data.get("price"))
                            if price:
                                ev.unit_price = price
                                ev.deal_cost = price
                                
                            type_val = maybe_int(data.get("type"))
                            if type_val in [1, 2, 3]:
                                ev.product_type_name = {1: "Tovar", 2: "Ish", 3: "Xizmat"}[type_val]
                            
                            end_date = pick_text(data.get("endDate"))
                            if end_date:
                                ev.end_date = end_date
                                
                            photos = data.get("photos")
                            if isinstance(photos, list) and len(photos) > 0:
                                path = pick_text(photos[0].get("path"))
                                if path and not str(path).startswith("http"):
                                    ev.contract_file_path = f"https://new.cooperation.uz/{path}"
                                elif path:
                                    ev.contract_file_path = path
                    except Exception as e:
                        import logging
                        logging.getLogger(__name__).warning(f"Failed to fetch new.cooperation detail for {ev.lot_id}: {e}")

        await asyncio.gather(*(fetch_detail(ev) for ev in evidences))

    async def fetch_market_page(
        self,
        client: httpx.AsyncClient,
        dataset: dict[str, Any],
        *,
        page_index: int,
        page_size: int,
    ) -> tuple[list[Evidence], bool]:
        params = dict(dataset.get("api_params") or {})
        params["pageSize"] = page_size
        params["pageIndex"] = page_index + 1

        payload = await self._get_json(
            client,
            base_url=self.CABINET_API_URL,
            path=dataset["api_path"],
            referer=dataset["source_url"],
            params=params,
        )
        rows = payload.get("data")
        if not isinstance(rows, list):
            rows = []
        evidences = [self._build_market_evidence(dataset, row) for row in rows if isinstance(row, dict)]
        
        lot_ids = [str(ev.lot_id) for ev in evidences if ev.lot_id]
        existing_statuses = {}
        if hasattr(self, "repository") and self.repository and lot_ids:
            existing_statuses = await asyncio.to_thread(
                self.repository.get_existing_lots_status,
                dataset["source_name"],
                lot_ids
            )

        from app.connectors.common import should_query_detail_api

        evidences_to_enrich = []
        for ev in evidences:
            lot_id = str(ev.lot_id or "")
            if not lot_id:
                evidences_to_enrich.append(ev)
                continue

            existing = existing_statuses.get(lot_id)
            if not existing:
                evidences_to_enrich.append(ev)
                continue

            if should_query_detail_api(existing, ev.deal_date, ev.end_date):
                evidences_to_enrich.append(ev)

        skipped_count = len(evidences) - len(evidences_to_enrich)
        if skipped_count > 0:
            import logging
            logging.getLogger("tenderai.full_collector").info(
                "new_cooperation connector (market - %s): skipped querying details for %d completed/active lots already in DB",
                dataset["source_name"], skipped_count
            )

        await self._enrich_market_evidences(client, dataset, evidences_to_enrich)
        return evidences_to_enrich, len(rows) >= page_size

    async def fetch_offer_page(
        self,
        client: httpx.AsyncClient,
        *,
        page_index: int,
        page_size: int,
    ) -> tuple[list[Evidence], bool]:
        return await self.fetch_market_page(
            client,
            self.E_SHOP_DATASET,
            page_index=page_index,
            page_size=page_size,
        )

    async def fetch_dataset_page(
        self,
        client: httpx.AsyncClient,
        dataset: dict[str, Any],
        *,
        page_index: int,
        page_size: int,
    ) -> tuple[list[Evidence], bool]:
        key = dataset["key"]
        if key == "auction":
            return await self.fetch_auction_page(client, page_index=page_index, page_size=page_size)
        if key == "e-catalog":
            return await self.fetch_catalog_page(client, page_index=page_index, page_size=page_size)
        if key in {"e-shop", "local-shop"}:
            return await self.fetch_market_page(client, dataset, page_index=page_index, page_size=page_size)
        raise ValueError(f"Unsupported new.cooperation dataset: {key}")
