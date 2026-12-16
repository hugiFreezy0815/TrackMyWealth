package com.trackmywealth.backend.dto;

/** The balances and cash flows included in a value history. */
public enum HistoryScope {
  WORKSPACE,
  PORTFOLIO,
  /** A fixed set of accounts, each in scope while active. */
  ACCOUNTS,
  /** One account over its whole life: archiving does not take it out of its own history. */
  ACCOUNT
}
