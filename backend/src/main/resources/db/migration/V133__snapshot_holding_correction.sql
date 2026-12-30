-- =============================================================================================
-- V133: a member's correction of an imported position (US-07-44, #689)
-- =============================================================================================
-- "What does your broker show?" (S15 units check) and "Add cost basis": a member may correct the
-- units of an imported position and enter its cost basis. The corrected figures replace the
-- position's own (quantity, reported_value, reported_cost_basis and its currencies), so valuation,
-- gains and data checks read them like any other position's. What the statement said moves into the
-- statement_* columns on the first correction: the app shows it, removing the correction brings it
-- back, and an import or a rollback compares and changes the statement's figures only.
--
-- The value of corrected units is the statement's value in proportion to the units. A cost basis
-- the statement prints is the cost of the units it prints, so with other units it does not count
-- until the member enters one.
-- =============================================================================================

ALTER TABLE snapshot_holding
ADD COLUMN corrected_at TIMESTAMPTZ,
ADD COLUMN corrected_by UUID REFERENCES app_user (id),
ADD COLUMN cost_basis_entered BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN statement_quantity NUMERIC(28, 10),
ADD COLUMN statement_value NUMERIC(20, 4),
ADD COLUMN statement_cost_basis NUMERIC(20, 4),
ADD COLUMN statement_cost_basis_currency CHAR(3);

ALTER TABLE snapshot_holding
ADD CONSTRAINT chk_snapshot_holding_correction_recorded CHECK (
    (corrected_at IS NULL) = (corrected_by IS NULL)
    AND (corrected_at IS NULL) = (statement_quantity IS NULL)
    AND (
        corrected_at IS NOT NULL
        OR (
            NOT cost_basis_entered
            AND statement_value IS NULL
            AND statement_cost_basis IS NULL
            AND statement_cost_basis_currency IS NULL
        )
    )
);

ALTER TABLE snapshot_holding
ADD CONSTRAINT chk_snapshot_holding_entered_cost_basis CHECK (
    NOT cost_basis_entered
    OR (reported_cost_basis IS NOT NULL AND reported_cost_basis_currency IS NOT NULL)
);

-- The batch filled the statement's cost basis, which a correction may have set aside.
ALTER TABLE snapshot_holding
DROP CONSTRAINT chk_snapshot_holding_cost_basis_import_batch;

ALTER TABLE snapshot_holding
ADD CONSTRAINT chk_snapshot_holding_cost_basis_import_batch CHECK (
    cost_basis_import_batch_id IS NULL
    OR reported_cost_basis IS NOT NULL
    OR statement_cost_basis IS NOT NULL
);

COMMENT ON COLUMN snapshot_holding.corrected_at IS
'When a member last corrected the imported position; NULL if it stands as imported (#689).';
COMMENT ON COLUMN snapshot_holding.cost_basis_entered IS
'Whether reported_cost_basis was entered by a member instead of read from the statement (#689).';
COMMENT ON COLUMN snapshot_holding.statement_quantity IS
'The units the statement lists, for a corrected position; NULL if it stands as imported (#689).';
