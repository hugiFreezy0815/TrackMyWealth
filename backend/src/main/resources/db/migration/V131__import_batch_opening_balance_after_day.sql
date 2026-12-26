-- =============================================================================================
-- V131: whether a statement's opening balance includes its own day's bookings (US-07-45, #699)
-- =============================================================================================
-- The data checks compare a statement's opening balance with the closing balance of the one before
-- it. A camt.053's previous closing balance includes the bookings of its day; for most other files
-- that is not known, which FALSE says. Batches imported before this migration stay unknown.
-- =============================================================================================

ALTER TABLE import_batch
ADD COLUMN opening_balance_after_day BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE import_batch
ADD CONSTRAINT chk_import_batch_opening_balance_after_day CHECK (
    NOT opening_balance_after_day OR opening_balance IS NOT NULL
);

COMMENT ON COLUMN import_batch.opening_balance_after_day IS
'US-07-45 (#699): the opening balance is known to include its own day''s bookings.';
