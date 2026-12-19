WITH named_rows AS (
    SELECT source_name AS source, btrim(customer_inn) AS stir,
           nullif(btrim(customer_name), '') AS name,
           CASE WHEN btrim(provider_inn) ~ '^[0-9]{9}$' THEN btrim(provider_inn) END AS supplier,
           coalesce(nullif(btrim(lot_id), ''), record_key) AS lot,
           left(deal_date, 4) AS year
    FROM tender_evidences
    WHERE btrim(customer_inn) ~ '^[0-9]{9}$'
),
buyers AS MATERIALIZED (
    SELECT stir, coalesce(max(name), stir) AS name,
           count(DISTINCT (source, lot)) AS lots,
           count(DISTINCT supplier) AS suppliers, count(DISTINCT source) AS sources
    FROM named_rows GROUP BY stir
),
annual AS (
    SELECT year, count(DISTINCT stir) AS buyers
    FROM named_rows WHERE year ~ '^[0-9]{4}$' GROUP BY year
)
SELECT jsonb_build_object(
    'by_lots', (SELECT coalesce(jsonb_agg(to_jsonb(b) ORDER BY lots DESC, stir), '[]')
                FROM (SELECT * FROM buyers ORDER BY lots DESC, stir LIMIT 20) b),
    'by_suppliers', (SELECT coalesce(jsonb_agg(to_jsonb(b) ORDER BY suppliers DESC, lots DESC, stir), '[]')
                     FROM (SELECT * FROM buyers ORDER BY suppliers DESC, lots DESC, stir LIMIT 20) b),
    'by_year', (SELECT coalesce(jsonb_object_agg(year, buyers), '{}') FROM annual)
)
