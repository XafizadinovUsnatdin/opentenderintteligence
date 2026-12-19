-- Run as the table owner, outside a transaction block.
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tender_evidences_ingested_id
    ON tender_evidences (ingested_at DESC NULLS LAST, id DESC);
