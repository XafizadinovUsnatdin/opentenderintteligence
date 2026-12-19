WITH etender_rows AS MATERIALIZED (
    SELECT id, lot_id, btrim(customer_inn) AS buyer, btrim(provider_inn) AS supplier,
           payload.value ->> 'type_name' AS method,
           payload.value ->> 'deal_id' AS deal_id,
           payload.value ->> 'deal_cost' AS lot_cost,
           lower(btrim(regexp_replace(coalesce(product_name, ''), '\s+', ' ', 'g'))) AS product,
           CASE WHEN pg_input_is_valid(left(deal_date, 10), 'date')
                THEN left(deal_date, 10)::date END AS deal_day,
           CASE WHEN pg_input_is_valid(begin_date, 'timestamp')
                THEN begin_date::timestamp END AS opens_at,
           CASE WHEN pg_input_is_valid(end_date, 'timestamp')
                THEN end_date::timestamp END AS closes_at,
           deal_status_name AS status, participants_count, start_cost,
           upper(btrim(currency)) AS currency, advance_payment_perc
    FROM tender_evidences
    -- PostgreSQL jsonb rejects an escaped NUL even in an unrelated field.
    -- Preserve literal backslash sequences and the other source fields.
    CROSS JOIN LATERAL (
        SELECT CASE WHEN strpos(raw_payload_json::text, $escape$\u$escape$) = 0
                    THEN raw_payload_json::jsonb
                    WHEN pg_input_is_valid(clean, 'jsonb') THEN clean::jsonb END AS value
        FROM (SELECT regexp_replace(raw_payload_json::text, $nul$(?<!\\)((?:\\\\)*)\\u0000$nul$, $backref$\1$backref$, 'g') AS clean) raw
        OFFSET 0
    ) payload
    WHERE source_name = 'etender.uzex.uz' AND nullif(btrim(lot_id), '') IS NOT NULL
),
awarded AS MATERIALIZED (
    SELECT min(id) AS record_id, lot_id, max(buyer) AS buyer, max(supplier) AS supplier,
           max(method) AS method, max(participants_count) AS participants,
           max(start_cost) AS start_cost,
           CASE WHEN pg_input_is_valid(max(lot_cost), 'numeric')
                THEN max(lot_cost)::numeric END AS contract_cost,
           max(opens_at) AS opens_at, max(closes_at) AS closes_at,
           CASE WHEN count(DISTINCT advance_payment_perc) = 1 THEN max(advance_payment_perc) END AS advance
    FROM etender_rows
    WHERE status IN ('Ғолиб томонидан қабул қилинган (Амалга ошган)', 'Бажарилган')
      AND method IN ('Tender', 'Eng yaxshi takliflarni tanlash')
      AND buyer ~ '^[0-9]{9}$' AND supplier ~ '^[0-9]{9}$'
    GROUP BY lot_id
    HAVING count(DISTINCT buyer) = 1 AND count(DISTINCT supplier) = 1
       AND count(DISTINCT method) = 1 AND count(DISTINCT participants_count) = 1
       AND count(DISTINCT deal_id) = 1 AND count(DISTINCT currency) = 1
       AND count(DISTINCT lot_cost) = 1 AND count(DISTINCT start_cost) = 1
       AND count(DISTINCT opens_at) = 1 AND count(DISTINCT closes_at) = 1
),
concentration AS (
    SELECT record_id, 'supplier_concentration' AS rule,
           jsonb_build_object('wins', wins, 'awards', awards) AS facts
    FROM (
        SELECT record_id, count(*) OVER (PARTITION BY buyer, method) AS awards,
               count(*) OVER (PARTITION BY buyer, method, supplier) AS wins
        FROM awarded
    ) totals
    WHERE awards >= 10 AND wins * 10 >= awards * 7
),
product_sets AS MATERIALIZED (
    SELECT min(id) AS record_id, lot_id, max(buyer) AS buyer, max(method) AS method,
           max(deal_day) AS deal_day, max(status) AS status,
           string_agg(DISTINCT product, '|' ORDER BY product) AS products
    FROM etender_rows
    WHERE buyer ~ '^[0-9]{9}$' AND product <> ''
    GROUP BY lot_id
    HAVING count(DISTINCT buyer) = 1 AND count(DISTINCT method) = 1
       AND count(DISTINCT status) = 1 AND count(DISTINCT deal_day) = 1
),
followups AS (
    SELECT a.record_id, 'similar_after_cancellation' AS rule,
           jsonb_build_object('matches', count(*), 'days', min(b.deal_day - a.deal_day),
             'related_ids', (array_agg(b.record_id ORDER BY b.deal_day, b.record_id))[1:5]) AS facts
    FROM product_sets a
    JOIN product_sets b ON (a.buyer, a.method, a.products) = (b.buyer, b.method, b.products)
      AND b.deal_day BETWEEN a.deal_day + 1 AND a.deal_day + 30
    WHERE a.status = 'Шартнома бекор қилинган'
      AND b.status IN ('Ғолиб томонидан қабул қилинган (Амалга ошган)', 'Бажарилган')
    GROUP BY a.record_id
),
shop AS MATERIALIZED (
    SELECT id, source_name, lot_id, btrim(customer_inn) AS buyer, btrim(provider_inn) AS supplier,
           btrim(product_code) AS code, left(deal_date, 10)::date AS deal_day, deal_cost
    FROM tender_evidences
    WHERE source_name IN ('xarid.uzex.uz', 'xarid.uzex.uz/national')
      AND nullif(btrim(lot_id), '') IS NOT NULL AND nullif(btrim(product_code), '') IS NOT NULL
      AND customer_inn ~ '^[0-9]{9}$' AND provider_inn ~ '^[0-9]{9}$'
      AND pg_input_is_valid(left(deal_date, 10), 'date') AND deal_cost > 0 AND currency = 'UZS'
      AND deal_status_name IN ('Поставлена', 'Оплачена', 'Поставлена (Восстановлена)')
),
clusters AS (
    SELECT DISTINCT ON (a.source_name, a.buyer, a.supplier, a.code)
           a.id AS record_id, 'purchase_cluster' AS rule,
           jsonb_build_object('lots', count(DISTINCT b.lot_id), 'days', 7,
             'related_ids', (array_agg(DISTINCT b.id ORDER BY b.id) FILTER (WHERE b.id <> a.id))[1:5]) AS facts
    FROM shop a
    JOIN shop b ON (a.source_name, a.buyer, a.supplier, a.code) =
                   (b.source_name, b.buyer, b.supplier, b.code)
       AND b.deal_day BETWEEN a.deal_day AND a.deal_day + 6
    GROUP BY a.source_name, a.buyer, a.supplier, a.code, a.id, a.deal_day
    HAVING count(DISTINCT b.lot_id) >= 3 AND count(DISTINCT b.deal_day) >= 2
       AND min(b.deal_cost) / max(b.deal_cost) >= 0.8
    ORDER BY a.source_name, a.buyer, a.supplier, a.code, a.deal_day, a.id
),
first_purchases AS (
    SELECT DISTINCT ON (source_name, buyer, supplier, code) *
    FROM shop
    ORDER BY source_name, buyer, supplier, code, deal_day, id
),
purchase_jumps AS (
    SELECT DISTINCT ON (a.id) b.id AS record_id, 'purchase_jump' AS rule,
           jsonb_build_object('days', b.deal_day - a.deal_day,
             'ratio', round((b.deal_cost / a.deal_cost)::numeric, 1),
             'related_ids', jsonb_build_array(a.id)) AS facts
    FROM first_purchases a
    JOIN shop b ON (a.source_name, a.buyer, a.supplier, a.code) =
                   (b.source_name, b.buyer, b.supplier, b.code)
       AND b.deal_day BETWEEN a.deal_day + 1 AND a.deal_day + 90
       AND b.deal_cost >= 5 * a.deal_cost
    ORDER BY a.id, b.deal_day, b.id
),
signals AS MATERIALIZED (
    SELECT record_id, 'single_bid' AS rule, '{}'::jsonb AS facts FROM awarded WHERE participants = 1
    UNION ALL SELECT * FROM concentration
    UNION ALL SELECT * FROM followups
    UNION ALL SELECT * FROM clusters
    UNION ALL SELECT * FROM purchase_jumps
    UNION ALL
    SELECT record_id, 'near_start_price', jsonb_build_object('start', start_cost, 'total', contract_cost)
    FROM awarded
    WHERE start_cost > 0 AND contract_cost BETWEEN start_cost * 0.99 AND start_cost
    UNION ALL
    SELECT record_id, 'high_advance', jsonb_build_object('percent', advance)
    FROM awarded WHERE advance BETWEEN 50 AND 100
    UNION ALL
    SELECT min(id), 'same_tax_id', '{}'::jsonb
    FROM tender_evidences
    WHERE customer_inn ~ '^[0-9]{9}$' AND customer_inn = provider_inn
    GROUP BY source_name, coalesce(nullif(lot_id, ''), id::text)
),
flagged AS (
    SELECT record_id, jsonb_agg(jsonb_build_object('code', rule, 'facts', facts) ORDER BY rule) AS reasons
    FROM signals GROUP BY record_id
),
related_ids AS (
    SELECT DISTINCT jsonb_array_elements_text(facts -> 'related_ids')::bigint AS id FROM signals
),
method_summary AS (
    SELECT method, count(*) AS reviewed, count(*) FILTER (WHERE participants = 1) AS single_bid,
           count(*) FILTER (WHERE closes_at > opens_at AND closes_at - opens_at <= interval '48 hours') AS short_window
    FROM awarded GROUP BY method
)
SELECT jsonb_build_object(
    'cohort', (
        SELECT coalesce(jsonb_agg(item), '[]') FROM (
        SELECT jsonb_build_array(a.record_id, a.buyer, a.supplier,
            e.deal_day, a.contract_cost, a.participants, a.method, a.start_cost,
            a.advance, extract(epoch from (a.closes_at - a.opens_at))/3600,
            e.product, false) AS item
        FROM awarded a JOIN etender_rows e ON a.record_id = e.id
        WHERE e.currency = 'UZS' AND e.deal_day IS NOT NULL AND a.contract_cost > 0
        UNION ALL
        SELECT jsonb_build_array(min(id),min(buyer),min(supplier),min(deal_day),
            min(lot_cost),min(participants_count),min(method),min(start_cost),
            CASE WHEN count(DISTINCT advance_payment_perc)=1 THEN min(advance_payment_perc) END,
            NULL,NULL,true)
        FROM etender_rows
        WHERE status='Шартнома бекор қилинган' AND currency='UZS'
          AND buyer ~ '^[0-9]{9}$' AND supplier ~ '^[0-9]{9}$'
          AND method IN ('Tender', 'Eng yaxshi takliflarni tanlash') AND deal_day IS NOT NULL
        GROUP BY lot_id
        HAVING count(DISTINCT (buyer,supplier,method,deal_id,lot_cost,deal_day))=1
        ) sample
    ),
    'methods', (SELECT coalesce(jsonb_agg(to_jsonb(method_summary) ORDER BY method), '[]') FROM method_summary),
    'related', (
        SELECT coalesce(jsonb_object_agg(e.id, jsonb_build_object(
            'lot', coalesce(nullif(e.lot_display_no, ''), e.lot_id, e.id::text),
            'url', e.source_url, 'date', left(e.deal_date, 10), 'source', e.source_name
        )), '{}')
        FROM related_ids r JOIN tender_evidences e ON e.id = r.id
    ),
    'lots', (
        SELECT coalesce(jsonb_agg(
            jsonb_build_object(
                'id', e.id, 'source', e.source_name, 'lot', coalesce(nullif(e.lot_display_no, ''), e.lot_id, e.id::text),
                'url', e.source_url, 'product', e.product_name, 'buyer', e.customer_name, 'supplier', e.provider_name,
                'buyer_stir', e.customer_inn, 'supplier_stir', e.provider_inn, 'date', left(e.deal_date, 10),
                'status', e.deal_status_name, 'method', a.method, 'participants', coalesce(a.participants, e.participants_count),
                'amount', CASE WHEN e.source_name = 'etender.uzex.uz'
                    THEN CASE WHEN pg_input_is_valid(normalized.lot_cost, 'numeric')
                         THEN normalized.lot_cost::numeric END
                    ELSE e.deal_cost END,
                'currency', e.currency, 'contract_url', e.contract_file_path,
                'protocol_url', e.additional_protocol_file_path, 'reasons', f.reasons
            ) ORDER BY e.deal_date DESC NULLS LAST, e.id DESC), '[]')
        FROM flagged f
        JOIN tender_evidences e ON e.id = f.record_id
        LEFT JOIN awarded a ON a.record_id = e.id
        LEFT JOIN etender_rows normalized ON normalized.id = e.id
    )
) AS analysis
