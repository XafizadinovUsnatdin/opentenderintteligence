WITH eligible AS MATERIALIZED (
    SELECT id, source_name AS source, btrim(lot_id) AS lot_id,
           coalesce(nullif(btrim(lot_display_no), ''), btrim(lot_id)) AS lot,
           source_url AS url, btrim(customer_inn) AS buyer,
           CASE WHEN btrim(provider_inn) ~ '^[0-9]{9}$' THEN btrim(provider_inn) END AS supplier,
           nullif(btrim(provider_name), '') AS supplier_name,
           nullif(btrim(product_name), '') AS product,
           CASE WHEN pg_input_is_valid(left(deal_date, 10), 'date')
                THEN left(deal_date, 10)::date END AS day,
           CASE upper(btrim(currency))
               WHEN 'СУМ' THEN 'UZS' WHEN 'ДОЛЛАР' THEN 'USD' WHEN 'ЕВРО' THEN 'EUR'
               WHEN 'РУБЛЬ' THEN 'RUB' WHEN 'ЮАНЬ' THEN 'CNY'
               ELSE nullif(upper(btrim(currency)), '') END AS currency,
           CASE WHEN source_name = 'etender.uzex.uz' THEN
               CASE WHEN pg_input_is_valid(raw_payload_json::jsonb ->> 'deal_cost', 'numeric')
                    THEN (raw_payload_json::jsonb ->> 'deal_cost')::numeric END
               ELSE deal_cost END AS total,
           CASE WHEN source_name = 'etender.uzex.uz' THEN raw_payload_json::jsonb ->> 'type_name'
                WHEN source_name = 'xarid.uzex.uz/auction' THEN 'auction'
                WHEN source_name = 'xarid.uzex.uz/national' THEN 'national'
                ELSE 'shop' END AS method,
           nullif(participants_count, 0) AS participants,
           nullif(btrim(product_code), '') AS code, nullif(lower(btrim(measure)), '') AS unit,
           nullif(btrim(region), '') AS region, amount AS quantity, unit_price
    FROM tender_evidences
    WHERE btrim(customer_inn) = ANY(CAST(:buyers AS text[]))
      AND nullif(btrim(lot_id), '') IS NOT NULL
      AND (
          (source_name = 'etender.uzex.uz' AND deal_status_name IN ('Ғолиб томонидан қабул қилинган (Амалга ошган)', 'Бажарилган'))
          OR (source_name = 'xarid.uzex.uz/auction' AND deal_status_name = 'Договор Зарегистрирован')
          OR (source_name IN ('xarid.uzex.uz', 'xarid.uzex.uz/national')
              AND deal_status_name IN ('Поставлена', 'Поставлена (Восстановлена)', 'Оплачена'))
      )
),
canonical AS (
    SELECT source, lot_id, min(lot) AS lot, min(url) AS url, min(buyer) AS buyer,
           CASE WHEN count(DISTINCT supplier) = 1 THEN min(supplier) END AS supplier,
           min(supplier_name) AS supplier_name,
           CASE WHEN count(DISTINCT product) > 1 THEN NULL ELSE min(product) END AS product,
           count(DISTINCT product) AS product_count,
           CASE WHEN count(DISTINCT day) = 1 THEN min(day) END AS day,
           CASE WHEN count(DISTINCT currency) = 1 THEN min(currency) END AS currency,
           CASE WHEN count(DISTINCT total) = 1 AND min(total) > 0 THEN min(total) END AS total,
           coalesce(min(method), 'unknown') AS method,
           CASE WHEN min(method) IN ('Tender', 'Eng yaxshi takliflarni tanlash', 'auction')
                     AND count(DISTINCT participants) = 1 AND min(participants) > 0 THEN min(participants)
           END AS participants
    FROM eligible
    GROUP BY source, lot_id
    HAVING count(DISTINCT buyer) = 1 AND count(DISTINCT method) <= 1
),
lots AS MATERIALIZED (
    SELECT * FROM canonical
    WHERE (:method = '' OR method = :method)
      AND (CAST(:start AS date) IS NULL OR day >= CAST(:start AS date))
      AND (CAST(:finish AS date) IS NULL OR day <= CAST(:finish AS date))
),
prices AS (
    SELECT DISTINCT l.source, l.lot_id, l.lot, l.url, l.buyer, l.day, l.currency, l.method,
           e.code, e.unit, e.region, e.product, e.quantity, e.unit_price,
           to_char(l.day, 'YYYY-MM') AS month
    FROM lots l JOIN eligible e USING (source, lot_id, buyer)
    WHERE e.code IS NOT NULL AND e.unit IS NOT NULL AND e.quantity > 0 AND e.unit_price > 0
      AND l.currency IS NOT NULL AND l.day IS NOT NULL
),
matched_prices AS (
    SELECT code, unit, currency, method, region, month, min(product) AS product,
           jsonb_agg(to_jsonb(prices) ORDER BY day DESC, lot_id, buyer, unit_price, quantity) AS evidence,
           count(DISTINCT buyer) AS buyer_count
    FROM prices
    GROUP BY code, unit, currency, method, region, month
    HAVING count(DISTINCT buyer) >= 2
)
SELECT jsonb_build_object(
    'lots', coalesce((SELECT jsonb_agg(to_jsonb(lots) ORDER BY day DESC NULLS LAST, source, lot_id) FROM lots), '[]'),
    'prices', coalesce((SELECT jsonb_agg(to_jsonb(matched_prices) ORDER BY month DESC, buyer_count DESC, code, unit, currency, method, region) FROM matched_prices), '[]')
)
