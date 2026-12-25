-- =============================================================================================
-- V130: a member confirms the units of a holdings snapshot (US-07-45, #699)
-- =============================================================================================
-- "Do the units match your broker?" (S15 units check): the answer "all match" belongs to the
-- snapshot, so every member sees it on every device. It covers the units only. The application
-- withdraws it when the snapshot's units change; cost basis, prices and cash do not affect it.
--
-- V129 is taken by #698; the two are independent, so either may be applied first (out-of-order).
-- =============================================================================================

ALTER TABLE account_snapshot
ADD COLUMN units_confirmed_at TIMESTAMPTZ,
ADD COLUMN units_confirmed_by UUID REFERENCES app_user (id);

ALTER TABLE account_snapshot
ADD CONSTRAINT chk_account_snapshot_units_confirmation CHECK (
    (units_confirmed_at IS NULL) = (units_confirmed_by IS NULL)
);

COMMENT ON COLUMN account_snapshot.units_confirmed_at IS
'US-07-45 (#699): when a member confirmed that the units match the broker; NULL when not confirmed.';
