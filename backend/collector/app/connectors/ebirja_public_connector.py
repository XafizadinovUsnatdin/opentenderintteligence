from __future__ import annotations

import asyncio
from typing import Any

import httpx

from app.connectors.common import area_path_to_text, build_raw_text, maybe_float, maybe_int, pick_region_name, pick_text
from app.schemas import Evidence


class EbirjaPublicConnector:
    API_BASE = "https://xarid-api.ebirja.uz"
    SITE_URL = "https://xarid.ebirja.uz/uz"

    DATASETS = [
        {
            "key": "shop-e-shop",
            "source_name": "xarid.ebirja.uz/e-shop",
            "source_type": "ebirja_shop_listing",
            "kind": "shop",
            "platform_display": "e-shop",
        },
        {
            "key": "shop-national-shop",
            "source_name": "xarid.ebirja.uz/national-shop",
            "source_type": "ebirja_shop_listing",
            "kind": "shop",
            "platform_display": "national-shop",
        },
        {
            "key": "auction-1",
            "source_name": "xarid.ebirja.uz/auction",
            "source_type": "ebirja_active_auction",
            "kind": "auction",
            "auction_type": 1,
        },
        {
            "key": "auction-2",
            "source_name": "xarid.ebirja.uz/local-auction",
            "source_type": "ebirja_active_auction",
            "kind": "auction",
            "auction_type": 2,
        },
        {
            "key": "tender-1",
            "source_name": "xarid.ebirja.uz/tender",
            "source_type": "ebirja_active_tender",
            "kind": "tender",
            "type": 1,
            "states": [45, 50],
        },
        {
            "key": "tender-2",
            "source_name": "xarid.ebirja.uz/selection",
            "source_type": "ebirja_active_tender",
            "kind": "tender",
            "type": 2,
            "states": [45, 50],
        },
        {
            "key": "offer-request",
            "source_name": "xarid.ebirja.uz/offer-request",
            "source_type": "ebirja_offer_request",
            "kind": "offer-request",
        },
        {
            "key": "contract-shop-e",
            "source_name": "xarid.ebirja.uz/contracts/e-shop",
            "source_type": "ebirja_contract_shop",
            "kind": "contract-shop",
            "contract_type": "e-shop",
        },
        {
            "key": "contract-shop-national",
            "source_name": "xarid.ebirja.uz/contracts/national-shop",
            "source_type": "ebirja_contract_shop",
            "kind": "contract-shop",
            "contract_type": "national-shop",
        },
        {
            "key": "contract-auction-1",
            "source_name": "xarid.ebirja.uz/contracts/auction",
            "source_type": "ebirja_contract_auction",
            "kind": "contract-auction",
            "auction_type": 1,
        },
        {
            "key": "contract-auction-2",
            "source_name": "xarid.ebirja.uz/contracts/local-auction",
            "source_type": "ebirja_contract_auction",
            "kind": "contract-auction",
            "auction_type": 2,
        },
        {
            "key": "contract-tender-1",
            "source_name": "xarid.ebirja.uz/contracts/tender",
            "source_type": "ebirja_contract_tender",
            "kind": "contract-tender",
            "type": 1,
        },
        {
            "key": "contract-tender-2",
            "source_name": "xarid.ebirja.uz/contracts/selection",
            "source_type": "ebirja_contract_tender",
            "kind": "contract-tender",
            "type": 2,
        },
        {
            "key": "contract-offer-request",
            "source_name": "xarid.ebirja.uz/contracts/offer-request",
            "source_type": "ebirja_contract_offer_request",
            "kind": "contract-offer-request",
        },
    ]

    HEADERS = {
        "Accept": "application/json",
        "Origin": "https://xarid.ebirja.uz",
        "Referer": "https://xarid.ebirja.uz/",
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 Chrome/120 Safari/537.36"
        ),
    }

    async def _get(self, client: httpx.AsyncClient, path: str, *, params: dict[str, Any]) -> dict[str, Any]:
        response = await client.get(
            f"{self.API_BASE}/{path}",
            params=params,
            headers=self.HEADERS,
            timeout=60,
        )
        response.raise_for_status()
        data = response.json()
        return data if isinstance(data, dict) else {}

    def _build_shop_evidence(self, dataset: dict[str, Any], row: dict[str, Any]) -> Evidence:
        classifier = row.get("classifier") if isinstance(row.get("classifier"), dict) else {}
        category = classifier.get("classifier_category") if isinstance(classifier.get("classifier_category"), dict) else {}
        quantity = maybe_float(row.get("quantity"))
        unit_price = maybe_float(row.get("unit_price"))
        
        condition_parts = []
        if classifier.get("code"): condition_parts.append(f"Mahsulot kodi: {classifier.get('code')}")
        if row.get("brand_title"): condition_parts.append(f"Brend: {row.get('brand_title')}")
        if row.get("made_in"): condition_parts.append(f"Ishlab chiqaruvchi: {row.get('made_in')}")
        if row.get("country") and isinstance(row.get("country"), dict): condition_parts.append(f"Ishlab chiqarilgan mamlakat: {row.get('country').get('title_uz')}")
        if row.get("expiry_period"): condition_parts.append(f"Yaroqlilik muddati: {row.get('expiry_period')}")
        if row.get("year") or row.get("production_year"): condition_parts.append(f"Ishlab chiqarilgan yili: {row.get('year') or row.get('production_year')}")
        if row.get("warranty_period"): condition_parts.append(f"Kafolat muddati: {row.get('warranty_period')}")
        if row.get("min_order") and row.get("max_order"): condition_parts.append(f"Minimal/maksimal partiya: {row.get('min_order')} - {row.get('max_order')}")
            
        for prop in row.get("classifier_properties", []):
            cp = prop.get("classifierProperties", {})
            title = cp.get("title", "")
            option = cp.get("option", "")
            if title and option:
                condition_parts.append(f"{title}: {option}")
                
        if row.get("quantity"): condition_parts.append(f"Omborda mavjud miqdor: {row.get('quantity')}")
        if row.get("description"): condition_parts.append(f"Tavsif: {row.get('description')}")
            
        condition = "\n".join(condition_parts) if condition_parts else None
        
        regions_list = []
        for r in row.get("regions", []):
            title = r.get("title_uz") or r.get("title_ru")
            if title: regions_list.append(title)
        delivery_address = ", ".join(regions_list) if regions_list else None

        raw_text = build_raw_text(
            [
                ("Manba", dataset["source_name"]),
                ("ID", row.get("id")),
                ("Sarlavha", row.get("title")),
                ("Mahsulot", classifier.get("title_uz") or classifier.get("title_ru")),
                ("Kod", classifier.get("code")),
                ("Miqdor", quantity),
                ("Birlik narx", unit_price),
                ("Mamlakat", row.get("made_in")),
                ("Faolsiz sana", row.get("inactive_date")),
            ]
        )
        return Evidence(
            source_name=dataset["source_name"],
            source_type=dataset["source_type"],
            source_url=self.SITE_URL,
            lot_id=str(row.get("id") or ""),
            lot_display_no=pick_text(row.get("title")) or None,
            product_name=pick_text(row.get("title")) or pick_text(classifier),
            category_name=pick_text(category) or pick_text(classifier),
            condition=condition,
            amount=quantity,
            deal_cost=None,
            unit_price=unit_price,
            currency="UZS",
            region=None,
            provider_name=None,
            deal_date=pick_text(row.get("inactive_date")) or None,
            deal_status_name="Hali yangi",
            payment_status=None,
            raw_payload=row,
            raw_text=raw_text,
            participants_count=None,
            customer_name=None,
            customer_inn=None,
            provider_inn=None,
            start_cost=unit_price,
            contract_file_path=None,
            additional_protocol_file_path=None,
            procedure_type=dataset["source_name"].split("/")[-1],
            contract_number=None,
            begin_date=pick_text(row.get("active_date")) or None,
            end_date=pick_text(row.get("inactive_date")) or None,
            address=None,
            district=None,
            country=pick_text(row.get("made_in")) or None,
            measure=None,
            manufacturer_country=pick_text(row.get("made_in")) or None,
            status_code=None,
        )

    def _build_auction_evidences(self, dataset: dict[str, Any], row: dict[str, Any]) -> list[Evidence]:
        company = row.get("company") if isinstance(row.get("company"), dict) else {}
        
        classifiers = row.get("auction_classifiers", [])
        if not classifiers:
            raw_text = build_raw_text([("Manba", dataset["source_name"]), ("Lot", row.get("lot")), ("Sarlavha", row.get("title"))])
            return [Evidence(
                source_name=dataset["source_name"],
                source_type=dataset["source_type"],
                source_url=self.SITE_URL,
                lot_id=str(row.get("id") or row.get("lot") or ""),
                lot_display_no=pick_text(row.get("lot")) or None,
                product_name=pick_text(row.get("title")) or None,
                category_name=None,
                condition=None,
                amount=maybe_float(row.get("position_count")),
                deal_cost=maybe_float(row.get("current_price")),
                unit_price=None,
                currency="UZS",
                region=pick_region_name(row.get("region")),
                provider_name=None,
                deal_date=pick_text(row.get("begin_date")) or None,
                deal_status_name="Hali yangi",
                payment_status=None,
                raw_payload=row,
                raw_text=raw_text,
                participants_count=maybe_int(row.get("offer_count")),
                customer_name=pick_text(company.get("title")) or None,
                customer_inn=pick_text(company.get("tin")) or None,
                provider_inn=None,
                start_cost=maybe_float(row.get("total_sum")),
                contract_file_path=None,
                additional_protocol_file_path=None,
                procedure_type=dataset["source_name"].split("/")[-1],
                contract_number=None,
                begin_date=pick_text(row.get("begin_date")) or None,
                end_date=pick_text(row.get("auction_end")) or None,
                address=pick_text(row.get("address")) or None,
                district=pick_region_name(row.get("district")),
                country=None,
                measure=None,
                manufacturer_country=None,
                status_code=pick_text(row.get("type")) or None,
            )]

        evs = []
        for c in classifiers:
            condition_parts = []
            if c.get("description"):
                condition_parts.append(f"Tovar tavsifi: {c.get('description')}")
                
            category_name = None
            measure = None
            
            props = c.get("classifier_properties", {})
            if isinstance(props, dict) and props.get("unit"):
                for unit in props.get("unit", []):
                    cp = unit.get("classifierProperty", {})
                    title = cp.get("title_uz") or cp.get("title_ru") or cp.get("title_en") or cp.get("title")
                    option = cp.get("option_uz") or cp.get("option_ru") or cp.get("option_en") or cp.get("option")
                    if title == "Turi" or title == "Type":
                        category_name = option
                    elif title == "O'lchov birligi" or title == "Unit":
                        measure = option
                    elif title and option:
                        condition_parts.append(f"{title}: {option}")
                        
            classifier_info = c.get("classifier", {})
            
            amount = maybe_float(c.get("quantity")) or maybe_float(c.get("count"))
            start_cost = maybe_float(c.get("total_sum")) or maybe_float(c.get("total_price"))
            unit_price = maybe_float(c.get("price")) or maybe_float(c.get("unit_price"))
            
            evs.append(Evidence(
                source_name=dataset["source_name"],
                source_type=dataset["source_type"],
                source_url=self.SITE_URL,
                lot_id=str(row.get("id") or row.get("lot") or ""),
                lot_display_no=pick_text(row.get("lot")) or None,
                product_name=pick_text(classifier_info.get("title_uz")) or pick_text(classifier_info.get("title_ru")) or pick_text(row.get("title")),
                category_name=category_name,
                condition="\n".join(condition_parts) if condition_parts else None,
                amount=amount,
                deal_cost=maybe_float(row.get("current_price")),
                unit_price=unit_price,
                currency="UZS",
                region=pick_region_name(row.get("region")),
                provider_name=None,
                deal_date=pick_text(row.get("begin_date")) or None,
                deal_status_name="Hali yangi",
                payment_status=None,
                raw_payload=row,
                raw_text="...",
                participants_count=maybe_int(row.get("offer_count")),
                customer_name=pick_text(company.get("title")) or None,
                customer_inn=pick_text(company.get("tin")) or None,
                provider_inn=None,
                start_cost=start_cost,
                contract_file_path=None,
                additional_protocol_file_path=None,
                procedure_type=dataset["source_name"].split("/")[-1],
                contract_number=None,
                begin_date=pick_text(row.get("begin_date")) or None,
                end_date=pick_text(row.get("auction_end")) or None,
                address=pick_text(row.get("address")) or None,
                district=pick_region_name(row.get("district")),
                country=None,
                measure=measure,
                manufacturer_country=None,
                status_code=pick_text(row.get("type")) or None,
                delivery_term=maybe_int(row.get("delivery_period")),
            ))
        return evs

    def _build_tender_evidences(self, dataset: dict[str, Any], row: dict[str, Any]) -> list[Evidence]:
        products = row.get("products", [])
        if not products:
            meta = row.get("meta") if isinstance(row.get("meta"), dict) else {}
            products = meta.get("good_maps") if isinstance(meta.get("good_maps"), list) else []

        company = row.get("company", {}) if isinstance(row.get("company"), dict) else {}
        company_name = pick_text(company.get("title")) or pick_text(row.get("company_name"))
        company_inn = pick_text(company.get("tin")) or pick_text(row.get("company_inn"))
        
        region = pick_text(row.get("region", {}).get("title_uz")) if isinstance(row.get("region"), dict) else None
        if not region:
            meta = row.get("meta") if isinstance(row.get("meta"), dict) else {}
            region = area_path_to_text(meta.get("area_path")) or None

        evidences: list[Evidence] = []
        for good in products or [{}]:
            amount = maybe_float(good.get("number_purchased")) or maybe_float(good.get("amount"))
            start_cost = maybe_float(good.get("total_price")) or maybe_float(good.get("totalcost_item")) or maybe_float(row.get("total_price")) or maybe_float(row.get("totalcost"))
            unit_price = maybe_float(good.get("price"))
            
            classifier = good.get("classifier", {}) if isinstance(good.get("classifier"), dict) else {}
            product_name = pick_text(classifier.get("title_uz")) or pick_text(classifier.get("title_ru")) or pick_text(good.get("name")) or pick_text(row.get("title")) or pick_text(row.get("name"))
            
            category_name = pick_text(good.get("category"))
            measure = pick_text(good.get("unit", {}).get("option")) if isinstance(good.get("unit"), dict) else pick_text(good.get("unit"))
            condition_parts = []
            
            for prop in good.get("classifier_properties", []):
                if isinstance(prop, dict):
                    title = prop.get("title_uz", "") or prop.get("title_ru", "") or prop.get("title_en", "") or prop.get("title", "")
                    option = prop.get("option_uz", "") or prop.get("option_ru", "") or prop.get("option_en", "") or prop.get("option", "")
                    if title == "Turi" or title == "Type":
                        category_name = option
                    elif title == "O'lchov birligi" or title == "Unit":
                        measure = option
                    elif title and option:
                        condition_parts.append(f"{title}: {option}")
                        
            desc = pick_text(good.get("description")) or pick_text(row.get("title")) or pick_text(row.get("name"))
            if desc:
                condition_parts.insert(0, f"Tovar tavsifi: {desc}")

            raw_text = build_raw_text(
                [
                    ("Manba", dataset["source_name"]),
                    ("ID", row.get("id")),
                    ("Protsedura", row.get("title") or row.get("name")),
                    ("Mahsulot", product_name),
                    ("Miqdor", amount),
                    ("Narx", unit_price),
                    ("Jami", start_cost),
                    ("Buyurtmachi", company_name),
                    ("Buyurtmachi STIR", company_inn),
                    ("Hudud", region),
                    ("E'lon qilingan", row.get("begin_date") or row.get("publicated_at")),
                    ("Yopilish", row.get("end_date") or row.get("close_at")),
                ]
            )

            evidences.append(
                Evidence(
                    source_name=dataset["source_name"],
                    source_type=dataset["source_type"],
                    source_url=self.SITE_URL,
                    lot_id=str(row.get("id") or ""),
                    lot_display_no=pick_text(row.get("lot")) or pick_text(row.get("id")) or None,
                    product_name=product_name,
                    category_name=category_name,
                    condition="\n".join(condition_parts) if condition_parts else None,
                    amount=amount,
                    deal_cost=None,
                    unit_price=unit_price,
                    currency=pick_text(row.get("purchase_currency")) or pick_text(row.get("currency")) or "UZS",
                    region=region,
                    provider_name=None,
                    deal_date=pick_text(row.get("begin_date")) or pick_text(row.get("publicated_at")) or None,
                    deal_status_name="Hali yangi",
                    payment_status=None,
                    raw_payload=row,
                    raw_text=raw_text,
                    participants_count=maybe_int(row.get("participant_count")) or maybe_int(row.get("part_count")),
                    customer_name=company_name or None,
                    customer_inn=company_inn,
                    provider_inn=None,
                    start_cost=start_cost,
                    contract_file_path=None,
                    additional_protocol_file_path=None,
                    procedure_type=dataset["source_name"].split("/")[-1],
                    contract_number=None,
                    begin_date=pick_text(row.get("begin_date")) or pick_text(row.get("publicated_at")) or None,
                    end_date=pick_text(row.get("end_date")) or pick_text(row.get("close_at")) or None,
                    address=pick_text(row.get("address")),
                    district=pick_text(row.get("district", {}).get("title_uz")) if isinstance(row.get("district"), dict) else None,
                    country=None,
                    measure=measure,
                    manufacturer_country=None,
                    status_code=pick_text(row.get("status")) or None,
                )
            )
        return evidences

    def _build_offer_request_evidences(self, dataset: dict[str, Any], row: dict[str, Any]) -> list[Evidence]:
        company = row.get("company") if isinstance(row.get("company"), dict) else {}
        
        classifiers = row.get("classifiers", [])
        if not classifiers:
            raw_text = build_raw_text([("Manba", dataset["source_name"]), ("Lot", row.get("lot")), ("Sarlavha", row.get("title"))])
            return [Evidence(
                source_name=dataset["source_name"],
                source_type=dataset["source_type"],
                source_url=self.SITE_URL,
                lot_id=str(row.get("id") or row.get("lot") or ""),
                lot_display_no=pick_text(row.get("lot")) or None,
                product_name=pick_text(row.get("title")) or None,
                category_name=None,
                condition=None,
                amount=maybe_float(row.get("position_count")),
                deal_cost=maybe_float(row.get("total_price")),
                unit_price=None,
                currency="UZS",
                region=pick_region_name(row.get("region")),
                provider_name=None,
                deal_date=pick_text(row.get("begin_date")) or None,
                deal_status_name="Hali yangi",
                payment_status=None,
                raw_payload=row,
                raw_text=raw_text,
                participants_count=maybe_int(row.get("bids_count")),
                customer_name=pick_text(company.get("title")) or None,
                customer_inn=pick_text(company.get("tin")) or None,
                provider_inn=None,
                start_cost=maybe_float(row.get("total_price")),
                contract_file_path=None,
                additional_protocol_file_path=None,
                procedure_type=dataset["source_name"].split("/")[-1],
                contract_number=None,
                begin_date=pick_text(row.get("begin_date")) or None,
                end_date=pick_text(row.get("end_date")) or None,
                address=pick_text(row.get("address")) or None,
                district=pick_region_name(row.get("district")),
                country=None,
                measure=None,
                manufacturer_country=None,
                status_code=None,
            )]
            
        reqs = []
        for req in row.get("requirements", []):
            rt = pick_text(req.get("title"))
            rd = pick_text(req.get("description"))
            if rt and rd:
                reqs.append(f"{rt}: {rd}")
        req_str = "\n".join(reqs) if reqs else None
            
        evs = []
        for c in classifiers:
            condition_parts = []
            if req_str:
                condition_parts.append(req_str)
            if c.get("description"):
                condition_parts.append(f"Tovar tavsifi: {c.get('description')}")
                
            category_name = None
            measure = None
            
            c_nested = c.get("classifier", {})
            if isinstance(c_nested, dict) and c_nested.get("unit"):
                for unit in c_nested.get("unit", []):
                    cp = unit.get("classifierProperty", {})
                    title = cp.get("title_uz") or cp.get("title_ru") or cp.get("title_en") or cp.get("title")
                    option = cp.get("option_uz") or cp.get("option_ru") or cp.get("option_en") or cp.get("option")
                    if title == "Turi" or title == "Type":
                        category_name = option
                    elif title == "O'lchov birligi" or title == "Unit":
                        measure = option
                    elif title and option:
                        condition_parts.append(f"{title}: {option}")
                        
            c_info = c_nested.get("classifier", {}) if isinstance(c_nested, dict) else {}
            
            amount = maybe_float(c.get("product_count")) or maybe_float(c.get("quantity"))
            start_cost = maybe_float(c.get("total_price")) or maybe_float(c.get("total_sum"))
            unit_price = maybe_float(c.get("begin_price")) or maybe_float(c.get("price"))
            
            evs.append(Evidence(
                source_name=dataset["source_name"],
                source_type=dataset["source_type"],
                source_url=self.SITE_URL,
                lot_id=str(row.get("id") or row.get("lot") or ""),
                lot_display_no=pick_text(row.get("lot")) or None,
                product_name=pick_text(c_info.get("title_uz")) or pick_text(c_info.get("title_ru")) or pick_text(row.get("title")),
                category_name=category_name or pick_text(c_info.get("classifier_category", {}).get("title_uz")) if isinstance(c_info.get("classifier_category"), dict) else None,
                condition="\n".join(condition_parts) if condition_parts else None,
                amount=amount,
                deal_cost=None,
                unit_price=unit_price,
                currency="UZS",
                region=pick_region_name(row.get("region")),
                provider_name=None,
                deal_date=pick_text(row.get("begin_date")) or None,
                deal_status_name="Hali yangi",
                payment_status=None,
                raw_payload=row,
                raw_text="...",
                participants_count=maybe_int(row.get("bids_count")),
                customer_name=pick_text(company.get("title")) or None,
                customer_inn=pick_text(company.get("tin")) or None,
                provider_inn=None,
                start_cost=start_cost,
                contract_file_path=None,
                additional_protocol_file_path=None,
                procedure_type=dataset["source_name"].split("/")[-1],
                contract_number=None,
                begin_date=pick_text(row.get("begin_date")) or None,
                end_date=pick_text(row.get("end_date")) or None,
                address=pick_text(row.get("address")) or None,
                district=pick_region_name(row.get("district")),
                country=None,
                measure=measure,
                manufacturer_country=None,
                status_code=None,
                delivery_term=maybe_int(row.get("delivery_day")),
                term_payment_days=maybe_int(row.get("payment_day")),
            ))
        return evs

    def _build_contract_evidences(self, dataset: dict[str, Any], row: dict[str, Any]) -> list[Evidence]:
        raw_text = build_raw_text(
            [
                ("Manba", dataset["source_name"]),
                ("Shartnoma", row.get("number")),
                ("Buyurtmachi", row.get("customer", {}).get("title") if isinstance(row.get("customer"), dict) else None),
                ("Yetkazib beruvchi", row.get("producer", {}).get("title") if isinstance(row.get("producer"), dict) else None),
                ("Narx", row.get("price")),
                ("Sana", row.get("created_at")),
                ("Holat", row.get("status")),
            ]
        )
        customer = row.get("customer") if isinstance(row.get("customer"), dict) else {}
        producer = row.get("producer") if isinstance(row.get("producer"), dict) else {}
        
        payment_status = None
        status_val = row.get("status")
        if status_val == 1:
            payment_status = "Shartnoma ro'yxatdan o'tgan"
        elif status_val == 3:
            payment_status = "To'lov qilish kutilmoqda"
        elif status_val == 4:
            payment_status = "Bajarilmoqda"
        elif status_val == 5:
            payment_status = "Yakunlangan"
        elif status_val == 6:
            payment_status = "Bekor qilingan"
        elif status_val:
            payment_status = str(status_val)

        contract_file_path = None
        contract_id = row.get("id")
        created_at_str = row.get("created_at", "")
        created_at_d = "".join(filter(str.isdigit, created_at_str))
        
        lot_no = ""
        items = []
        if "order" in row:
            order = row.get("order") if isinstance(row.get("order"), dict) else {}
            lot_no = order.get("lot_number", "")
            items = [order]
        elif "auction" in row:
            auction = row.get("auction") if isinstance(row.get("auction"), dict) else {}
            lot_no = auction.get("lot", "")
            items = auction.get("auction_classifiers", [])
        elif "offer_request" in row:
            req = row.get("offer_request") if isinstance(row.get("offer_request"), dict) else {}
            lot_no = req.get("lot", "")
            items = req.get("offer_request_classifiers", [])
        elif "tender" in row:
            tender = row.get("tender") if isinstance(row.get("tender"), dict) else {}
            lot_no = tender.get("lot", "")
            items = tender.get("tender_classifiers", [])

        if contract_id and lot_no:
            t_param = "e"
            if dataset.get("contract_type") == "national-shop":
                t_param = "n"
            elif "auction" in dataset.get("source_name", ""):
                t_param = "a"
            elif "tender" in dataset.get("source_name", "") or "selection" in dataset.get("source_name", ""):
                t_param = "t"
            contract_file_path = f"{self.API_BASE}/common/default/contract-pdf-file?id={contract_id}&t={t_param}&d={created_at_d}&l={lot_no}"

        if not items:
            return [Evidence(
                source_name=dataset["source_name"],
                source_type=dataset["source_type"],
                source_url=self.SITE_URL,
                lot_id=str(row.get("id") or row.get("number") or ""),
                lot_display_no=pick_text(row.get("number")) or lot_no or None,
                product_name=pick_text(row.get("number")) or None,
                category_name="Tovarlar",
                condition=None,
                amount=None,
                deal_cost=maybe_float(row.get("price")),
                unit_price=None,
                currency=pick_text(row.get("currency")) or "UZS",
                region=None,
                provider_name=pick_text(producer.get("title")) or None,
                deal_date=pick_text(row.get("created_at")) or None,
                deal_status_name=pick_text(row.get("status")) or None,
                payment_status=payment_status,
                raw_payload=row,
                raw_text=raw_text,
                participants_count=None,
                customer_name=pick_text(customer.get("title")) or None,
                customer_inn=pick_text(customer.get("tin")),
                provider_inn=pick_text(producer.get("tin")),
                start_cost=maybe_float(row.get("price")),
                contract_file_path=contract_file_path,
                additional_protocol_file_path=None,
                procedure_type=pick_text(row.get("org_type")) or dataset["source_name"].split("/")[-1],
                contract_number=pick_text(row.get("number")) or None,
                begin_date=None,
                end_date=None,
                address=None,
                district=None,
                country=None,
                measure=None,
                manufacturer_country=None,
                status_code=None,
            )]

        evidences = []
        for item in items:
            product_log = item.get("product_log", {}) if isinstance(item.get("product_log"), dict) else item
            category_name = "Tovarlar"
            measure = None
            condition_parts = []
            
            product_props = product_log.get("classifier_properties", [])
            if isinstance(product_props, list):
                for prop in product_props:
                    if isinstance(prop, dict):
                        cp = prop.get("classifierProperties", {}) if "classifierProperties" in prop else prop.get("classifierProperty", {})
                        if isinstance(cp, dict):
                            title = cp.get("title", "") or cp.get("title_uz", "") or cp.get("title_ru", "")
                            title_en = cp.get("title_en", "")
                            option = cp.get("option", "") or cp.get("option_uz", "") or cp.get("option_ru", "")
                            if title == "Turi" or title_en == "Type":
                                category_name = option
                            elif title == "O'lchov birligi" or title_en == "Unit":
                                measure = option
                            elif title and option:
                                condition_parts.append(f"{title}: {option}")
                    
            props = item.get("classifier_properties", {})
            if isinstance(props, dict) and props.get("unit"):
                for unit in props.get("unit", []):
                    if isinstance(unit, dict):
                        cp = unit.get("classifierProperty", {})
                        if isinstance(cp, dict):
                            title = cp.get("title_uz", "") or cp.get("title_ru", "")
                            title_en = cp.get("title_en", "")
                            option = cp.get("option_uz", "") or cp.get("option_ru", "")
                            if title == "Turi" or title_en == "Type":
                                category_name = option
                            elif title == "O'lchov birligi" or title_en == "Unit":
                                measure = option
                            elif title and option:
                                condition_parts.append(f"{title}: {option}")
                        
            desc = pick_text(item.get("description")) or pick_text(product_log.get("description"))
            if desc:
                condition_parts.insert(0, f"Tovar tavsifi: {desc}")
                
            classifier_info = item.get("classifier", {}) if isinstance(item.get("classifier"), dict) else {}
            title = pick_text(product_log.get("title")) or pick_text(classifier_info.get("title_uz")) or pick_text(classifier_info.get("title_ru")) or pick_text(row.get("number"))
            
            amount = maybe_float(item.get("count")) or maybe_float(item.get("quantity")) or maybe_float(item.get("number_purchased"))
            start_cost = maybe_float(item.get("total_price")) or maybe_float(item.get("total_sum"))
            unit_price = maybe_float(item.get("unit_price")) or maybe_float(item.get("price"))
            offer_price = maybe_float(item.get("offer_price"))
            
            country = pick_text(item.get("country_of_origin"))
            
            ev = Evidence(
                source_name=dataset["source_name"],
                source_type=dataset["source_type"],
                source_url=self.SITE_URL,
                lot_id=str(row.get("id") or row.get("number") or ""),
                lot_display_no=pick_text(lot_no) or pick_text(row.get("number")) or None,
                product_name=title,
                category_name=category_name,
                condition="\n".join(condition_parts) if condition_parts else None,
                amount=amount,
                deal_cost=maybe_float(row.get("price")),
                unit_price=offer_price or unit_price,
                currency=pick_text(row.get("currency")) or "UZS",
                region=None,
                provider_name=pick_text(producer.get("title")) or None,
                deal_date=pick_text(row.get("created_at")) or None,
                deal_status_name=pick_text(row.get("status")) or None,
                payment_status=payment_status,
                raw_payload=row,
                raw_text=raw_text,
                participants_count=None,
                customer_name=pick_text(customer.get("title")) or None,
                customer_inn=pick_text(customer.get("tin")),
                provider_inn=pick_text(producer.get("tin")),
                start_cost=start_cost,
                contract_file_path=contract_file_path,
                additional_protocol_file_path=None,
                procedure_type=pick_text(row.get("org_type")) or dataset["source_name"].split("/")[-1],
                contract_number=pick_text(row.get("number")) or None,
                begin_date=None,
                end_date=None,
                address=None,
                district=None,
                country=country,
                measure=measure,
                manufacturer_country=country,
                status_code=None,
                term_payment_days=maybe_int(row.get("payment_days")),
                delivery_term=maybe_int(row.get("delivery_days")),
            )
            evidences.append(ev)
        return evidences

    async def fetch_dataset_page(
        self,
        client: httpx.AsyncClient,
        dataset: dict[str, Any],
        *,
        page_index: int,
        page_size: int,
    ) -> tuple[list[Evidence], bool]:
        # Helper to bulk filter rows that need detail fetching
        async def filter_rows_to_query(rows: list[dict[str, Any]], source_name: str) -> list[dict[str, Any]]:
            lot_ids = [str(r.get("id")) for r in rows if isinstance(r, dict) and r.get("id")]
            if not lot_ids or not hasattr(self, "repository") or not self.repository:
                return rows

            existing_statuses = await asyncio.to_thread(
                self.repository.get_existing_lots_status,
                source_name,
                lot_ids
            )

            from app.connectors.common import should_query_detail_api

            rows_to_query = []
            for r in rows:
                if not isinstance(r, dict):
                    continue
                lot_id = str(r.get("id") or "")
                if not lot_id:
                    rows_to_query.append(r)
                    continue

                existing = existing_statuses.get(lot_id)
                if not existing:
                    rows_to_query.append(r)
                    continue

                deal_date = r.get("inactive_date") or r.get("end_date") or r.get("deal_date")
                end_date = r.get("inactive_date") or r.get("end_date")
                if should_query_detail_api(existing, deal_date, end_date):
                    rows_to_query.append(r)

            skipped_count = len(rows) - len(rows_to_query)
            if skipped_count > 0:
                import logging
                logging.getLogger("tenderai.full_collector").info(
                    "ebirja connector (%s): skipped querying details for %d completed/active lots already in DB",
                    source_name, skipped_count
                )

            return rows_to_query

        kind = dataset["kind"]
        if kind == "shop":
            payload = await self._get(
                client,
                "shop/product/announce-list",
                params={"currentPage": page_index, "perPage": page_size, "platform_display": dataset["platform_display"]},
            )
            rows = (((payload.get("result") or {}).get("data")) if isinstance(payload.get("result"), dict) else []) or []
            
            detailed_rows = []
            rows_to_query = await filter_rows_to_query(rows, dataset["source_name"])
            for row in rows:
                if isinstance(row, dict) and "id" in row:
                    if row not in rows_to_query:
                        continue
                    try:
                        detail_payload = await self._get(client, "shop/product/product-view", params={"id": row["id"], "expand": "classifier.classifier_expenses.expense,regions"})
                        detail_row = (detail_payload.get("result") or {}) if isinstance(detail_payload, dict) else row
                        detailed_rows.append(detail_row if detail_row else row)
                    except Exception:
                        detailed_rows.append(row)
                else:
                    detailed_rows.append(row)
            rows = detailed_rows
            
            meta = ((payload.get("result") or {}).get("meta")) if isinstance(payload.get("result"), dict) else {}
            evidences = [self._build_shop_evidence(dataset, row) for row in rows if isinstance(row, dict)]
            page_count = maybe_int(meta.get("pageCount")) if isinstance(meta, dict) else None
            has_more = page_count is not None and page_index + 1 < page_count or len(rows) >= page_size
            return evidences, bool(has_more)

        if kind == "auction":
            payload = await self._get(
                client,
                "auction/auction/active",
                params={"currentPage": page_index, "perPage": page_size, "auction_type": dataset["auction_type"]},
            )
            rows = (((payload.get("result") or {}).get("data")) if isinstance(payload.get("result"), dict) else []) or []
            
            detailed_rows = []
            rows_to_query = await filter_rows_to_query(rows, dataset["source_name"])
            for row in rows:
                if isinstance(row, dict) and "id" in row:
                    if row not in rows_to_query:
                        continue
                    try:
                        detail_payload = await self._get(client, "auction/auction/auction-view", params={"id": row["id"]})
                        detail_row = (detail_payload.get("result") or {}) if isinstance(detail_payload, dict) else row
                        for k, v in detail_row.items():
                            row[k] = v
                        detailed_rows.append(row)
                    except Exception:
                        detailed_rows.append(row)
                else:
                    detailed_rows.append(row)
            rows = detailed_rows
            
            meta = ((payload.get("result") or {}).get("meta")) if isinstance(payload.get("result"), dict) else {}
            evidences = []
            for row in rows:
                if isinstance(row, dict):
                    evidences.extend(self._build_auction_evidences(dataset, row))
            page_count = maybe_int(meta.get("pageCount")) if isinstance(meta, dict) else None
            has_more = page_count is not None and page_index + 1 < page_count or len(rows) >= page_size
            return evidences, bool(has_more)

        if kind == "tender":
            all_rows: list[dict[str, Any]] = []
            has_more = False
            for state in dataset["states"]:
                payload = await self._get(
                    client,
                    "tender-v2/producer/active-lots",
                    params={"currentPage": page_index, "perPage": page_size, "type": dataset["type"], "state": state},
                )
                rows = (((payload.get("result") or {}).get("data")) if isinstance(payload.get("result"), dict) else []) or []
                
                detailed_rows = []
                rows_to_query = await filter_rows_to_query(rows, dataset["source_name"])
                for row in rows:
                    if isinstance(row, dict) and "id" in row:
                        if row not in rows_to_query:
                            continue
                        try:
                            detail_payload = await self._get(client, "tender-v2/producer/active-lots-view", params={"id": row["id"]})
                            detail_row = (detail_payload.get("result") or {}) if isinstance(detail_payload, dict) else row
                            for k, v in detail_row.items():
                                row[k] = v
                            detailed_rows.append(row)
                        except Exception:
                            detailed_rows.append(row)
                    else:
                        detailed_rows.append(row)
                rows = detailed_rows
                
                meta = ((payload.get("result") or {}).get("meta")) if isinstance(payload.get("result"), dict) else {}
                all_rows.extend(row for row in rows if isinstance(row, dict))
                page_count = maybe_int(meta.get("pageCount")) if isinstance(meta, dict) else None
                has_more = has_more or bool(page_count is not None and page_index + 1 < page_count or len(rows) >= page_size)
            evidences: list[Evidence] = []
            for row in all_rows:
                evidences.extend(self._build_tender_evidences(dataset, row))
            return evidences, has_more

        if kind == "offer-request":
            payload = await self._get(
                client,
                "offer-request/offer-request/announce-list",
                params={"currentPage": page_index, "perPage": page_size},
            )
            rows = (((payload.get("result") or {}).get("data")) if isinstance(payload.get("result"), dict) else []) or []
            
            detailed_rows = []
            rows_to_query = await filter_rows_to_query(rows, dataset["source_name"])
            for row in rows:
                if isinstance(row, dict) and "id" in row:
                    if row not in rows_to_query:
                        continue
                    try:
                        detail_payload = await self._get(client, "offer-request/offer-request/announce-view", params={"id": row["id"]})
                        detail_row = (detail_payload.get("result") or {}) if isinstance(detail_payload, dict) else row
                        for k, v in detail_row.items():
                            row[k] = v
                        detailed_rows.append(row)
                    except Exception:
                        detailed_rows.append(row)
                else:
                    detailed_rows.append(row)
            rows = detailed_rows
            
            meta = ((payload.get("result") or {}).get("meta")) if isinstance(payload.get("result"), dict) else {}
            evidences = []
            for row in rows:
                if isinstance(row, dict):
                    evidences.extend(self._build_offer_request_evidences(dataset, row))
            page_count = maybe_int(meta.get("pageCount")) if isinstance(meta, dict) else None
            has_more = page_count is not None and page_index + 1 < page_count or len(rows) >= page_size
            return evidences, bool(has_more)

        if kind == "contract-shop":
            payload = await self._get(
                client,
                "common/contract/external-shop",
                params={"type": dataset["contract_type"], "currentPage": page_index, "perPage": page_size},
            )
        elif kind == "contract-auction":
            payload = await self._get(
                client,
                "common/contract/external-auction",
                params={"auction_type": dataset["auction_type"], "currentPage": page_index, "perPage": page_size, "expand": "classifiers,moderating,history"},
            )
        elif kind == "contract-tender":
            payload = await self._get(
                client,
                "common/contract/external-tender",
                params={"type": dataset["type"], "currentPage": page_index, "perPage": page_size},
            )
        else:
            payload = await self._get(
                client,
                "common/contract/external-offer-request",
                params={"currentPage": page_index, "perPage": page_size, "expand": "classifiers,moderating,history"},
            )

        rows = (((payload.get("result") or {}).get("data")) if isinstance(payload.get("result"), dict) else []) or []
        
        if kind in ("contract-shop", "contract-auction", "contract-offer-request", "contract-tender"):
            detailed_rows = []
            rows_to_query = await filter_rows_to_query(rows, dataset["source_name"])
            for row in rows:
                if isinstance(row, dict) and "id" in row:
                    if row not in rows_to_query:
                        continue
                    try:
                        view_path = "common/contract/external-shop-view"
                        if kind == "contract-auction":
                            view_path = "common/contract/external-auction-view"
                        elif kind == "contract-offer-request":
                            view_path = "common/contract/external-offer-request-view"
                        elif kind == "contract-tender":
                            view_path = "common/contract/external-tender-view"
                        detail_payload = await self._get(client, view_path, params={"id": row["id"]})
                        detail_row = (detail_payload.get("result") or {}) if isinstance(detail_payload, dict) else row
                        for k, v in detail_row.items():
                            row[k] = v
                        detailed_rows.append(row)
                    except Exception:
                        detailed_rows.append(row)
                else:
                    detailed_rows.append(row)
            rows = detailed_rows
            
        meta = ((payload.get("result") or {}).get("meta")) if isinstance(payload.get("result"), dict) else {}
        evidences = []
        for row in rows:
            if isinstance(row, dict):
                evidences.extend(self._build_contract_evidences(dataset, row))
        page_count = maybe_int(meta.get("pageCount")) if isinstance(meta, dict) else None
        has_more = page_count is not None and page_index + 1 < page_count or len(rows) >= page_size
        return evidences, bool(has_more)
