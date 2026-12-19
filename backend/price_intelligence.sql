WITH items AS MATERIALIZED (
    SELECT min(id) AS id, btrim(lot_id) AS lot_id,
           min(coalesce(nullif(btrim(lot_display_no), ''), btrim(lot_id))) AS lot,
           min(source_url) AS url, min(customer_name) AS buyer_name, btrim(customer_inn) AS buyer,
           btrim(product_code) AS code, min(product_name) AS product, lower(btrim(measure)) AS unit,
           upper(btrim(currency)) AS currency, left(deal_date, 10)::date AS day, amount AS quantity,
           unit_price, CASE WHEN count(DISTINCT deal_cost) = 1 THEN min(deal_cost) END AS lot_total
    FROM tender_evidences
    WHERE source_name = 'xarid.uzex.uz/auction' AND deal_status_name = 'Договор Зарегистрирован'
      AND nullif(btrim(lot_id), '') IS NOT NULL AND btrim(customer_inn) ~ '^[0-9]{9}$'
      AND nullif(btrim(product_code), '') IS NOT NULL AND nullif(btrim(measure), '') IS NOT NULL
      AND nullif(btrim(currency), '') IS NOT NULL AND amount > 0 AND unit_price > 0
      AND pg_input_is_valid(left(deal_date, 10), 'date')
    GROUP BY btrim(lot_id), btrim(customer_inn), btrim(product_code), lower(btrim(measure)),
             upper(btrim(currency)), left(deal_date, 10)::date, amount, unit_price
),
history AS (
    SELECT target.id, peer.lot_id, min(peer.buyer) AS buyer, min(peer.lot) AS lot,
           min(peer.url) AS url, min(peer.day) AS day,
           percentile_cont(0.5) WITHIN GROUP (ORDER BY peer.unit_price) AS price
    FROM items target
    JOIN items peer ON (peer.code, peer.unit, peer.currency) = (target.code, target.unit, target.currency)
      AND peer.day >= target.day - 180 AND peer.day < target.day
      AND peer.quantity BETWEEN target.quantity * 0.5 AND target.quantity * 2
      AND peer.buyer <> target.buyer AND peer.lot_id <> target.lot_id
    GROUP BY target.id, peer.lot_id
),
reference_prices AS (
    SELECT id, count(*) AS sample_size, count(DISTINCT buyer) AS buyer_count,
           percentile_cont(0.5) WITHIN GROUP (ORDER BY price) AS median,
           percentile_cont(0.25) WITHIN GROUP (ORDER BY price) AS q1,
           percentile_cont(0.75) WITHIN GROUP (ORDER BY price) AS q3,
           jsonb_agg(jsonb_build_object('lot', lot, 'url', url, 'day', day, 'unit_price', price)
                     ORDER BY day DESC, lot_id) AS peers
    FROM history GROUP BY id
    HAVING count(*) >= 5 AND count(DISTINCT buyer) >= 3
),
assessments AS (
    SELECT i.id, r.median, r.sample_size, r.buyer_count,
           r.q1 - 1.5 * (r.q3 - r.q1) AS lower_bound,
           r.q3 + 1.5 * (r.q3 - r.q1) AS upper_bound,
           (i.unit_price / r.median - 1) * 100 AS difference_pct,
           r.peers
    FROM items i JOIN reference_prices r USING (id)
),
signals AS (
    SELECT a.* FROM assessments a JOIN items i USING (id)
    WHERE (a.difference_pct >= 25 AND i.unit_price > a.upper_bound)
       OR (a.difference_pct <= -25 AND i.unit_price < a.lower_bound)
)
SELECT coalesce(jsonb_agg(to_jsonb(i) || jsonb_build_object('signal', to_jsonb(s) - 'id')
                        ORDER BY i.day DESC, i.id DESC), '[]')
FROM items i LEFT JOIN signals s USING (id)
