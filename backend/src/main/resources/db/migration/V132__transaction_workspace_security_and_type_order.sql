-- US-07-42 (#692): the workspace transaction list filtered by security or by type,
-- GET /api/v1/transactions?securityId=... and ?transactionType=...
--
-- Securities are shared master data and every workspace uses the same types, so V10's
-- idx_transaction_security and idx_transaction_type_date lead to every tenant's matching rows,
-- and row-level security then discards the others' (measured: 20,000 of 20,200 rows read). The
-- indexes below start with the workspace, as V114's and V115's do, and continue in the list's
-- default order.
--
-- They replace V10's two. Kept beside them, those were still chosen for some physical row orders:
-- the costs are close, and the planner does not know how few of a security's rows are the
-- workspace's. No other query reads by security or type alone: each is bound to accounts or to
-- the workspace as well.
--
-- The section filter needs no index: it becomes a list of accounts, which V115's serve.

CREATE INDEX idx_transaction_workspace_security_order
ON transaction (workspace_id, security_id, booking_date DESC, created_at DESC, id DESC)
WHERE deleted_at IS NULL AND security_id IS NOT NULL;

CREATE INDEX idx_transaction_workspace_type_order
ON transaction (workspace_id, transaction_type, booking_date DESC, created_at DESC, id DESC)
WHERE deleted_at IS NULL;

DROP INDEX idx_transaction_security;
DROP INDEX idx_transaction_type_date;
