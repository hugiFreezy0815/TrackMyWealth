-- =============================================================================================
-- V129: a member's correction of an import preview row (US-07-43, #698)
-- =============================================================================================
-- Before the commit a member may correct a row's type, booking date, amount and description. The
-- corrected values replace the row's own (canonical_data, booking_date, amount, currency), so the
-- duplicate check, the commit and the reconciliation read them like any other row's. What the file
-- said moves into the file_* columns on the first correction: the preview shows it next to the
-- corrected values, and resetting the row brings it back. raw_data never changes.
--
-- An ERROR row can be corrected too. It is stored only once the ledger would take it, so a
-- corrected row is PARSED or DUPLICATE; file_error_* keep why the file's own row was refused.
-- file_canonical_data is NULL for a row the file left unreadable. Parsing the batch again replaces
-- its rows, and so drops their corrections.
--
-- left_out remembers that the member had left the row out when it was corrected. A corrected row
-- can become a duplicate, which is excluded anyway, and then a new row again: without the flag it
-- would come back included. Including the row clears it.
-- =============================================================================================

ALTER TABLE import_row_raw
ADD COLUMN corrected_at TIMESTAMPTZ,
ADD COLUMN corrected_by UUID REFERENCES app_user (id),
ADD COLUMN left_out BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN file_canonical_data JSONB,
ADD COLUMN file_error_code TEXT,
-- JSON, not JSONB: like error_args (V67), the arguments keep their order.
ADD COLUMN file_error_args JSON;

ALTER TABLE import_row_raw
ADD CONSTRAINT chk_import_row_raw_correction_recorded CHECK (
    (corrected_at IS NULL) = (corrected_by IS NULL)
    AND (
        corrected_at IS NOT NULL
        OR (
            file_canonical_data IS NULL
            AND file_error_code IS NULL
            AND file_error_args IS NULL
        )
    )
);

ALTER TABLE import_row_raw
ADD CONSTRAINT chk_import_row_raw_corrected_is_readable CHECK (
    corrected_at IS NULL OR parse_status IN ('PARSED', 'DUPLICATE')
);

ALTER TABLE import_row_raw
ADD CONSTRAINT chk_import_row_raw_left_out_excluded CHECK (
    NOT (left_out AND included)
);

-- A later import of the same booking is compared with what the file said about a corrected row
-- (ImportDuplicateService). Few rows are ever corrected.
CREATE INDEX idx_import_row_raw_corrected
ON import_row_raw (import_batch_id)
WHERE corrected_at IS NOT NULL;
