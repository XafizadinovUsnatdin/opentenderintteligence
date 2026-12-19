-- Run as the table owner outside a transaction block.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tender_registry_trgm
    ON tender_evidences USING gin ((
        coalesce(lot_display_no, '') || ' ' || coalesce(product_name, '') || ' ' ||
        coalesce(customer_name, '') || ' ' || coalesce(customer_inn, '') || ' ' ||
        coalesce(condition, '') || ' ' || coalesce(category_name, '') || ' ' ||
        coalesce(product_code, '') || ' ' || coalesce(contract_number, '')
    ) gin_trgm_ops);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tender_registry_customer
    ON tender_evidences (customer_inn);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tender_registry_provider
    ON tender_evidences (provider_inn);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tender_registry_day
    ON tender_evidences (left(deal_date, 10));

ANALYZE tender_evidences;
