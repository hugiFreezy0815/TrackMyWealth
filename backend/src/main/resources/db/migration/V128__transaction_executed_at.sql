-- =============================================================================================
-- V128: a trade's verified execution time (#717)
-- =============================================================================================
-- trade_date, booking_date and settlement_date are calendar dates; created_at is when
-- TrackMyWealth recorded the row, which rows of one import share. Nothing so far ordered a
-- same-day buy and sell, so the cost basis from orders (#714) had to assume buys first.
--
-- executed_at is the instant the broker executed the order, set only when the source states it
-- and its time zone is known (a time without a resolvable offset stays out). It is optional: rows
-- recorded before, date-only sources and unresolved timestamps keep it null, and trade_date keeps
-- its meaning. Only a BUY or SELL is executed. Like trade_date, it is frozen once written: a
-- correction replaces the row (FR-LIF-004), and a restore or reversal copies it.
-- =============================================================================================

ALTER TABLE transaction
ADD COLUMN executed_at TIMESTAMPTZ,
ADD CONSTRAINT transaction_executed_at_trade_only CHECK (
    executed_at IS NULL OR transaction_type IN ('BUY', 'SELL')
);

-- V63's append-only protection, now also freezing executed_at.
CREATE OR REPLACE FUNCTION trg_transaction_append_only()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.amount IS DISTINCT FROM OLD.amount
        OR NEW.currency IS DISTINCT FROM OLD.currency
        OR NEW.quantity IS DISTINCT FROM OLD.quantity
        OR NEW.unit_price IS DISTINCT FROM OLD.unit_price
        OR NEW.fee_amount IS DISTINCT FROM OLD.fee_amount
        OR NEW.fx_rate_to_account_currency IS DISTINCT FROM OLD.fx_rate_to_account_currency
        OR NEW.fx_rate_date IS DISTINCT FROM OLD.fx_rate_date
        OR NEW.fx_rate_estimated IS DISTINCT FROM OLD.fx_rate_estimated
        OR NEW.related_transaction_id IS DISTINCT FROM OLD.related_transaction_id
        OR NEW.booking_date IS DISTINCT FROM OLD.booking_date
        OR NEW.value_date IS DISTINCT FROM OLD.value_date
        OR NEW.trade_date IS DISTINCT FROM OLD.trade_date
        OR NEW.settlement_date IS DISTINCT FROM OLD.settlement_date
        OR NEW.account_id IS DISTINCT FROM OLD.account_id
        OR NEW.security_id IS DISTINCT FROM OLD.security_id
        OR NEW.transaction_type IS DISTINCT FROM OLD.transaction_type
        OR NEW.gross_amount IS DISTINCT FROM OLD.gross_amount
        OR NEW.net_amount IS DISTINCT FROM OLD.net_amount
        OR NEW.tax_withheld_amount IS DISTINCT FROM OLD.tax_withheld_amount
        OR NEW.replaces_transaction_id IS DISTINCT FROM OLD.replaces_transaction_id
        OR NEW.corrects_transaction_id IS DISTINCT FROM OLD.corrects_transaction_id
        OR NEW.restores_transaction_id IS DISTINCT FROM OLD.restores_transaction_id
        OR NEW.reconciliation_result_id IS DISTINCT FROM OLD.reconciliation_result_id
        OR NEW.executed_at IS DISTINCT FROM OLD.executed_at
    THEN
        RAISE EXCEPTION 'transaction_ledger_append_only: financial or lineage fields of transaction % cannot be updated in place (RULE-024/FR-TRX-007). Void and insert a replacement instead (FR-LIF-002/004).',
            OLD.id USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
