// Generated from api/openapi.yaml by `npm run api:types` (scripts/generate-api-types.mjs).
// Do not edit by hand: change the backend, regenerate the contract, then run the script.
import type { DecimalString } from './decimal';

export interface paths {
  '/api/v1/accounts': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the workspace's accounts with their current value
     * @description Active accounts of the workspace, or archived accounts with archived=true, oldest first. Amounts are signed (assets positive, liabilities negative) and come from the same valuation as net worth. Fixed order: createdAt ascending, then id ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listAccounts'];
    put?: never;
    /** Create an account */
    post: operations['createAccount'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read an account */
    get: operations['getAccount'];
    /** Change an account's name and details */
    put: operations['updateAccount'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/amortisation-schedule': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List a loan's amortisation schedule */
    get: operations['listAmortisationEntries'];
    put?: never;
    /** Add an amortisation schedule entry */
    post: operations['createAmortisationEntry'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/amortisation-schedule/{entryId}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Replace an amortisation schedule entry */
    put: operations['replaceAmortisationEntry'];
    post?: never;
    /** Delete an amortisation schedule entry */
    delete: operations['deleteAmortisationEntry'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/archive': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Archive an account */
    post: operations['archiveAccount'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/balance': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** An account's current value */
    get: operations['getAccountBalance'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/history': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** An account's historical value and period change */
    get: operations['getAccountHistory'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/identifier': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read an account's masked identifiers */
    get: operations['getAccountIdentifier'];
    /** Register an account's IBAN, card number or contract number */
    put: operations['setAccountIdentifier'];
    post?: never;
    /** Remove an account's identifiers */
    delete: operations['clearAccountIdentifier'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/identifier/from-import': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Take an account's identifier from an imported file */
    put: operations['setAccountIdentifierFromImport'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List an account's imports */
    get: operations['listImportBatches'];
    put?: never;
    /** Upload a statement file for import */
    post: operations['createImportBatch'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read an import */
    get: operations['getImportBatch'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/account-proposal': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Propose a new account from an import */
    post: operations['proposeAccountFromImportBatch'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/commit': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Book an import's rows */
    post: operations['commitImportBatch'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/confirm-account': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Confirm the account an import belongs to */
    post: operations['confirmImportBatchAccount'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/discard': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Discard an import that was not booked */
    post: operations['discardImportBatch'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/errors.csv': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Download an import's row errors as CSV */
    get: operations['getImportBatchErrors'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/parse': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Read an uploaded file into rows to preview */
    post: operations['parseImportBatch'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/rollback': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Undo a booked import */
    post: operations['rollbackImportBatch'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/rows': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List an import's preview rows */
    get: operations['listImportBatchRows'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/rows/{rowNumber}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Include or leave out one preview row */
    patch: operations['setImportRowIncluded'];
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/imports/{batchId}/rows/{rowNumber}/correction': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Correct one preview row */
    put: operations['correctImportRow'];
    post?: never;
    /** Reset one preview row to the file's values */
    delete: operations['resetImportRowCorrection'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/opening-balance': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read an account's opening balance */
    get: operations['getOpeningBalance'];
    /** Replace an account's opening balance */
    put: operations['replaceOpeningBalance'];
    /** Record an account's opening balance */
    post: operations['recordOpeningBalance'];
    /** Delete an account's opening balance */
    delete: operations['deleteOpeningBalance'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/positions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read positions from the account's newest holdings snapshot */
    get: operations['getAccountPositions'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/reassign-portfolio': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Move an account to another portfolio */
    post: operations['reassignAccountPortfolio'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/reconciliations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List an account's reconciliation results */
    get: operations['listReconciliations'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/reconciliations/{resultId}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read a reconciliation result */
    get: operations['getReconciliation'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/reconciliations/{resultId}/accept': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Accept a difference with an adjusting entry */
    post: operations['acceptReconciliation'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/reconciliations/{resultId}/dismiss': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Dismiss a difference */
    post: operations['dismissReconciliation'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/reconciliations/{resultId}/reopen': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Reopen an accepted or dismissed difference */
    post: operations['reopenReconciliation'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/repayments': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List a loan's repayments */
    get: operations['listLoanRepayments'];
    put?: never;
    /** Record a loan repayment */
    post: operations['recordLoanRepayment'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/repayments/yearly-totals': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Sum a loan's repayments per calendar year
     * @description Principal and interest paid per calendar year of booking date, newest year first, from the repayments the list returns. A payment with an unknown split adds to amountPaid and unknownSplitAmount only; principalPaid and interestPaid are null when no payment of the year has a known split. splitEstimated flags a year with any estimated split.
     */
    get: operations['getLoanRepaymentYearlyTotals'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/restore': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Restore an archived account */
    post: operations['restoreAccount'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/savings-pocket': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * Link another account as the account's savings pocket
     * @description The next import commits book the account's savings pocket moves on this account, e.g. after the pocket an import created was archived. The pocket must be an active account in the account's currency that holds transactions, is no card or loan and has no pocket of its own (422 SAVINGS_POCKET_UNSUITABLE), and no other account's pocket (409 SAVINGS_POCKET_IN_USE). A card, a loan, an account without transactions or another account's pocket can have none (422 SAVINGS_POCKET_NOT_APPLICABLE). A link is replaced, never removed.
     */
    put: operations['linkAccountSavingsPocket'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/snapshots': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List an account's snapshots */
    get: operations['listAccountSnapshots'];
    put?: never;
    /** Record a balance or holdings snapshot */
    post: operations['recordAccountSnapshot'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/snapshots/{snapshotId}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read a snapshot */
    get: operations['getAccountSnapshot'];
    /** Replace a snapshot */
    put: operations['replaceAccountSnapshot'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/snapshots/{snapshotId}/holdings/{securityId}/correction': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Correct the units or cost basis of an imported position */
    put: operations['correctAccountSnapshotHolding'];
    post?: never;
    /** Take back the correction of an imported position */
    delete: operations['removeAccountSnapshotHoldingCorrection'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/snapshots/{snapshotId}/units-confirmation': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Confirm that a holdings snapshot's units match the broker */
    put: operations['confirmAccountSnapshotUnits'];
    post?: never;
    /** Take back the confirmation of a holdings snapshot's units */
    delete: operations['withdrawAccountSnapshotUnitsConfirmation'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/transactions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List an account's transactions */
    get: operations['listAccountTransactions'];
    put?: never;
    /** Record a transaction */
    post: operations['recordTransaction'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/transactions/deleted': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List an account's removed transactions
     * @description Fixed order: most recently removed first (deletedAt, or voidedAt for a voided row, descending), then id descending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listRemovedTransactions'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/transactions/{transactionId}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read one transaction */
    get: operations['getAccountTransaction'];
    /** Correct a transaction */
    put: operations['correctTransaction'];
    post?: never;
    /** Remove a transaction */
    delete: operations['removeTransaction'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/transactions/{transactionId}/category': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Set a transaction's category by hand */
    put: operations['overrideTransactionCategory'];
    post?: never;
    /** Return a transaction to its automatic category */
    delete: operations['resetTransactionCategory'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/transactions/{transactionId}/history': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read transaction change history */
    get: operations['getTransactionHistory'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/transactions/{transactionId}/restore': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Restore a removed transaction */
    post: operations['restoreTransaction'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/transactions/{transactionId}/untracked-transfer': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Mark a transaction as a transfer to an untracked account */
    post: operations['confirmUntrackedTransfer'];
    /** Undo marking a transaction as an untracked transfer */
    delete: operations['undoUntrackedTransfer'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{accountId}/valuations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List an asset's manual valuations */
    get: operations['listAccountValuations'];
    put?: never;
    /** Record a manual valuation of an asset */
    post: operations['recordAccountValuation'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{cardAccountId}/settlement-matches/run': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Match card payments to statements now */
    post: operations['runSettlementMatching'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{cardAccountId}/settlement-source': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read the account a card is paid from */
    get: operations['getSettlementSource'];
    /** Set the account a card is paid from */
    put: operations['setSettlementSource'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{cardAccountId}/statement': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** A card's current statement and due date */
    get: operations['getCurrentCardStatement'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/accounts/{cardAccountId}/statement-config': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read a card's statement cycle */
    get: operations['getCardStatementConfig'];
    /** Set a card's statement cycle */
    put: operations['setCardStatementConfig'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/admin/fx-import': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read the FX rate import settings */
    get: operations['getFxImportSettings'];
    /** Change how often FX rates are imported */
    put: operations['updateFxImportInterval'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/admin/reference-data': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read the loaded reference-data package */
    get: operations['getReferenceData'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/admin/users': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Create a user */
    post: operations['createUser'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/admin/users/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read a user */
    get: operations['getUser'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Change a user's email or language */
    patch: operations['updateUser'];
    trace?: never;
  };
  '/api/v1/admin/users/{id}/disable': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Disable a user */
    post: operations['disableUser'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/admin/users/{id}/reactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Reactivate a disabled user */
    post: operations['reactivateUser'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/admin/workspaces': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List workspace metadata
     * @description Fixed order: id ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listAdminWorkspaces'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/auth/login': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Sign in with email and password */
    post: operations['login'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/auth/mfa/verify': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Complete a sign-in with a one-time code */
    post: operations['verifyMfa'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/auth/refresh': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Exchange a refresh token for new tokens */
    post: operations['refreshToken'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/cash-flow': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Income and spending per category for a month */
    get: operations['getCashFlow'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/categories': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the categories
     * @description Fixed order: Parent before descendants, siblings by English name ignoring case, then id ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listCategories'];
    put?: never;
    /** Create a category */
    post: operations['createCategory'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/categories/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read a category */
    get: operations['getCategory'];
    /** Rename a category or change its parent */
    put: operations['updateCategory'];
    post?: never;
    /** Delete an unused category */
    delete: operations['deleteCategory'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/categories/{id}/activate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Reactivate a category */
    post: operations['activateCategory'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/categories/{id}/deactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Deactivate a category */
    post: operations['deactivateCategory'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/categorization-rules': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the categorization rules
     * @description Fixed order: priority ascending, then createdAt ascending, then id ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listCategorizationRules'];
    put?: never;
    /** Create a categorization rule */
    post: operations['createCategorizationRule'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/categorization-rules/{id}/deactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Deactivate a categorization rule */
    post: operations['deactivateCategorizationRule'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/data-checks': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** The workspace's open data checks, and those settled in the last 30 days */
    get: operations['getDataChecks'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/import-templates': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the import templates
     * @description Fixed order: name ascending, then id ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listImportTemplates'];
    put?: never;
    /** Create an import template */
    post: operations['createImportTemplate'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/import-templates/detect': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Find the templates that can read a file
     * @description Fixed order: exact header matches first, workspace templates first within a match tier, then name and template id ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    post: operations['detectImportTemplate'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/import-templates/test': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Try a template that is not saved yet on a file */
    post: operations['testUnsavedImportTemplate'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/import-templates/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read an import template */
    get: operations['getImportTemplate'];
    /** Change an import template */
    put: operations['updateImportTemplate'];
    post?: never;
    /** Delete an import template */
    delete: operations['deleteImportTemplate'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/import-templates/{id}/activate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Reactivate an import template */
    post: operations['activateImportTemplate'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/import-templates/{id}/deactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Deactivate an import template */
    post: operations['deactivateImportTemplate'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/import-templates/{id}/test': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Try a saved template on a file */
    post: operations['testImportTemplate'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/import-templates/{templateId}/account-proposal': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Propose a new account from a statement file */
    post: operations['proposeAccountFromFile'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/imports': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Upload a statement file without choosing its account */
    post: operations['createImport'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/institutions/catalogue': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Search the institution catalogue */
    get: operations['searchInstitutionCatalogue'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/net-worth': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** The workspace's net worth */
    get: operations['getNetWorth'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/net-worth/history': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Historical workspace net worth and period change */
    get: operations['getNetWorthHistory'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/net-worth/sections/{section}/history': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Historical value and period change for a net-worth section */
    get: operations['getNetWorthSectionHistory'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/portfolios': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the workspace's portfolios with their totals
     * @description Every active portfolio of the workspace, the Personal Assets default included, in creation order. Each row has the number of active accounts and their signed total (assets positive, liabilities negative) in the portfolio's and the workspace's currency, from the same valuation as the Portfolio View and net worth. Fixed order: createdAt ascending, then id ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listPortfolios'];
    put?: never;
    /** Create a portfolio */
    post: operations['createPortfolio'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/portfolios/{portfolioId}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read a portfolio */
    get: operations['getPortfolio'];
    /** Rename a portfolio, describe its institution or set its type */
    put: operations['updatePortfolio'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/portfolios/{portfolioId}/history': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Historical value and period change in the portfolio currency */
    get: operations['getPortfolioHistory'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/portfolios/{portfolioId}/summary': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Total assets, liabilities and net value of a portfolio */
    get: operations['getPortfolioSummary'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/portfolios/{portfolioId}/view': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** A portfolio's tab: its total and a section per kind of account */
    get: operations['getPortfolioView'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/positions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Positions per security, summed across accounts */
    get: operations['getSecurityPositions'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/positions/allocation': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Allocation of the positions by asset class, currency and region */
    get: operations['getPositionAllocation'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/securities': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Find a security by ISIN */
    get: operations['findSecurity'];
    put?: never;
    /** Find a security or create it */
    post: operations['findOrCreateSecurity'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/securities/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read a security */
    get: operations['getSecurity'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/sessions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the signed-in user's sessions
     * @description Fixed order: lastSeenAt descending, then id ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listSessions'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/sessions/{id}/revoke': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Sign out one session */
    post: operations['revokeSession'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/settlement-matches': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List settlement matches
     * @description Matches of one status, newest first; by default those needing a decision.
     */
    get: operations['listSettlementMatches'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/settlement-matches/{matchId}/confirm': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Confirm a settlement match */
    post: operations['confirmSettlementMatch'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/settlement-matches/{matchId}/reject': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Reject a settlement match */
    post: operations['rejectSettlementMatch'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/setup/administrator': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Create the first administrator */
    post: operations['setupAdministrator'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/transactions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** List the workspace's transactions across all accounts */
    get: operations['listWorkspaceTransactions'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/users/me': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read the signed-in user */
    get: operations['getCurrentUser'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/users/me/mfa/confirm': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Confirm the authenticator app with a first code */
    post: operations['confirmMfa'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/users/me/mfa/disable': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Turn off two-factor sign-in */
    post: operations['disableMfa'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/users/me/mfa/enroll': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Start enrolling an authenticator app */
    post: operations['enrollMfa'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/workspace': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read the workspace */
    get: operations['getWorkspace'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/workspace-members': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * List the workspace's members
     * @description Fixed order: displayName ascending, then memberId ascending. Takes page and size only; any sort is a 400 INVALID_SORT.
     */
    get: operations['listWorkspaceMembers'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/workspace-members/{memberId}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Read a workspace member */
    get: operations['getWorkspaceMember'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/workspace-members/{memberId}/deactivate': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Deactivate a workspace member */
    post: operations['deactivateWorkspaceMember'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/workspace/currency': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Change the workspace's currency */
    put: operations['updateWorkspaceCurrency'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/api/v1/workspace/name': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Rename or clear the workspace name */
    put: operations['updateWorkspaceName'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    AccountContribution: {
      /** Format: uuid */
      accountId: string;
      name: string;
      nature: string;
      nativeCurrency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      value: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      conversionRate: DecimalString | null;
      /** Format: date */
      conversionRateDate: string | null;
      conversionRateCarriedForward: boolean;
      conversionRateStale: boolean;
      valueKnown: boolean;
      /** Format: date */
      valueSourceDate: string | null;
      valueSourceStale: boolean;
      warnings: string[];
    };
    AccountIdentifierFromImportRequest: {
      /**
       * Format: uuid
       * @description The account the import batch belongs to.
       */
      importAccountId: string;
      /**
       * Format: uuid
       * @description An open import batch (UPLOADED or PARSED) whose file names the account.
       */
      batchId: string;
    };
    AccountIdentifierRequest: {
      /** @description An IBAN; for a credit card account, its card number masked except for at most the first 6 and the last 4 digits. */
      identifier: string;
      /** @description IBAN, MASKED_CARD or CONTRACT_NUMBER (a ten-digit contract number, kept beside the IBAN); the account's own kind when omitted. */
      kind?: string;
    };
    AccountIdentifierResponse: {
      /** Format: uuid */
      accountId: string;
      kind: string;
      identifierMasked: string | null;
      /** Format: int32 */
      version: number;
      contractIdentifierMasked: string | null;
    };
    AccountListItemResponse: {
      /** Format: uuid */
      id: string;
      /** Format: int32 */
      version: number;
      name: string;
      accountType: string;
      nature: string;
      /** Format: uuid */
      portfolioId: string;
      portfolioName: string;
      currency: string;
      archived: boolean;
      hasTransactions: boolean;
      hasStatementCycle: boolean;
      hasAmortisation: boolean;
      /** Format: uuid */
      savingsPocketAccountId: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance: DecimalString | null;
      workspaceCurrency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balanceInWorkspaceCurrency: DecimalString | null;
      valueKnown: boolean;
      /** @enum {string} */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      valueBasis: string | null;
      /** Format: date */
      asOf: string;
      /** Format: date */
      valueSourceDate: string | null;
      warnings: string[];
      maskedIdentifier: string | null;
      requestedCurrency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balanceInRequestedCurrency: DecimalString | null;
      /** @enum {string} */
      requestedValueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      /** Format: date */
      statementDate: string | null;
      /** Format: date */
      dueDate: string | null;
    };
    AccountPositionResponse: {
      /** Format: uuid */
      securityId: string;
      displayName: string;
      isin: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      quantity: DecimalString;
      /** @description Whether a member corrected the units of the imported position (#689): quantity is then the member's and value the statement's in proportion to it. The snapshot's correction has the statement's own figures. */
      quantityCorrected: boolean;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      price: DecimalString | null;
      /** @description Currency of price and value, as the statement printed them. */
      priceCurrency: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      value: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      valueInAccountCurrency: DecimalString | null;
      /**
       * Format: decimal
       * @description Cost basis as the snapshot holds it (printed or entered), or else as the orders give it (costBasisSource); never converted.
       */
      costBasis: DecimalString | null;
      /** @description Currency of costBasis; null when unknown (#527). */
      costBasisCurrency: string | null;
      /**
       * Format: decimal
       * @description For a cost basis in another currency: its cost in the account currency at the purchase-date rate(s), as reported. Never derived at today's rate.
       */
      costBasisInAccountCurrency: DecimalString | null;
      costBasisEstimated: boolean;
      /**
       * @description Where costBasis comes from (US-15-15): STATEMENT as an imported statement printed it or a provider reported it (API or aggregator snapshot), ENTERED by the member, ORDERS calculated at the average price of the account's buys and sells (fees excluded) when the snapshot has none. Null without a cost basis.
       * @enum {string|null}
       */
      costBasisSource: 'STATEMENT' | 'ENTERED' | 'ORDERS' | null;
      /**
       * Format: decimal
       * @description Gain in unrealisedGainCurrency, the cost basis currency: valueInAccountCurrency minus costBasis for a cost basis in the account currency, value minus costBasis for one in priceCurrency. Null without a cost basis, its currency or a value, and for a cost basis in a third currency.
       */
      unrealisedGain: DecimalString | null;
      /**
       * Format: decimal
       * @description unrealisedGain in percent of costBasis; null when unrealisedGain is.
       */
      unrealisedGainPercent: DecimalString | null;
      /** @description Currency of unrealisedGain; null when unrealisedGain is. */
      unrealisedGainCurrency: string | null;
      /**
       * Format: decimal
       * @description Gain in the account currency: valueInAccountCurrency minus the cost in the account currency (costBasis when it is in it, else costBasisInAccountCurrency). Includes the FX change since purchase. Null when that cost is unknown.
       */
      unrealisedGainInAccountCurrency: DecimalString | null;
      /**
       * Format: decimal
       * @description unrealisedGainInAccountCurrency in percent of the cost in the account currency; null when that gain is.
       */
      unrealisedGainInAccountCurrencyPercent: DecimalString | null;
      /**
       * @description STALE when the exchange rate or the statement (asOf) is outdated, the latter as for the account's own value. ESTIMATED for an estimated cost basis. UNKNOWN without a valueInAccountCurrency.
       * @enum {string}
       */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
    };
    AccountPositionsResponse: {
      /** Format: uuid */
      accountId: string;
      currency: string;
      /** Format: date */
      asOf: string | null;
      /** @enum {string} */
      source: 'HOLDINGS_SNAPSHOT';
      complete: boolean;
      /** @description All holdings of one snapshot, by valueInAccountCurrency descending (unknown values last), then securityId. Not paged: a snapshot holds at most 2000 holdings, the most one holdings import accepts. */
      positions: components['schemas']['AccountPositionResponse'][];
    };
    AccountRow: {
      /** Format: uuid */
      accountId: string;
      name: string;
      accountType: string;
      nature: string;
      currency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      valueInPortfolioCurrency: DecimalString | null;
      valueKnown: boolean;
      /** @enum {string} */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      /** Format: date */
      valueSourceDate: string | null;
      warnings: string[];
      /** Format: int32 */
      positionsCount: number | null;
      /** Format: date */
      positionsAsOf: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      totalReturn: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      totalReturnPercent: DecimalString | null;
      /** Format: int32 */
      missingCostBasisCount: number | null;
      /** Format: int32 */
      foreignCurrencyCostBasisCount: number | null;
      /** Format: date */
      dueDate: string | null;
      /** Format: uuid */
      linkedPropertyAccountId: string | null;
      maskedIdentifier: string | null;
      reconciliationStatus: string;
      /** Format: date */
      statementDate: string | null;
    };
    AccountSnapshotResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      accountId: string;
      /** Format: date */
      snapshotDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance: DecimalString | null;
      currency: string;
      source: string;
      openingBalance: boolean;
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      updatedAt: string | null;
      /** Format: date-time */
      unitsConfirmedAt: string | null;
      /** Format: int32 */
      version: number;
      holdings: components['schemas']['SnapshotHoldingResponse'][];
      foreignCashBalances: components['schemas']['SnapshotCashBalanceResponse'][];
    };
    AccountSummaryResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      portfolioId: string;
      name: string;
      accountType: string;
      nativeCurrency: string;
      nature: string;
      holdsPositions: boolean;
      hasTransactions: boolean;
      hasStatementCycle: boolean;
      hasAmortisation: boolean;
      hasContributionLimit: boolean;
      discretionary: boolean;
      manualValuation: boolean;
      countsAsSaving: boolean;
      /** Format: uuid */
      savingsPocketAccountId: string | null;
      status: string;
      /** Format: date-time */
      archivedAt: string | null;
      /** Format: date */
      openedAt: string | null;
      /** Format: date */
      closedAt: string | null;
      jurisdiction: string | null;
      /** Format: int32 */
      version: number;
      warnings: string[];
      reconciliation: components['schemas']['ReconciliationStatusResponse'];
    };
    AccountValuation: {
      /** Format: uuid */
      accountId: string;
      name: string;
      nature: string;
      nativeCurrency: string;
      currency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      value: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      conversionRate: DecimalString | null;
      /** Format: date */
      conversionRateDate: string | null;
      conversionRateCarriedForward: boolean;
      conversionRateStale: boolean;
      valueKnown: boolean;
      valueBasis: string | null;
      /** Format: date */
      valueSourceDate: string | null;
      valueSourceStale: boolean;
      warnings: string[];
    };
    AdminWorkspaceSummaryResponse: {
      /** Format: uuid */
      id: string;
      name: string | null;
    };
    AllocationResponse: {
      currency: string;
      /**
       * Format: date
       * @description Date of the oldest holdings statement in the shares; null when they are empty.
       */
      asOf: string | null;
      /**
       * Format: decimal
       * @description Sum of the known position values, without cash held in the accounts.
       */
      totalValue: DecimalString;
      /** @description False when at least one position's value is unknown and left out. */
      complete: boolean;
      /**
       * @description The worst status of the positions in the shares; a position left out for its unknown value shows only in complete.
       * @enum {string}
       */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      /** @description Whether the shares include positions of a pension account, such as a Pillar 3a. */
      pensionIncluded: boolean;
      /** @description By the weighted asset classes of each security; a weight missing to 100 % counts as UNKNOWN. By value descending, UNKNOWN last. */
      byAssetClass: components['schemas']['AllocationShareResponse'][];
      /** @description By each security's denomination currency, not the currencies a fund invests in. By value descending. */
      byCurrency: components['schemas']['AllocationShareResponse'][];
      /** @description By the region of each security's country: EUROPE, NORTH_AMERICA, LATIN_AMERICA, ASIA_PACIFIC, MIDDLE_EAST_AFRICA. UNKNOWN collects securities without a country or instrument type, and every fund and ETF: a fund's country is its domicile, not where it invests. By value descending, UNKNOWN last. */
      byRegion: components['schemas']['AllocationShareResponse'][];
    };
    AllocationShareResponse: {
      /** @description The group's code: an asset class, an ISO 4217 currency or a region, depending on the list. UNKNOWN collects what has no classification. */
      key: string;
      /**
       * Format: decimal
       * @description Value of the group in the response's currency.
       */
      value: DecimalString;
      /**
       * Format: decimal
       * @description Percent of totalValue, two decimals.
       */
      share: DecimalString;
      /** @description Whether part of the group is not certain: an asset class declared for the security instead of taken from its contents, or a currency known only from the statement that quoted it. */
      estimated: boolean;
    };
    AmortisationScheduleEntryRequest: {
      /** Format: date */
      dueDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      interestComponent: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      principalComponent: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      remainingBalance: DecimalString;
    };
    AmortisationScheduleEntryResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      accountId: string;
      /** Format: date */
      dueDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      interestComponent: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      principalComponent: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      remainingBalance: DecimalString;
      currency: string;
      /** Format: int32 */
      version: number;
      /** Format: date-time */
      createdAt: string;
    };
    /** @description RFC 9457 problem detail extended with a stable application code and correlation id. */
    ApiProblem: {
      title: string;
      /** Format: int32 */
      status: number;
      detail?: string;
      /** @description Stable application error code (docs/api/error-codes.md); each operation lists the codes it can return. An open set: new codes are added without a new API version, so a client must handle a code it does not know by the response's HTTP status. Existing codes are never renamed, and removed only as a declared breaking change. */
      code: string;
      /** @description Request correlation id; quote it when reporting an error. */
      correlationId?: string;
      /** Format: uri */
      instance?: string;
      /** @description Present on bean-validation failures; one entry per rejected field. */
      errors?: {
        field?: string;
        message?: string;
      }[];
    };
    AssetCompositionResponse: {
      /** @description Known asset values and liability-account credits grouped by section, excluding section totals of zero or less. Ordered by gross value descending, then in Portfolio View order. */
      assets: components['schemas']['AssetShare'][];
      /**
       * Format: decimal
       * @description Same nonnegative amount as totalLiabilities, in the effective net-worth currency.
       */
      liabilities: DecimalString;
      /** @description False when at least one account's value is unknown and excluded. */
      complete: boolean;
    };
    AssetShare: {
      /** @enum {string} */
      section:
        | 'CASH_AND_SAVINGS'
        | 'PILLAR_3A'
        | 'PENSION'
        | 'DEPOT'
        | 'CRYPTO'
        | 'CARDS'
        | 'PROPERTY_AND_MORTGAGE'
        | 'OTHER';
      /**
       * Format: decimal
       * @description Asset values and liability-account credits in this section, in the effective net-worth currency.
       */
      grossValue: DecimalString;
      /**
       * Format: decimal
       * @description Percent of the sum of included gross values. Shares are rounded down to two decimals, then the leftover hundredths go to the largest remainders, breaking ties in legend order. An occupied composition sums to 100.00.
       */
      share: DecimalString;
    };
    AuthTokensResponse: {
      accessToken: string;
      refreshToken: string;
      tokenType: string;
      /** Format: int64 */
      expiresInSeconds: number;
    };
    CanonicalImportRow: {
      /** Format: date */
      bookingDate: string;
      /** Format: date */
      valueDate: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      currency: string;
      transactionType: string;
      description: string | null;
      counterpartyName: string | null;
      externalId: string | null;
      mcc: string | null;
      iso20022BankTransactionCode: string | null;
      notes: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      originalAmount: DecimalString | null;
      originalCurrency: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      bankExchangeRate: DecimalString | null;
      valueDateAdjusted: boolean;
      groupReference: string | null;
      savingsPocket: boolean;
      savingsPocketOtherCurrency: boolean;
    };
    CardStatementResponse: {
      /** Format: uuid */
      cardAccountId: string;
      /** Format: date */
      periodStart: string;
      /** Format: date */
      periodEnd: string;
      /** Format: date */
      dueDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      closingBalance: DecimalString | null;
      currency: string;
      paid: boolean;
    };
    Cash: {
      /** Format: int32 */
      rowNumber: number;
      currency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      recorded: boolean;
    };
    CashFlowResponse: {
      month: string;
      income: components['schemas']['CurrencyAmount'][];
      spending: components['schemas']['CurrencyAmount'][];
      saving: components['schemas']['CurrencyAmount'][];
      pendingReview: components['schemas']['CurrencyAmount'][];
      complete: boolean;
    };
    CategorizationRuleResponse: {
      /** Format: uuid */
      id: string;
      matchType: string;
      matchValue: string;
      /** Format: uuid */
      categoryId: string;
      /** Format: int32 */
      priority: number;
      active: boolean;
      /** Format: date-time */
      createdAt: string;
      /** Format: int32 */
      version: number;
    };
    CategoryResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      parentId: string | null;
      code: string;
      nameEn: string;
      nameDe: string;
      /** Format: int32 */
      level: number;
      active: boolean;
      systemDefault: boolean;
      protectedCategory: boolean;
      customised: boolean;
      /** Format: int32 */
      version: number;
    };
    Change: {
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      percent: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      contributions: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      marketAndFx: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      capitalMovements: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      returnPercent: DecimalString | null;
      /** Format: date */
      returnFrom: string | null;
    };
    Conflict: {
      /** @enum {string} */
      part: 'BALANCE' | 'HOLDING';
      /** Format: uuid */
      securityId: string | null;
      isin: string | null;
      securityName: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      existingValue: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      statementValue: DecimalString | null;
      currency: string | null;
    };
    Contents: {
      /** Format: int64 */
      catalogueInstitutions: number;
      /** Format: int64 */
      defaultCategories: number;
      /** Format: int64 */
      sourceCodeMappings: number;
      /** Format: int64 */
      fallbackSectors: number;
      gicsStructureVersion: string;
    };
    /** @description The whole correction of the position: a figure left out is the statement's again. Send quantity, costBasis or both, and costBasis with costBasisCurrency; other combinations return HTTP 422. */
    CorrectSnapshotHoldingRequest: {
      /**
       * Format: decimal
       * @description The units the broker shows. The value becomes the statement's in proportion to the units. A cost basis the statement prints is for its own units, so it does not count with other units; send costBasis to give one.
       */
      quantity?: DecimalString;
      /**
       * Format: decimal
       * @description The total cost of the units, in costBasisCurrency.
       */
      costBasis?: DecimalString;
      costBasisCurrency?: string;
      /**
       * Format: decimal
       * @description For a cost basis in another currency: its cost in the account currency at the purchase-date rate(s). Omit for a cost basis in the account currency.
       */
      costBasisInAccountCurrency?: DecimalString;
      /** @description Whether the member worked the cost basis out. Defaults to false; true needs costBasis. */
      costBasisIsEstimated?: boolean;
    };
    CorrectTransactionRequest: {
      /** Format: uuid */
      targetAccountId?: string;
      transactionType: string;
      /** Format: date */
      bookingDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      currency: string;
      merchantDescription?: string;
      mcc?: string;
      notes?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      fxRateToAccountCurrency?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      billedAmount?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      feeAmount?: DecimalString;
      /** Format: uuid */
      securityId?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      quantity?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      unitPrice?: DecimalString;
      /** Format: date */
      tradeDate?: string;
      /** Format: date */
      settlementDate?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      grossAmount?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      taxWithheldAmount?: DecimalString;
      /** Format: uuid */
      counterpartyAccountId?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      counterpartyAmount?: DecimalString;
      reason?: string;
      counterpartyName?: string;
      /**
       * Format: date-time
       * @description The trade's execution time. Omitted keeps the original's only while the type, security and day (tradeDate, else bookingDate) stay the same: a correction that changes any of them drops it unless it sends one for the new day. See clearExecutedAt to remove it on the same day.
       */
      executedAt?: string;
      /** @description true removes the original's execution time (a wrong one from the source). Not together with executedAt (422). */
      clearExecutedAt?: boolean;
    };
    CorrectedImportRowResponse: {
      batch: components['schemas']['ImportBatchResponse'];
      row: components['schemas']['ImportRowResponse'];
    };
    CreateAccountRequest: {
      /** Format: uuid */
      portfolioId?: string;
      name: string;
      accountType: string;
      nativeCurrency: string;
      holdsPositions?: boolean;
      billingCurrency?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      originalPrincipal?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      interestRatePercent?: DecimalString;
      pensionScheme?: string;
      customAssetType?: string;
      countsAsSaving?: boolean;
      /** Format: date */
      openedAt?: string;
    };
    CreateCategorizationRuleRequest: {
      matchType: string;
      matchValue: string;
      /** Format: uuid */
      categoryId: string;
      /** Format: int32 */
      priority?: number;
    };
    CreateCategoryRequest: {
      /** Format: uuid */
      parentId?: string | null;
      nameEn: string;
      nameDe: string;
    };
    CreateCustomAssetValuationRequest: {
      /** Format: date */
      valuationDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      value: DecimalString;
    };
    CreateLoanRepaymentRequest: {
      /** Format: uuid */
      payingAccountId: string;
      /** Format: date */
      bookingDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      currency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      interestAmount?: DecimalString;
      merchantDescription?: string;
      notes?: string;
      externalId?: string;
    };
    CreatePortfolioRequest: {
      /** Format: uuid */
      catalogueInstitutionId?: string;
      name?: string;
      country?: string;
      institutionType?: string;
      identifier?: string;
      logoUrl?: string;
      portfolioCurrency?: string;
    };
    CreateSecurityRequest: {
      isin?: string;
      displayName: string;
      denominationCurrency: string;
      instrumentType: string;
      assetClass: string;
      securityCountry?: string;
      issuerCountry?: string;
      legalName?: string;
      idempotencyKey?: string;
      ticker?: string;
    };
    CreateTransactionRequest: {
      transactionType: string;
      /** Format: date */
      bookingDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      currency: string;
      merchantDescription?: string;
      mcc?: string;
      notes?: string;
      externalId?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      fxRateToAccountCurrency?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      billedAmount?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      feeAmount?: DecimalString;
      /** Format: uuid */
      securityId?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      quantity?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      unitPrice?: DecimalString;
      /** Format: date */
      tradeDate?: string;
      /** Format: date */
      settlementDate?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      grossAmount?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      taxWithheldAmount?: DecimalString;
      /** Format: uuid */
      counterpartyAccountId?: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      counterpartyAmount?: DecimalString;
      counterpartyName?: string;
      /** Format: date-time */
      executedAt?: string;
    };
    CreateUserRequest: {
      /** Format: email */
      email: string;
      password: string;
      role: string;
      language: string;
      workspaceName?: string;
      /** @description Initial workspace, Personal Assets, and user reporting currency. Defaults to CHF for a Standard User. */
      currencyCode?: string;
    };
    CurrencyAmount: {
      currency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString | null;
      valueKnown: boolean;
      conversionRateCarriedForward: boolean;
      conversionRateStale: boolean;
    };
    CurrentUserResponse: {
      /** Format: uuid */
      userId: string;
      role: string;
      language: string;
      /** Format: uuid */
      sessionId: string;
      email: string;
      /** @description US-01-26: the name of the user's workspace member; null for an administrator, who is not a member. */
      displayName: string | null;
    };
    CustomAssetValuationResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      accountId: string;
      /** Format: date */
      valuationDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      value: DecimalString;
      currency: string;
      source: string;
      /** Format: date-time */
      createdAt: string;
    };
    DataCheckResponse: {
      /** @enum {string} */
      kind:
        | 'BALANCE_DIFFERS'
        | 'VALUE_UNKNOWN'
        | 'VALUE_STALE'
        | 'COST_BASIS_MISSING'
        | 'COST_BASIS_FOREIGN'
        | 'SECURITY_UNRESOLVED'
        | 'SECURITY_INCOMPLETE'
        | 'UNCATEGORISED'
        | 'NEGATIVE_UNITS'
        | 'SELL_WITHOUT_BUY'
        | 'STATEMENT_GAP'
        | 'DUPLICATE_SUSPECTED';
      /** @enum {string} */
      severity: 'AFFECTS_TOTAL' | 'LIMITS_DETAIL';
      affectedSections: (
        | 'CASH_AND_SAVINGS'
        | 'PILLAR_3A'
        | 'PENSION'
        | 'DEPOT'
        | 'CRYPTO'
        | 'CARDS'
        | 'PROPERTY_AND_MORTGAGE'
        | 'OTHER'
      )[];
      /** Format: uuid */
      accountId: string | null;
      accountName: string | null;
      accountHasTransactions: boolean | null;
      /** Format: uuid */
      portfolioId: string | null;
      portfolioName: string | null;
      /** Format: uuid */
      securityId: string | null;
      securityName: string | null;
      /** Format: int32 */
      count: number;
      /** Format: date */
      periodStart: string | null;
      /** Format: date */
      asOf: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      differenceAmount: DecimalString | null;
      currency: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      missingUnits: DecimalString | null;
      probableCause: string | null;
      /** Format: uuid */
      reconciliationId: string | null;
      importBatchIds: string[];
      securityIds: string[];
      transactionIds: string[];
      missingFields: string[];
    };
    DataChecksResponse: {
      open: components['schemas']['DataCheckResponse'][];
      resolved: components['schemas']['ResolvedDataCheckResponse'][];
    };
    EditUserRequest: {
      /** Format: email */
      email?: string;
      /** @description Must equal the user's current role: a role is fixed at creation. Any other value is rejected with 400. */
      role?: string;
      language?: string;
    };
    Existing: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      importBatchId: string;
      importFileName: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance: DecimalString | null;
      /** Format: int32 */
      holdingsCount: number;
      /** Format: uuid */
      reconciliationResultId: string | null;
    };
    FxImportSettingsResponse: {
      enabled: boolean;
      /**
       * Format: int32
       * @enum {integer|null}
       */
      intervalHours: '1' | '2' | '6' | '12' | '24' | null;
      /** @enum {string} */
      intervalSource: 'ADMINISTRATOR' | 'ENVIRONMENT';
      cron: string;
      cronZone: string;
      /** Format: date-time */
      nextRunAt: string | null;
      /** Format: date */
      lastRateDate: string | null;
      allowedIntervalHours: number[];
      /** Format: int32 */
      version: number;
    };
    ImportAccountCandidateResponse: {
      /** Format: uuid */
      accountId: string;
      accountName: string;
      accountType: string;
      nativeCurrency: string;
      /** Format: uuid */
      portfolioId: string;
      portfolioName: string;
      /** @description The identifier registered on the account, masked. */
      maskedIdentifier: string | null;
      /** @enum {string} */
      reason: 'IDENTIFIER' | 'INSTITUTION';
    };
    ImportAccountIdentifierRule: {
      /** @description IBAN, MASKED_CARD or CONTRACT_NUMBER. */
      kind?: string;
      /** @description PREAMBLE_LINE: the text the identifier's line starts with. */
      label?: string;
      /** @description PREAMBLE_LINE, optional: an RE2 pattern with one capture group for the identifier in the rest of the line. */
      pattern?: string;
      /** @description COLUMN: the source column, by header name or 0-based index. */
      column?: string;
    };
    ImportAccountIdentifierRuleResponse: {
      /** @description IBAN, MASKED_CARD or CONTRACT_NUMBER. */
      kind: string;
      /** @description PREAMBLE_LINE: the text the identifier's line starts with. */
      label: string | null;
      /** @description PREAMBLE_LINE, optional: an RE2 pattern with one capture group for the identifier in the rest of the line. */
      pattern: string | null;
      /** @description COLUMN: the source column, by header name or 0-based index. */
      column: string | null;
    };
    ImportAccountProposalResponse: {
      /**
       * Format: uuid
       * @description The template version the file was read with.
       */
      templateId: string;
      /**
       * Format: uuid
       * @description The institution catalogue entry of the template, not a workspace institution.
       */
      institutionCatalogueId: string | null;
      /** @description That catalogue entry's name, for display. */
      institutionName: string | null;
      /** @description CREDIT_CARD for a card statement, otherwise CASH. */
      suggestedAccountType: string;
      /** @description The one currency every readable row is in; null when the rows have several, or none and the template fixes none. */
      suggestedCurrency: string | null;
      /** @description The account identifier the file names, masked: an IBAN's last four characters, or a card number as masked as the statement had it; null when the template identifies no account or the file names none. */
      maskedIdentifier: string | null;
    };
    ImportBatchCountsResponse: {
      /** Format: int32 */
      total: number;
      /** Format: int32 */
      newRows: number;
      /** Format: int32 */
      duplicates: number;
      /** Format: int32 */
      errors: number;
      /** Format: int32 */
      skipped: number;
      /** Format: int32 */
      warnings: number;
      /** Format: int32 */
      included: number;
      /** Format: int32 */
      imported: number;
    };
    ImportBatchResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      accountId: string;
      status: string;
      sourceKind: string;
      sourceFileName: string | null;
      /** Format: uuid */
      templateId: string | null;
      templateVersion: string | null;
      counts: components['schemas']['ImportBatchCountsResponse'];
      sameFileImportedIn: components['schemas']['ImportSameFileResponse'] | null;
      templateCandidates: components['schemas']['ImportTemplateCandidateResponse'][];
      /** Format: date-time */
      uploadedAt: string;
      /** Format: date-time */
      parsedAt: string | null;
      /** Format: date-time */
      committedAt: string | null;
      /** Format: date-time */
      rolledBackAt: string | null;
      rollbackReason: string | null;
      accountIdentification: components['schemas']['ImportIdentificationResponse'] | null;
      statementBalance: components['schemas']['ImportStatementBalanceResponse'] | null;
      holdings: components['schemas']['ImportHoldingsResponse'] | null;
      /** Format: int32 */
      version: number;
    };
    /** @description Source column per canonical field: a header cell's text, or a 0-based column index written as digits (files without a header row, or repeated header names). */
    ImportColumnMapping: {
      /** @description Required. */
      bookingDate?: string;
      valueDate?: string;
      /** @description Required for SINGLE_SIGNED_COLUMN and NEGATIVE_IN_PARENTHESES. */
      amount?: string;
      /** @description Required for SEPARATE_DEBIT_CREDIT. */
      debitAmount?: string;
      /** @description Required for SEPARATE_DEBIT_CREDIT. */
      creditAmount?: string;
      /** @description Required for currency mode PER_ROW. */
      currency?: string;
      description?: string;
      counterpartyName?: string;
      externalId?: string;
      transactionType?: string;
      mcc?: string;
      iso20022BankTransactionCode?: string;
      notes?: string;
      originalAmount?: string;
      originalCurrency?: string;
      exchangeRate?: string;
      /** @description A reference several bookings share, e.g. both legs of a currency exchange; never a booking's own id. */
      groupReference?: string;
    };
    /** @description Source column per canonical field: a header cell's text, or a 0-based column index written as digits (files without a header row, or repeated header names). */
    ImportColumnMappingResponse: {
      /** @description Required. */
      bookingDate: string | null;
      valueDate: string | null;
      /** @description Required for SINGLE_SIGNED_COLUMN and NEGATIVE_IN_PARENTHESES. */
      amount: string | null;
      /** @description Required for SEPARATE_DEBIT_CREDIT. */
      debitAmount: string | null;
      /** @description Required for SEPARATE_DEBIT_CREDIT. */
      creditAmount: string | null;
      /** @description Required for currency mode PER_ROW. */
      currency: string | null;
      description: string | null;
      counterpartyName: string | null;
      externalId: string | null;
      transactionType: string | null;
      mcc: string | null;
      iso20022BankTransactionCode: string | null;
      notes: string | null;
      originalAmount: string | null;
      originalCurrency: string | null;
      exchangeRate: string | null;
      /** @description A reference several bookings share, e.g. both legs of a currency exchange; never a booking's own id. */
      groupReference: string | null;
    };
    ImportDuplicateOfResponse: {
      /** Format: date */
      bookingDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      currency: string;
      merchantDescription: string | null;
    };
    ImportHoldingsColumns: {
      isin?: string;
      symbol?: string;
      name?: string;
      quantity?: string;
      price?: string;
      value?: string;
      currency?: string;
      cashAmount?: string;
      /** @description Optional: the average purchase price (US-15-08), quoted as the price is; needs price. */
      averagePrice?: string;
      /** @description Optional: the position's total cost (US-15-08). */
      costBasis?: string;
    };
    ImportHoldingsColumnsResponse: {
      isin: string | null;
      symbol: string | null;
      name: string | null;
      quantity: string | null;
      price: string | null;
      value: string | null;
      currency: string;
      cashAmount: string | null;
      /** @description Optional: the average purchase price (US-15-08), quoted as the price is; needs price. */
      averagePrice: string | null;
      /** @description Optional: the position's total cost (US-15-08). */
      costBasis: string | null;
    };
    ImportHoldingsResponse: {
      /** Format: date */
      snapshotDate: string | null;
      /** @enum {string|null} */
      dateSource: 'STATEMENT' | 'MEMBER' | null;
      /** @enum {string} */
      snapshot:
        | 'NEW'
        | 'COMPLETES'
        | 'ALREADY_RECORDED'
        | 'CONFLICTING'
        | 'OUT_OF_RANGE'
        | 'RECORDED'
        | 'COMPLETED'
        | 'DELETED'
        | 'WITHDRAWN'
        | 'REMOVED';
      existingSnapshot: components['schemas']['Existing'] | null;
      /** @enum {array} */
      adds: 'BALANCE' | 'HOLDINGS' | 'COST_BASIS';
      conflicts: components['schemas']['Conflict'][];
      explanation: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance: DecimalString | null;
      balanceCurrency: string | null;
      positions: components['schemas']['Position'][];
      cashBalances: components['schemas']['Cash'][];
      unreadable: components['schemas']['Unreadable'][];
      /** Format: int32 */
      unresolvedCount: number;
      readyToCommit: boolean;
    };
    ImportHoldingsRule: {
      /** @description PDF: text every statement of this layout contains. */
      documentMarker?: string;
      /** @description PDF: RE2 pattern with the one named group date, e.g. Portfolio per (?P<date>\S+); its first readable match dates the snapshot. */
      datePattern?: string;
      /** @description Optional: the date's format, if not the template's date format. */
      dateFormat?: string;
      /** @description PDF, optional: RE2 pattern with the one named group currency, starting a section of positions quoted in it, e.g. ^Aktien in (?P<currency>[A-Z]{3})$. */
      sectionPattern?: string;
      /** @description PDF: RE2 patterns of a position line, with the named groups quantity and value, isin and/or symbol, optionally price, name and currency, and at most one of averagePrice (with price) and costBasis. */
      positionPatterns?: string[];
      /** @description PDF, optional: RE2 pattern of a cash balance line with the named groups currency and amount. */
      cashPattern?: string;
      /** @description Spreadsheet: the header cells a position or cash row is read from. */
      columns?: components['schemas']['ImportHoldingsColumns'];
    };
    ImportHoldingsRuleResponse: {
      /** @description PDF: text every statement of this layout contains. */
      documentMarker: string | null;
      /** @description PDF: RE2 pattern with the one named group date, e.g. Portfolio per (?P<date>\S+); its first readable match dates the snapshot. */
      datePattern: string | null;
      /** @description Optional: the date's format, if not the template's date format. */
      dateFormat: string | null;
      /** @description PDF, optional: RE2 pattern with the one named group currency, starting a section of positions quoted in it, e.g. ^Aktien in (?P<currency>[A-Z]{3})$. */
      sectionPattern: string | null;
      /** @description PDF: RE2 patterns of a position line, with the named groups quantity and value, isin and/or symbol, optionally price, name and currency, and at most one of averagePrice (with price) and costBasis. */
      positionPatterns: string[];
      /** @description PDF, optional: RE2 pattern of a cash balance line with the named groups currency and amount. */
      cashPattern: string | null;
      /** @description Spreadsheet: the header cells a position or cash row is read from. */
      columns: components['schemas']['ImportHoldingsColumnsResponse'] | null;
    };
    ImportIdentificationResponse: {
      outcome: string;
      /** Format: uuid */
      proposedAccountId: string | null;
      confirmationRequired: boolean;
      confirmed: boolean;
    };
    ImportParseRequest: {
      /** Format: uuid */
      templateId?: string;
      /** Format: date */
      snapshotDate?: string;
    };
    /** @description Line-based extraction of a PDF statement: one booking per line that recordStartPattern finds, its cells the capture groups of rowPattern, named by columns, and, with headerLabels, the words under each header label. */
    ImportPdfLayout: {
      /** @description Names of rowPattern's capture groups, in order; each at most 100 characters. */
      columns?: string[];
      /** @description RE2 pattern matched against a whole booking line; one group per column. */
      rowPattern?: string;
      /** @description Literal text every statement of this layout contains. */
      documentMarker?: string;
      /** @description RE2 pattern; a line on which it finds a match is a booking line. */
      recordStartPattern?: string;
      /** @description Optional (text layer only): the labels of the booking table's header line, in order. Each word of a booking line becomes the cell of the label above it. */
      headerLabels?: string[];
      /** @description Optional: the column that lines following a booking line, and no booking themselves, are appended to. */
      continuationColumn?: string;
      /** @description Optional RE2 pattern; a line on which it finds a match starts a section, whose first capture group is the sectionColumn cell of its bookings. */
      sectionPattern?: string;
      /** @description Optional: the column holding the section pattern's first group. */
      sectionColumn?: string;
      /** @description Optional RE2 pattern; a line on which it finds a match states a balance (its first capture group) and is never a booking. Include carry-forward lines at page breaks, or they continue the page's last booking. */
      balanceLinePattern?: string;
      /** @description Optional: the column holding each booking's running balance; every booking is then checked against the balance before it. */
      balanceColumn?: string;
      /** @description Optional RE2 pattern; a line on which it finds a match ends the booking above it, and no line continues a booking until the next booking line. */
      continuationEndPattern?: string;
      /** @description Optional (with headerLabels): the label of free text that may run on under the next labels; a word following it at word spacing stays in it. */
      flowColumn?: string;
    };
    /** @description Line-based extraction of a PDF statement: one booking per line that recordStartPattern finds, its cells the capture groups of rowPattern, named by columns, and, with headerLabels, the words under each header label. */
    ImportPdfLayoutResponse: {
      /** @description Names of rowPattern's capture groups, in order; each at most 100 characters. */
      columns: string[];
      /** @description RE2 pattern matched against a whole booking line; one group per column. */
      rowPattern: string;
      /** @description Literal text every statement of this layout contains. */
      documentMarker: string;
      /** @description RE2 pattern; a line on which it finds a match is a booking line. */
      recordStartPattern: string;
      /** @description Optional (text layer only): the labels of the booking table's header line, in order. Each word of a booking line becomes the cell of the label above it. */
      headerLabels: string[];
      /** @description Optional: the column that lines following a booking line, and no booking themselves, are appended to. */
      continuationColumn: string | null;
      /** @description Optional RE2 pattern; a line on which it finds a match starts a section, whose first capture group is the sectionColumn cell of its bookings. */
      sectionPattern: string | null;
      /** @description Optional: the column holding the section pattern's first group. */
      sectionColumn: string | null;
      /** @description Optional RE2 pattern; a line on which it finds a match states a balance (its first capture group) and is never a booking. Include carry-forward lines at page breaks, or they continue the page's last booking. */
      balanceLinePattern: string | null;
      /** @description Optional: the column holding each booking's running balance; every booking is then checked against the balance before it. */
      balanceColumn: string | null;
      /** @description Optional RE2 pattern; a line on which it finds a match ends the booking above it, and no line continues a booking until the next booking line. */
      continuationEndPattern: string | null;
      /** @description Optional (with headerLabels): the label of free text that may run on under the next labels; a word following it at word spacing stays in it. */
      flowColumn: string | null;
    };
    ImportPreviewRowResponse: {
      /** Format: int32 */
      rowNumber: number;
      status: string;
      rawData: {
        [key: string]: string;
      };
      canonical: components['schemas']['CanonicalImportRow'] | null;
      /** @description Why the row is not imported: for an ERROR row the error, for a SKIPPED row the reason it is skipped (e.g. IMPORT_ROW_ZERO_AMOUNT). Null otherwise. */
      error: components['schemas']['ImportRowErrorResponse'] | null;
      /** @description Warnings a PARSED row carries whatever account it is imported into (e.g. IMPORT_ROW_VALUE_DATE_ADJUSTED); it is still imported. Empty otherwise. */
      warnings: components['schemas']['ImportRowErrorResponse'][];
    };
    ImportRollbackModifiedResponse: {
      /** Format: uuid */
      transactionId: string;
      reasons: string[];
    };
    ImportRollbackRequest: {
      reason?: string;
    };
    ImportRollbackResponse: {
      batch: components['schemas']['ImportBatchResponse'];
      rollback: string;
      /** Format: int32 */
      deletedTransactionCount: number;
      modified: components['schemas']['ImportRollbackModifiedResponse'][];
      voidedTransactionIds: string[];
      reversalTransactionIds: string[];
      unmatchedTransactionIds: string[];
    };
    ImportRoutingResponse: {
      /** @enum {string} */
      outcome: 'BATCH_CREATED' | 'CHOOSE_ACCOUNT' | 'NO_ACCOUNT' | 'NO_TEMPLATE';
      /** @description The preview batch, on the account the file names; BATCH_CREATED only. */
      batch: components['schemas']['ImportBatchResponse'] | null;
      /** @description CHOOSE_ACCOUNT: the accounts the file may belong to, the one it names first. Empty for every other outcome. */
      accountCandidates: components['schemas']['ImportAccountCandidateResponse'][];
      /** @description What the file suggests for a new account, when it names no account the member may import into and a template read it; null otherwise (also for CAMT). */
      accountProposal: components['schemas']['ImportAccountProposalResponse'] | null;
      /** @description NO_TEMPLATE: the templates that can read the file, best first; empty when none can. Empty for every other outcome. */
      templateCandidates: components['schemas']['ImportTemplateCandidateResponse'][];
    };
    ImportRowCorrectionRequest: {
      transactionType: string;
      /** Format: date */
      bookingDate: string;
      /**
       * Format: decimal
       * @description Signed like the row's canonical amount (negative leaves the account), in the row's currency; never zero. For a row the file left unreadable, in the account's currency.
       */
      amount: DecimalString;
      /** @description At most 500 characters, unless it is the file's own description unchanged, which may be longer. */
      description?: string;
    };
    ImportRowCorrectionResponse: {
      /**
       * Format: date-time
       * @description When the row was last corrected.
       */
      correctedAt: string;
      /** @description The file's own values. Null when the file's row could not be read. */
      fileValues: components['schemas']['CanonicalImportRow'] | null;
      /** @description Why the file's own row was not importable; null when it was. Resetting the row brings this error back. */
      fileError: components['schemas']['ImportRowErrorResponse'] | null;
    };
    ImportRowErrorResponse: {
      /** @description Stable row code; the text is tmw.import.row.<code> with args in order (docs/api/error-codes.md). An open set: a client shows message for a code it does not know. Existing codes are never renamed, and removed only as a declared breaking change. */
      code: string;
      args: {
        [key: string]: string;
      };
      message: string;
    };
    ImportRowFilter: {
      /** @description Source column name or 0-based column index, like other mappings. */
      column?: string;
      /** @description Accepted values, compared after trimming and ignoring case. */
      acceptedValues?: string[];
    };
    ImportRowFilterResponse: {
      /** @description Source column name or 0-based column index, like other mappings. */
      column: string;
      /** @description Accepted values, compared after trimming and ignoring case. */
      acceptedValues: string[];
    };
    ImportRowInclusionRequest: {
      included: boolean;
    };
    ImportRowResponse: {
      /** Format: int32 */
      rowNumber: number;
      status: string;
      included: boolean;
      rawData: {
        [key: string]: string;
      };
      canonical: components['schemas']['CanonicalImportRow'] | null;
      /** Format: uuid */
      duplicateOfTransactionId: string | null;
      /** @description For a row with a duplicateOfTransactionId, that ledger row: its booking date, amount, currency and description. The duplicate rule compares booking date, amount and currency only (US-07-17), so the descriptions may differ; the member can force the row in. Null exactly when duplicateOfTransactionId is. */
      duplicateOf: components['schemas']['ImportDuplicateOfResponse'] | null;
      /** @description Why the row is not imported: for an ERROR row the error, for a SKIPPED row the reason it is skipped (e.g. IMPORT_ROW_ZERO_AMOUNT). Null otherwise. */
      error: components['schemas']['ImportRowErrorResponse'] | null;
      warnings: components['schemas']['ImportRowErrorResponse'][];
      /** Format: uuid */
      resultingTransactionId: string | null;
      /**
       * @description Set while the batch is PARSED for a row its commit would now treat otherwise than the preview stored it (#308), as the ledger has changed since: NEW, a duplicate whose booking is gone, imported as a new row; REPOINTED, a duplicate whose booking another ledger row holds now (a correction, a restored void); DUPLICATE, a new row whose booking the ledger has gained. status, included, duplicateOfTransactionId and duplicateOf already show what the commit will do. Null for every other row.
       * @enum {string|null}
       */
      recheck: 'NEW' | 'REPOINTED' | 'DUPLICATE' | null;
      /** @description Set for a row a member corrected (US-07-43), also once committed: canonical then holds the corrected values, this the file's. Null for every other row. */
      correction: components['schemas']['ImportRowCorrectionResponse'] | null;
    };
    ImportSameFileResponse: {
      /** Format: uuid */
      batchId: string;
      /** Format: date-time */
      committedAt: string;
    };
    ImportStatementBalanceResponse: {
      /** @enum {string} */
      outcome: 'FOUND' | 'OUT_OF_RANGE' | 'NOT_FOUND' | 'UNREADABLE' | 'AMBIGUOUS';
      /** Format: date */
      date: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance: DecimalString | null;
      currency: string | null;
      /** Format: date */
      openingDate: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      openingBalance: DecimalString | null;
      /** @enum {string|null} */
      snapshot:
        | 'NEW'
        | 'COMPLETES'
        | 'ALREADY_RECORDED'
        | 'CONFLICTING'
        | 'RECORDED'
        | 'COMPLETED'
        | 'DELETED'
        | 'WITHDRAWN'
        | 'REMOVED'
        | null;
      existingSnapshot: components['schemas']['Existing'] | null;
      /** @enum {array} */
      adds: 'BALANCE';
      conflicts: components['schemas']['Conflict'][];
      explanation: string | null;
    };
    ImportStatementBalanceRule: {
      /** @description RE2 pattern with the named groups date and amount, and optionally currency and sign, e.g. Kontostand vom (?P<date>\S+): (?P<amount>\S+). A statement with sections in several currencies needs the currency group: without it, every balance is taken to be in the account's currency. The date group may be left out when statementDatePattern gives the date. */
      pattern?: string;
      /** @description Optional: the date's format, if not the template's date format. */
      dateFormat?: string;
      /** @description Optional RE2 pattern with the one named group date, e.g. Abrechnung vom \S+ bis (?P<date>\S+): its first match in the file with a readable date dates every balance line that has no date of its own. */
      statementDatePattern?: string;
      /** @description Optional: the format of statementDatePattern's date, if not the balance lines'. */
      statementDateFormat?: string;
    };
    ImportStatementBalanceRuleResponse: {
      /** @description RE2 pattern with the named groups date and amount, and optionally currency and sign, e.g. Kontostand vom (?P<date>\S+): (?P<amount>\S+). A statement with sections in several currencies needs the currency group: without it, every balance is taken to be in the account's currency. The date group may be left out when statementDatePattern gives the date. */
      pattern: string;
      /** @description Optional: the date's format, if not the template's date format. */
      dateFormat: string | null;
      /** @description Optional RE2 pattern with the one named group date, e.g. Abrechnung vom \S+ bis (?P<date>\S+): its first match in the file with a readable date dates every balance line that has no date of its own. */
      statementDatePattern: string | null;
      /** @description Optional: the format of statementDatePattern's date, if not the balance lines'. */
      statementDateFormat: string | null;
    };
    ImportTemplateCandidateResponse: {
      template: components['schemas']['ImportTemplateResponse'];
      match: string;
    };
    ImportTemplateRequest: {
      name: string;
      /** Format: uuid */
      institutionCatalogueId?: string;
      templateClass?: string;
      delimiter?: string;
      /** @enum {string} */
      encoding?: 'UTF-8' | 'ISO-8859-1' | 'windows-1252';
      decimalSeparator?: string;
      thousandsSeparator?: string;
      /** @description java.time pattern, e.g. dd.MM.uuuu (yyyy is accepted as well). */
      dateFormat?: string;
      /** Format: int32 */
      headerRowIndex?: number;
      /** Format: int32 */
      preambleRowCount?: number;
      /** Format: int32 */
      trailingSummaryRowCount?: number;
      amountRepresentation?: string;
      currencyMode?: string;
      fixedCurrency?: string;
      columnMapping: components['schemas']['ImportColumnMapping'];
      typeMapping?: {
        [key: string]: string;
      };
      accountIdentificationStrategy?: string;
      headerColumns?: string[];
      fileFormat?: string;
      pdfLayout?: components['schemas']['ImportPdfLayout'];
      descriptionTypePatterns?: {
        [key: string]: string;
      };
      rowFilter?: components['schemas']['ImportRowFilter'];
      accountIdentifier?: components['schemas']['ImportAccountIdentifierRule'];
      statementBalance?: components['schemas']['ImportStatementBalanceRule'];
      holdingsRule?: components['schemas']['ImportHoldingsRule'];
      /** @description US-07-22: RE2 pattern (matched ignoring case) for the description of a move between the account and its savings pocket. Such a row is a TRANSFER, and its commit books the other leg on the pocket account. */
      savingsPocketPattern?: string;
    };
    ImportTemplateResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      familyId: string;
      name: string;
      /** Format: uuid */
      institutionCatalogueId: string | null;
      templateClass: string;
      templateVersion: string;
      /** Format: date */
      effectiveFrom: string;
      current: boolean;
      active: boolean;
      systemProvided: boolean;
      canEdit: boolean;
      delimiter: string;
      encoding: string;
      decimalSeparator: string;
      thousandsSeparator: string | null;
      dateFormat: string;
      /** Format: int32 */
      headerRowIndex: number;
      /** Format: int32 */
      preambleRowCount: number;
      /** Format: int32 */
      trailingSummaryRowCount: number;
      amountRepresentation: string;
      currencyMode: string;
      fixedCurrency: string | null;
      columnMapping: components['schemas']['ImportColumnMappingResponse'];
      typeMapping: {
        [key: string]: string;
      };
      accountIdentificationStrategy: string;
      headerColumns: string[] | null;
      headerFingerprint: string | null;
      fileFormat: string;
      pdfLayout: components['schemas']['ImportPdfLayoutResponse'] | null;
      /** Format: int32 */
      version: number;
      descriptionTypePatterns: {
        [key: string]: string;
      };
      rowFilter: components['schemas']['ImportRowFilterResponse'] | null;
      accountIdentifier: components['schemas']['ImportAccountIdentifierRuleResponse'] | null;
      statementBalance: components['schemas']['ImportStatementBalanceRuleResponse'] | null;
      holdingsRule: components['schemas']['ImportHoldingsRuleResponse'] | null;
      savingsPocketPattern: string | null;
    };
    ImportTemplateTestResponse: {
      headerColumns: string[];
      headerFingerprint: string | null;
      /** Format: int32 */
      rowCount: number;
      /** Format: int32 */
      parsedRowCount: number;
      /** Format: int32 */
      errorRowCount: number;
      /** Format: int32 */
      skippedRowCount: number;
      errorCounts: {
        [key: string]: number;
      };
      rows: components['schemas']['ImportPreviewRowResponse'][];
      accountIdentifierFound: boolean | null;
      /** Format: int32 */
      statementBalanceCount: number | null;
      /** Format: int32 */
      statementBalanceUnreadableCount: number | null;
    };
    InstitutionCatalogueEntrySummaryResponse: {
      /** Format: uuid */
      id: string;
      name: string;
      country: string;
      institutionType: string;
      identifier: string | null;
      logoUrl: string | null;
      /** @description US-04-10: the file formats a statement of this institution can be imported in, sorted; empty when it has to be entered by hand. */
      importFormats: ('CAMT' | 'CSV' | 'PDF' | 'SPREADSHEET')[];
    };
    LastImport: {
      /** Format: date-time */
      uploadedAt: string;
      /** Format: date-time */
      committedAt: string;
      /** @enum {string} */
      fileFormat: 'CSV' | 'SPREADSHEET' | 'PDF' | 'CAMT';
      /** Format: int32 */
      transactionCount: number;
    };
    LinkSavingsPocketRequest: {
      /** Format: uuid */
      savingsPocketAccountId: string;
    };
    LoanRepaymentResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      loanAccountId: string;
      /** Format: uuid */
      payingAccountId: string;
      /** Format: date */
      bookingDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      currency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      interestAmount: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      principalAmount: DecimalString | null;
      splitSource: string;
      splitEstimated: boolean;
      /** Format: uuid */
      amortisationScheduleEntryId: string | null;
      externalId: string | null;
      transactions: components['schemas']['TransactionResponse'][];
      /** Format: date-time */
      createdAt: string;
    };
    LoanRepaymentYearTotalResponse: {
      /** Format: int32 */
      year: number;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amountPaid: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      principalPaid: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      interestPaid: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      unknownSplitAmount: DecimalString;
      /** Format: int64 */
      paymentCount: number;
      splitEstimated: boolean;
    };
    LoanRepaymentYearlyTotalsResponse: {
      /** Format: uuid */
      loanAccountId: string;
      currency: string;
      years: components['schemas']['LoanRepaymentYearTotalResponse'][];
    };
    LoginRequest: {
      email: string;
      password: string;
    };
    LoginResponse: {
      mfaRequired: boolean;
      mfaChallengeToken: string | null;
      tokens: components['schemas']['AuthTokensResponse'] | null;
    };
    MfaConfirmRequest: {
      code: string;
    };
    MfaDisableRequest: {
      password: string;
      code?: string;
    };
    MfaEnrollmentRequest: {
      password: string;
    };
    MfaEnrollmentResponse: {
      secret: string;
      otpauthUri: string;
    };
    MfaVerifyRequest: {
      challengeToken: string;
      code: string;
    };
    NetWorthResponse: {
      currency: string;
      /** Format: date */
      asOf: string;
      /**
       * Format: decimal
       * @description Sum of known asset values, including the magnitude of credit balances on liability accounts.
       */
      totalAssets: DecimalString;
      /**
       * Format: decimal
       * @description Sum of positive amounts owed on liability accounts, excluding credit balances.
       */
      totalLiabilities: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      netWorth: DecimalString;
      complete: boolean;
      approximate: boolean;
      warnings: string[];
      sections: components['schemas']['NetWorthSectionResponse'][];
      composition: components['schemas']['AssetCompositionResponse'];
      accounts: components['schemas']['AccountValuation'][];
    };
    NetWorthSectionResponse: {
      /** @enum {string} */
      section:
        | 'CASH_AND_SAVINGS'
        | 'PILLAR_3A'
        | 'PENSION'
        | 'DEPOT'
        | 'CRYPTO'
        | 'CARDS'
        | 'PROPERTY_AND_MORTGAGE'
        | 'OTHER';
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      subtotal: DecimalString;
      complete: boolean;
      /** @enum {string} */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      /** Format: int32 */
      accountCount: number;
    };
    OpeningBalanceRequest: {
      /** Format: date */
      date: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance: DecimalString;
      currency: string;
      acknowledgeEarlierTransactions?: boolean;
    };
    OpeningBalanceResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      accountId: string;
      /** Format: date */
      date: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance: DecimalString;
      currency: string;
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      updatedAt: string | null;
      /** Format: int32 */
      version: number;
      warnings: string[];
    };
    PageMetadata: {
      /** Format: int32 */
      number: number;
      /** Format: int32 */
      size: number;
      /** Format: int64 */
      totalElements: number;
      /** Format: int32 */
      totalPages: number;
    };
    PageResponseAccountListItemResponse: {
      content: components['schemas']['AccountListItemResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseAccountSnapshotResponse: {
      content: components['schemas']['AccountSnapshotResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseAdminWorkspaceSummaryResponse: {
      content: components['schemas']['AdminWorkspaceSummaryResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseAmortisationScheduleEntryResponse: {
      content: components['schemas']['AmortisationScheduleEntryResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseCategorizationRuleResponse: {
      content: components['schemas']['CategorizationRuleResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseCategoryResponse: {
      content: components['schemas']['CategoryResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseCustomAssetValuationResponse: {
      content: components['schemas']['CustomAssetValuationResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseImportBatchResponse: {
      content: components['schemas']['ImportBatchResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseImportRowResponse: {
      content: components['schemas']['ImportRowResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseImportTemplateCandidateResponse: {
      content: components['schemas']['ImportTemplateCandidateResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseImportTemplateResponse: {
      content: components['schemas']['ImportTemplateResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseInstitutionCatalogueEntrySummaryResponse: {
      content: components['schemas']['InstitutionCatalogueEntrySummaryResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseLoanRepaymentResponse: {
      content: components['schemas']['LoanRepaymentResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponsePortfolioListItemResponse: {
      content: components['schemas']['PortfolioListItemResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseReconciliationResultResponse: {
      content: components['schemas']['ReconciliationResultResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseSessionSummaryResponse: {
      content: components['schemas']['SessionSummaryResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseSettlementMatchResponse: {
      content: components['schemas']['SettlementMatchResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseTransactionHistoryEntryResponse: {
      content: components['schemas']['TransactionHistoryEntryResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseTransactionResponse: {
      content: components['schemas']['TransactionResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    PageResponseWorkspaceMemberListItemResponse: {
      content: components['schemas']['WorkspaceMemberListItemResponse'][];
      page: components['schemas']['PageMetadata'];
    };
    Pageable: {
      /** Format: int32 */
      page?: number;
      /** Format: int32 */
      size?: number;
      sort?: string[];
    };
    Point: {
      /** Format: date */
      date: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      value: DecimalString;
      estimated: boolean;
    };
    PortfolioListItemResponse: {
      /** Format: uuid */
      id: string;
      /** Format: int32 */
      version: number;
      name: string;
      /** Format: uuid */
      catalogueInstitutionId: string | null;
      institutionType: string;
      country: string | null;
      logoUrl: string | null;
      /** @enum {string} */
      portfolioType:
        | 'BANK'
        | 'PORTFOLIO'
        | 'PILLAR_3A'
        | 'PENSION_FUND'
        | 'CRYPTO'
        | 'PERSONAL_ASSETS'
        | 'MIXED';
      portfolioTypeOverridden: boolean;
      personalAssetsDefault: boolean;
      /** Format: int32 */
      activeAccountCount: number;
      portfolioCurrency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      total: DecimalString;
      workspaceCurrency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      totalInWorkspaceCurrency: DecimalString;
      complete: boolean;
      /** @enum {string} */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      /** Format: date */
      asOf: string;
      institutionName: string | null;
      change: components['schemas']['PortfolioPeriodChange'] | null;
    };
    PortfolioPeriodChange: {
      period: string;
      /** Format: date */
      from: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      percent: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      returnPercent: DecimalString | null;
      /** Format: date */
      returnFrom: string | null;
    };
    PortfolioResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      catalogueInstitutionId: string | null;
      name: string;
      country: string | null;
      institutionType: string;
      identifier: string | null;
      logoUrl: string | null;
      portfolioCurrency: string;
      /** @enum {string} */
      portfolioType:
        | 'BANK'
        | 'PORTFOLIO'
        | 'PILLAR_3A'
        | 'PENSION_FUND'
        | 'CRYPTO'
        | 'PERSONAL_ASSETS'
        | 'MIXED';
      portfolioTypeOverridden: boolean;
      personalAssetsDefault: boolean;
      status: string;
      /** Format: int32 */
      version: number;
    };
    PortfolioSummaryResponse: {
      /** Format: uuid */
      institutionId: string;
      portfolioCurrency: string;
      currency: string;
      /**
       * Format: decimal
       * @description Sum of known asset values, including the magnitude of credit balances on liability accounts.
       */
      totalAssets: DecimalString;
      /**
       * Format: decimal
       * @description Sum of positive amounts owed on liability accounts, excluding credit balances.
       */
      totalLiabilities: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      netValue: DecimalString;
      complete: boolean;
      warnings: string[];
      accounts: components['schemas']['AccountContribution'][];
    };
    PortfolioViewResponse: {
      /** Format: uuid */
      portfolioId: string;
      name: string;
      /** @enum {string} */
      portfolioType:
        | 'BANK'
        | 'PORTFOLIO'
        | 'PILLAR_3A'
        | 'PENSION_FUND'
        | 'CRYPTO'
        | 'PERSONAL_ASSETS'
        | 'MIXED';
      portfolioTypeOverridden: boolean;
      personalAssetsDefault: boolean;
      portfolioCurrency: string;
      workspaceCurrency: string;
      /** Format: date */
      asOf: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      total: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      totalInWorkspaceCurrency: DecimalString;
      complete: boolean;
      /** @enum {string} */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      warnings: string[];
      sections: components['schemas']['Section'][];
      institutionName: string | null;
      logoUrl: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      conversionRate: DecimalString | null;
      /** Format: date */
      conversionRateDate: string | null;
      conversionRateCarriedForward: boolean;
      conversionRateStale: boolean;
      lastImport: components['schemas']['LastImport'] | null;
    };
    Position: {
      /** Format: int32 */
      rowNumber: number;
      isin: string | null;
      symbol: string | null;
      name: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      quantity: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      reportedPrice: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      reportedValue: DecimalString;
      reportedCurrency: string;
      /**
       * Format: decimal
       * @description US-15-08: the total cost as the statement prints it. A commit stores it with a new holding or where a held position has none, never over one.
       */
      reportedCostBasis: DecimalString | null;
      /** @description US-15-08: the currency of reportedCostBasis. */
      reportedCostBasisCurrency: string | null;
      /** @enum {string} */
      resolution: 'RESOLVED' | 'UNRESOLVED';
      /** @description No security has this ISIN yet: the commit adds it to the security master. Otherwise create an UNRESOLVED position's security before the commit. */
      addsSecurity: boolean;
      /** Format: uuid */
      securityId: string | null;
      warnings: components['schemas']['ImportRowErrorResponse'][];
    };
    ReassignAccountPortfolioRequest: {
      /** Format: uuid */
      portfolioId: string;
    };
    ReconciliationDecisionRequest: {
      note: string;
    };
    ReconciliationResultResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      accountId: string;
      /** Format: uuid */
      snapshotId: string;
      /** Format: date */
      asOf: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      differenceAmount: DecimalString | null;
      currency: string;
      probableCause: string | null;
      status: string;
      /** Format: date-time */
      resolvedAt: string | null;
      /** Format: date-time */
      createdAt: string;
      resolutionNote: string | null;
      /** Format: uuid */
      resolutionTransactionId: string | null;
      /** Format: int32 */
      version: number;
      finalized: boolean;
    };
    ReconciliationStatusResponse: {
      status: string;
      reason: string | null;
      /** Format: date */
      asOf: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      openDifference: DecimalString | null;
      currency: string | null;
    };
    RecordAccountSnapshotRequest: {
      /** Format: date */
      snapshotDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance?: DecimalString;
      holdings?: components['schemas']['SnapshotHoldingRequest'][];
      foreignCashBalances?: components['schemas']['SnapshotCashBalance'][];
    };
    ReferenceDataResponse: {
      packageVersion: string;
      /** Format: date */
      publicationDate: string;
      /** Format: date-time */
      importedAt: string;
      /** Format: uuid */
      importedBy: string | null;
      contents: components['schemas']['Contents'];
      stalenessWarnings: components['schemas']['StalenessWarning'][];
    };
    RefreshTokenRequest: {
      refreshToken: string;
    };
    ReplaceAccountSnapshotRequest: {
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      balance?: DecimalString;
      holdings?: components['schemas']['SnapshotHoldingRequest'][];
      foreignCashBalances?: components['schemas']['SnapshotCashBalance'][];
    };
    ResolvedDataCheckResponse: {
      /** @enum {string} */
      kind:
        | 'BALANCE_DIFFERS'
        | 'VALUE_UNKNOWN'
        | 'VALUE_STALE'
        | 'COST_BASIS_MISSING'
        | 'COST_BASIS_FOREIGN'
        | 'SECURITY_UNRESOLVED'
        | 'SECURITY_INCOMPLETE'
        | 'UNCATEGORISED'
        | 'NEGATIVE_UNITS'
        | 'SELL_WITHOUT_BUY'
        | 'STATEMENT_GAP'
        | 'DUPLICATE_SUSPECTED';
      /** Format: uuid */
      accountId: string;
      accountName: string;
      /** Format: uuid */
      portfolioId: string;
      portfolioName: string;
      /** Format: date */
      asOf: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      differenceAmount: DecimalString | null;
      currency: string;
      /** Format: uuid */
      reconciliationId: string;
      resolution: string;
      /** Format: date-time */
      resolvedAt: string;
    };
    Section: {
      /** @enum {string} */
      section:
        | 'CASH_AND_SAVINGS'
        | 'PILLAR_3A'
        | 'PENSION'
        | 'DEPOT'
        | 'CRYPTO'
        | 'CARDS'
        | 'PROPERTY_AND_MORTGAGE'
        | 'OTHER';
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      subtotal: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      subtotalInWorkspaceCurrency: DecimalString;
      complete: boolean;
      /** @enum {string} */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      accounts: components['schemas']['AccountRow'][];
    };
    SectionChange: {
      /** @enum {string} */
      section:
        | 'CASH_AND_SAVINGS'
        | 'PILLAR_3A'
        | 'PENSION'
        | 'DEPOT'
        | 'CRYPTO'
        | 'CARDS'
        | 'PROPERTY_AND_MORTGAGE'
        | 'OTHER';
      change: components['schemas']['Change'];
    };
    SecurityCompleteness: {
      complete: boolean;
      missingFields: string[];
    };
    SecurityPositionResponse: {
      /** Format: uuid */
      securityId: string;
      displayName: string;
      isin: string | null;
      /** @description The accounts holding the security, oldest account first. */
      accountIds: string[];
      /**
       * Format: date
       * @description Date of the oldest holdings statement among those accounts.
       */
      asOf: string;
      /**
       * Format: decimal
       * @description Units held, all accounts together.
       */
      quantity: DecimalString;
      /**
       * Format: decimal
       * @description Value in the response's currency at today's exchange rates. Null when an account's value is unknown.
       */
      value: DecimalString | null;
      /**
       * Format: decimal
       * @description Percent of the response's totalValue, two decimals. The shares of all positions with a value add up to 100.00. Null when value is.
       */
      share: DecimalString | null;
      /**
       * Format: decimal
       * @description Total cost in costBasisCurrency. Null when an account's cost basis is missing, or when the cost bases are not all known in one currency. Never converted at today's rate.
       */
      costBasis: DecimalString | null;
      /** @description Currency of costBasis and unrealisedGain, which can differ from the response's currency. Null when costBasis is. */
      costBasisCurrency: string | null;
      /** @description Whether any part of costBasis is estimated. */
      costBasisEstimated: boolean;
      /** @description Whether any part of costBasis is calculated from the account's buys and sells (US-15-15). */
      costBasisFromOrders: boolean;
      /**
       * Format: int32
       * @description How many of the accounts have no cost basis for the security.
       */
      missingCostBasisCount: number;
      /**
       * Format: decimal
       * @description Value minus cost basis, both in costBasisCurrency.
       */
      unrealisedGain: DecimalString | null;
      /**
       * Format: decimal
       * @description unrealisedGain in percent of costBasis, two decimals. Null when unrealisedGain is, and for a cost basis of zero.
       */
      unrealisedGainPercent: DecimalString | null;
      /**
       * @description Why unrealisedGain is null; null when it is known.
       * @enum {string|null}
       */
      missingGainReason: 'COST_BASIS_MISSING' | 'COST_CURRENCY' | 'VALUE_UNKNOWN' | null;
      /**
       * @description The worst status of the accounts' positions. STALE when the value or the gain uses an outdated exchange rate, or when the oldest statement (asOf) is outdated, as for the account's own value.
       * @enum {string}
       */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
    };
    SecurityPositionsResponse: {
      /** @description Currency of totalValue and every position's value. */
      currency: string;
      /**
       * Format: date
       * @description Date of the oldest holdings statement included; null without any position.
       */
      asOf: string | null;
      /**
       * Format: decimal
       * @description Sum of the known position values. Excludes cash held in the accounts, so it can differ from their market value.
       */
      totalValue: DecimalString;
      /** @description False when at least one position's value is unknown and not in the total. */
      complete: boolean;
      /**
       * @description The worst status of the positions.
       * @enum {string}
       */
      valueStatus: 'CURRENT' | 'ESTIMATED' | 'STALE' | 'UNRECONCILED' | 'UNKNOWN';
      /** @description By value descending (unknown values last), then securityId. */
      positions: components['schemas']['SecurityPositionResponse'][];
    };
    SecurityResponse: {
      /** Format: uuid */
      id: string;
      isin: string | null;
      syntheticKey: string | null;
      displayName: string;
      legalName: string;
      denominationCurrency: string;
      instrumentType: string | null;
      assetClass: string | null;
      securityCountry: string | null;
      issuerCountry: string | null;
      state: string;
      completeness: components['schemas']['SecurityCompleteness'];
    };
    SessionSummaryResponse: {
      /** Format: uuid */
      id: string;
      deviceLabel: string | null;
      status: string;
      /** Format: date-time */
      createdAt: string;
      /** Format: date-time */
      lastSeenAt: string;
      current: boolean;
    };
    SetSettlementSourceRequest: {
      /** Format: uuid */
      settlementSourceAccountId?: string;
    };
    SetStatementConfigRequest: {
      /** Format: int32 */
      statementDay?: number;
      /** Format: int32 */
      dueDateOffsetDays?: number;
    };
    SetTransactionCategoryRequest: {
      /** Format: uuid */
      categoryId: string;
    };
    SettlementMatchResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      cardAccountId: string;
      /** Format: uuid */
      paymentAccountId: string;
      /** Format: uuid */
      paymentTransactionId: string;
      /** Format: uuid */
      cardTransactionId: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      currency: string;
      /** Format: date */
      paymentBookingDate: string;
      status: string;
      matchBasis: string;
      /** Format: date-time */
      decidedAt: string | null;
      /** Format: date-time */
      createdAt: string;
      matchKind: string;
      /** Format: uuid */
      debitAccountId: string;
      /** Format: uuid */
      debitTransactionId: string;
      /** Format: uuid */
      creditAccountId: string;
      /** Format: uuid */
      creditTransactionId: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      transferFxRate: DecimalString | null;
      /** Format: int32 */
      version: number;
    };
    SettlementMatchRunResponse: {
      /** Format: int32 */
      newlyProposed: number;
      /** Format: int32 */
      newlyConfirmed: number;
    };
    SettlementSourceResponse: {
      /** Format: uuid */
      cardAccountId: string;
      /** Format: uuid */
      settlementSourceAccountId: string | null;
      /** Format: int32 */
      version: number;
    };
    SetupAdministratorRequest: {
      /** Format: email */
      email: string;
      password: string;
      /**
       * @deprecated
       * @description Legacy setup field, validated but ignored: setup creates no workspace. Create a Standard User to provision one.
       */
      workspaceName?: string;
      currencyCode: string;
    };
    SnapshotCashBalance: {
      currency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
    };
    SnapshotCashBalanceResponse: {
      currency: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
    };
    SnapshotHoldingCorrectionResponse: {
      /**
       * Format: date-time
       * @description When the position was last corrected.
       */
      correctedAt: string;
      /** @description Whether a member entered the holding's reportedCostBasis. */
      costBasisEntered: boolean;
      /**
       * Format: decimal
       * @description The units the statement lists.
       */
      statementQuantity: DecimalString;
      /**
       * Format: decimal
       * @description The value the statement prints, in reportedCurrency.
       */
      statementValue: DecimalString | null;
      /**
       * Format: decimal
       * @description The cost basis the statement prints; null when it prints none.
       */
      statementCostBasis: DecimalString | null;
      statementCostBasisCurrency: string | null;
    };
    /** @description Omit reportedValue, reportedCurrency and reportedPrice together, or supply reportedValue and reportedCurrency together. When supplying both, reportedPrice is optional. Other combinations return HTTP 422, as does reportedCostBasisCurrency or costBasisInAccountCurrency without reportedCostBasis. */
    SnapshotHoldingRequest: {
      /** Format: uuid */
      securityId: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      quantity: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      reportedCostBasis?: DecimalString;
      /** @description Currency of reportedCostBasis. Defaults to the account currency when the security or reportedCurrency is in it; a security's currency that was only taken from an imported statement does not count. On a replace, an unchanged cost basis whose currency is unknown may be sent back without one and stays unknown. Required otherwise (400). */
      reportedCostBasisCurrency?: string;
      /**
       * Format: decimal
       * @description For a cost basis in another currency: its cost in the account currency at the purchase-date rate(s), as the statement prints it. Omit for a cost basis in the account currency.
       */
      costBasisInAccountCurrency?: DecimalString;
      costBasisIsEstimated?: boolean;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      reportedPrice?: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      reportedValue?: DecimalString;
      reportedCurrency?: string;
    };
    SnapshotHoldingResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      securityId: string;
      isin: string | null;
      securityDisplayName: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      quantity: DecimalString;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      reportedCostBasis: DecimalString | null;
      /** @description Currency of reportedCostBasis; null when unknown (#527). */
      reportedCostBasisCurrency: string | null;
      /**
       * Format: decimal
       * @description For a cost basis in another currency: its cost in the account currency at the purchase-date rate(s), as reported. Never derived at today's rate; null for a cost basis in the account currency or when not reported (#527).
       */
      costBasisInAccountCurrency: DecimalString | null;
      costBasisIsEstimated: boolean;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      reportedPrice: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      reportedValue: DecimalString | null;
      reportedCurrency: string | null;
      /** @description What the statement said about a position a member corrected; null for one that stands as recorded. */
      correction: components['schemas']['SnapshotHoldingCorrectionResponse'] | null;
    };
    StalenessWarning: {
      code: string;
      subject: string;
      missingPeriod: string;
    };
    StatementConfigResponse: {
      /** Format: uuid */
      cardAccountId: string;
      /** Format: int32 */
      statementDay: number | null;
      /** Format: int32 */
      dueDateOffsetDays: number | null;
      /** Format: int32 */
      version: number;
    };
    TransactionCorrectionResponse: {
      /** Format: int32 */
      version: number;
      transaction: components['schemas']['TransactionResponse'];
      removal: components['schemas']['TransactionRemovalResponse'] | null;
    };
    TransactionHistoryEntryResponse: {
      /** Format: date-time */
      occurredAt: string;
      /** @description Open set; a client shows an unknown kind generically. Known: IMPORTED, IMPORT_CORRECTED (a member corrected the file's row in the import's preview, before it was recorded), CREATED, CATEGORY_ASSIGNED (automatic, or an older reset), CATEGORY_CHANGED (a member's choice), CATEGORY_RESET (a member's reset to automatic), CORRECTED, VOIDED, DELETED, RESTORED. */
      kind: string;
      /** @description The workspace member's display name; null for a system step. */
      actorDisplayName: string | null;
      /**
       * Format: uuid
       * @description Category kinds: the category before. Null when the row had no category, e.g. a type that is never categorized.
       */
      fromCategoryId: string | null;
      /**
       * Format: uuid
       * @description Category kinds: the category after.
       */
      toCategoryId: string | null;
      /**
       * Format: uuid
       * @description CORRECTED: the row this one corrects. VOIDED: the reversing entry. RESTORED: the voided row this copy restores.
       */
      relatedTransactionId: string | null;
      /** @description IMPORTED, IMPORT_CORRECTED: the import the row came from. */
      importBatch: components['schemas']['TransactionImportBatchResponse'] | null;
      /** @description VOIDED: the reason given. */
      reason: string | null;
    };
    TransactionImportBatchResponse: {
      /** Format: uuid */
      id: string;
      /**
       * @description Statement format the transaction was imported from.
       * @enum {string}
       */
      fileFormat: 'CSV' | 'SPREADSHEET' | 'PDF' | 'CAMT';
      /** Format: date-time */
      uploadedAt: string;
    };
    TransactionRemovalResponse: {
      removal: string;
      /** Format: int32 */
      version: number;
      affected: components['schemas']['TransactionResponse'][];
      reversals: components['schemas']['TransactionResponse'][];
      unmatchedTransactionIds: string[];
      restored: components['schemas']['TransactionResponse'][];
    };
    TransactionResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      accountId: string;
      accountName: string;
      /** Format: uuid */
      portfolioId: string | null;
      portfolioName: string | null;
      transactionType: string;
      /** Format: date */
      bookingDate: string;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amount: DecimalString;
      currency: string;
      merchantDescription: string | null;
      counterpartyName: string | null;
      mcc: string | null;
      notes: string | null;
      source: string;
      externalId: string | null;
      internalTransfer: boolean;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      fxRateToAccountCurrency: DecimalString | null;
      fxRateEstimated: boolean;
      /** Format: uuid */
      relatedTransactionId: string | null;
      /** Format: date-time */
      createdAt: string;
      /** Format: uuid */
      securityId: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      quantity: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      unitPrice: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      feeAmount: DecimalString | null;
      /** Format: date */
      tradeDate: string | null;
      /** Format: date */
      settlementDate: string | null;
      /**
       * Format: date-time
       * @description When the broker executed the trade (#717), as an instant normalised to UTC (ends in Z): the offset the source or client sent is not kept. Convert it to the viewer's or the venue's zone before showing a time of day.
       */
      executedAt: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      grossAmount: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      taxWithheldAmount: DecimalString | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      netAmount: DecimalString | null;
      /** Format: uuid */
      categoryId: string | null;
      categoryAssignedBy: string | null;
      removal: string | null;
      reconciliationAdjustment: string | null;
      /** Format: date-time */
      voidedAt: string | null;
      voidReason: string | null;
      /** Format: uuid */
      replacesTransactionId: string | null;
      /** Format: uuid */
      correctsTransactionId: string | null;
      /** Format: uuid */
      restoresTransactionId: string | null;
      /** Format: date-time */
      deletedAt: string | null;
      /** Format: uuid */
      counterpartyAccountId: string | null;
      counterpartyAccountName: string | null;
      /**
       * Format: decimal
       * @description Exact decimal encoded as a plain JSON string. Strings are canonical on requests; JSON numbers remain accepted for compatibility.
       */
      amountInAccountCurrency: DecimalString | null;
      bankTransactionCode: string | null;
      importBatch: components['schemas']['TransactionImportBatchResponse'] | null;
      /** Format: int32 */
      version: number;
      warnings: string[];
    };
    Unreadable: {
      /** Format: int32 */
      rowNumber: number;
      line: string;
      error: components['schemas']['ImportRowErrorResponse'];
    };
    UpdateAccountRequest: {
      name: string;
      accountType: string;
      nativeCurrency: string;
      jurisdiction?: string;
      /** Format: date */
      openedAt?: string;
      /** Format: date */
      closedAt?: string;
    };
    UpdateCategoryRequest: {
      /** Format: uuid */
      parentId?: string | null;
      nameEn: string;
      nameDe: string;
    };
    UpdateFxImportIntervalRequest: {
      /**
       * Format: int32
       * @enum {integer}
       */
      intervalHours: '1' | '2' | '6' | '12' | '24';
    };
    UpdatePortfolioRequest: {
      name: string;
      country?: string;
      logoUrl?: string;
      portfolioType: string;
    };
    UpdateWorkspaceCurrencyRequest: {
      currency: string;
    };
    UpdateWorkspaceNameRequest: {
      /** @description The new name, at most 60 characters after surrounding spaces are removed; null or blank clears it. */
      name: string | null;
    };
    UserSummaryResponse: {
      /** Format: uuid */
      id: string;
      email: string;
      role: string;
      status: string;
      language: string;
      /** Format: int32 */
      version: number;
    };
    ValueHistoryResponse: {
      currency: string;
      /** @enum {string} */
      period: '1W' | '1M' | 'YTD' | '1Y' | '5Y' | 'MAX';
      /**
       * Format: date
       * @description The start of the requested period; change covers from to to. For 5Y the first point is later when tracking began inside the period (#746).
       */
      from: string;
      /** Format: date */
      to: string;
      /** @description Sampled values from the first chart date to to. The first chart date is from, except for 5Y: there it is the first tracked day when that is later. */
      points: components['schemas']['Point'][];
      change: components['schemas']['Change'];
      sections: components['schemas']['SectionChange'][];
      complete: boolean;
      warnings: string[];
      warningCodes: (
        | 'VALUE_UNKNOWN'
        | 'INCEPTION_UNCERTAIN'
        | 'LIFECYCLE_UNVERIFIED'
        | 'ATTRIBUTION_PENDING_REVIEW'
        | 'ATTRIBUTION_FX_UNAVAILABLE'
        | 'CAPITAL_MOVEMENTS_UNAVAILABLE'
        | 'TRANSACTIONS_BEFORE_OPENING_BALANCE'
        | 'BOOKED_BEFORE_OPENING_BALANCE'
        | 'OPEN_RECONCILIATION_DIFFERENCE'
      )[];
    };
    WorkspaceMemberListItemResponse: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      userId: string;
      displayName: string;
      active: boolean;
      /** Format: int32 */
      version: number;
    };
    WorkspaceMemberSummaryResponse: {
      /** Format: uuid */
      id: string;
      displayName: string;
      status: string;
      /** Format: date */
      memberSince: string;
      /** Format: date */
      memberUntil: string | null;
      /** Format: int32 */
      version: number;
    };
    WorkspaceResponse: {
      /** Format: uuid */
      id: string;
      name: string | null;
      currency: string;
      /** Format: int32 */
      version: number;
    };
  };
  responses: {
    /** @description Error response using the TrackMyWealth problem-detail contract. */
    ApiProblemResponse: {
      headers: {
        /** @description Correlation id assigned to this request. */
        'X-Correlation-Id'?: string;
        traceparent: components['headers']['Traceparent'];
        [name: string]: unknown;
      };
      content: {
        'application/problem+json': components['schemas']['ApiProblem'];
      };
    };
  };
  parameters: {
    /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
    AppVersion: string;
    /** @description W3C trace context. Invalid or absent values start a trace. */
    Traceparent: string;
  };
  requestBodies: never;
  headers: {
    /** @description Strong ETag of the returned resource's version, for example "7". Send it as If-Match to change or delete this version of the resource. */
    ETag: string;
    /** @description URL of the created resource. */
    Location: string;
    /** @description W3C trace context for the server span. */
    Traceparent: string;
  };
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  listAccounts: {
    parameters: {
      query?: {
        portfolioId?: string;
        accountType?: string;
        /** @description Only the accounts in this section of the net worth: the active ones its subtotal counts, or the archived ones with archived=true. A blank or unknown section is a 400 VALIDATION_FAILED. */
        section?:
          | 'CASH_AND_SAVINGS'
          | 'PILLAR_3A'
          | 'PENSION'
          | 'DEPOT'
          | 'CRYPTO'
          | 'CARDS'
          | 'PROPERTY_AND_MORTGAGE'
          | 'OTHER';
        archived?: boolean;
        /** @description ISO 4217 code of the currency for balanceInRequestedCurrency; the workspace's currency when absent or blank. */
        currency?: string;
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseAccountListItemResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createAccount: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreateAccountRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getAccount: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  updateAccount: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['UpdateAccountRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMMUTABLE_FIELD`: A field that never changes after creation, such as an account's type or currency.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listAmortisationEntries: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: dueDate,asc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('dueDate' | 'dueDate,asc' | 'dueDate,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseAmortisationScheduleEntryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createAmortisationEntry: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AmortisationScheduleEntryRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AmortisationScheduleEntryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  replaceAmortisationEntry: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        entryId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AmortisationScheduleEntryRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AmortisationScheduleEntryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  deleteAmortisationEntry: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        entryId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description No Content */
      204: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content?: never;
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  archiveAccount: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getAccountBalance: {
    parameters: {
      query?: {
        asOf?: string;
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountValuation'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getAccountHistory: {
    parameters: {
      query?: {
        /** @description The history window: 1W, 1M, YTD, 1Y, 5Y or MAX; any other value is a 400 VALIDATION_FAILED. */
        period?: string;
        /** @description Display currency. Defaults to the account currency. */
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ValueHistoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getAccountIdentifier: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountIdentifierResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  setAccountIdentifier: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AccountIdentifierRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountIdentifierResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_IDENTIFIER_IN_USE`: Another account of the workspace is already registered with this identifier.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_IDENTIFIER_INVALID`: Not a valid account identifier for this account (IBAN check digits, masked card number).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_IDENTIFICATION_UNAVAILABLE`: Account identification is switched off on this server (no key configured).
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  clearAccountIdentifier: {
    parameters: {
      query?: {
        kind?: string;
      };
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountIdentifierResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_IDENTIFIER_INVALID`: Not a valid account identifier for this account (IBAN check digits, masked card number).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  setAccountIdentifierFromImport: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AccountIdentifierFromImportRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountIdentifierResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       *     - `ACCOUNT_IDENTIFIER_IN_USE`: Another account of the workspace is already registered with this identifier.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_NO_DATA_ROWS`: The file has a header but no data row.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       *     - `ACCOUNT_IDENTIFIER_NOT_IN_FILE`: The import file names no account identifier the template can read, or one of another kind.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       *     - `ACCOUNT_IDENTIFICATION_UNAVAILABLE`: Account identification is switched off on this server (no key configured).
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listImportBatches: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: uploadedAt,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('uploadedAt' | 'uploadedAt,asc' | 'uploadedAt,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseImportBatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createImportBatch: {
    parameters: {
      query?: {
        templateId?: string;
        snapshotDate?: string;
      };
      header?: {
        /** @description A fresh UUID for each upload, the same UUID on every retry of it (ADR 0006). A retry of the same upload within 24 hours answers the first upload's 201 again and creates no second batch. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: {
      content: {
        'multipart/form-data': {
          /** Format: binary */
          file: string;
        };
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          Location: components['headers']['Location'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportBatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_TOO_MANY_OPEN_BATCHES`: The account holds as many open import batches as it may (maxOpenBatches); commit or discard one first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_FILE_TOO_LARGE`: The uploaded file exceeds the 5 MB import limit.
       */
      413: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_NO_DATA_ROWS`: The file has a header but no data row.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_CAMT_UNSUPPORTED`: An XML file is no supported ISO 20022 message: only camt.053 and camt.052, versions 001.02, 001.04 and 001.08.
       *     - `IMPORT_CAMT_LIMIT_EXCEEDED`: A CAMT file holds more than one import may; exporting a shorter period helps.
       *     - `IMPORT_CAMT_MULTIPLE_ACCOUNTS`: A CAMT file holds statements of more than one account; import each account's file on its own.
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_SPREADSHEET_LIMIT_EXCEEDED`: A spreadsheet holds more sheets, rows, cells or text than one import may; exporting less helps.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_SPREADSHEET_BUSY`: The server is reading as many spreadsheets as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       *     - `ACCOUNT_IDENTIFICATION_UNAVAILABLE`: Account identification is switched off on this server (no key configured).
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getImportBatch: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportBatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  proposeAccountFromImportBatch: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportAccountProposalResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_NO_DATA_ROWS`: The file has a header but no data row.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  commitImportBatch: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportBatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       *     - `IMPORT_ACCOUNT_UNCONFIRMED`: The file's account identification needs the member's confirmation first (accountIdentification).
       *     - `IMPORT_SNAPSHOT_ALREADY_RECORDED`: The statement adds nothing to the imported snapshot of its account and date (existingSnapshotId); discard the import.
       *     - `IMPORT_SNAPSHOT_CONFLICT`: The statement differs from the imported snapshot of its account and date (existingSnapshotId, conflicts); nothing is overwritten.
       *     - `IMPORT_SNAPSHOT_RECONCILIATION_DECIDED`: The imported snapshot cannot change while a reconciliation decision on it stands (reconciliationResultId).
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       *     - `IMPORT_HOLDINGS_UNRESOLVED`: A holdings position resolves to no security (unresolved); create the security, then commit again.
       *     - `IMPORT_HOLDINGS_UNREADABLE`: A position or cash line of the holdings statement could not be read (rowNumbers); the template needs correcting.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  confirmImportBatchAccount: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportBatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  discardImportBatch: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportBatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getImportBatchErrors: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description The rows that could not be imported, as CSV */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'text/csv': string;
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  parseImportBatch: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ImportParseRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportBatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_NO_DATA_ROWS`: The file has a header but no data row.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_CAMT_UNSUPPORTED`: An XML file is no supported ISO 20022 message: only camt.053 and camt.052, versions 001.02, 001.04 and 001.08.
       *     - `IMPORT_CAMT_LIMIT_EXCEEDED`: A CAMT file holds more than one import may; exporting a shorter period helps.
       *     - `IMPORT_CAMT_MULTIPLE_ACCOUNTS`: A CAMT file holds statements of more than one account; import each account's file on its own.
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_SPREADSHEET_LIMIT_EXCEEDED`: A spreadsheet holds more sheets, rows, cells or text than one import may; exporting less helps.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_SPREADSHEET_BUSY`: The server is reading as many spreadsheets as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       *     - `ACCOUNT_IDENTIFICATION_UNAVAILABLE`: Account identification is switched off on this server (no key configured).
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  rollbackImportBatch: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ImportRollbackRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportRollbackResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       *     - `IMPORT_ROLLBACK_RECONCILIATION_DECIDED`: The batch cannot be rolled back while a reconciliation decision on its statement balance stands (reconciliationResultId); reopen it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listImportBatchRows: {
    parameters: {
      query?: {
        status?: string;
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: rowNumber,asc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('rowNumber' | 'rowNumber,asc' | 'rowNumber,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseImportRowResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  setImportRowIncluded: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
        rowNumber: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ImportRowInclusionRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportBatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       *     - `IMPORT_ROW_NOT_INCLUDABLE`: An import row with status ERROR cannot be included in the commit.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  correctImportRow: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
        rowNumber: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ImportRowCorrectionRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CorrectedImportRowResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  resetImportRowCorrection: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        batchId: string;
        rowNumber: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CorrectedImportRowResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_BATCH_STATE`: The import batch's status (status) does not allow this step; a retried commit gets this, never a second import.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getOpeningBalance: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['OpeningBalanceResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       *     - `OPENING_BALANCE_NOT_RECORDED`: The account has no opening balance yet; record one with POST.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  replaceOpeningBalance: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['OpeningBalanceRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['OpeningBalanceResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       *     - `OPENING_BALANCE_NOT_RECORDED`: The account has no opening balance yet; record one with POST.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `OPENING_BALANCE_AFTER_FIRST_TRANSACTION`: Live transactions are booked before the opening date (transactionCount, earliestBookingDate); move the date back or repeat with acknowledgeEarlierTransactions = true.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       *     - `OPENING_BALANCE_NOT_APPLICABLE`: This account takes no opening balance: a loan, a mortgage or a manually valued asset has a value source of its own.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  recordOpeningBalance: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['OpeningBalanceRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['OpeningBalanceResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `RETRY`: A concurrent request won a race for the same key; the retry answers with the winner.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       *     - `OPENING_BALANCE_AFTER_FIRST_TRANSACTION`: Live transactions are booked before the opening date (transactionCount, earliestBookingDate); move the date back or repeat with acknowledgeEarlierTransactions = true.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       *     - `OPENING_BALANCE_NOT_APPLICABLE`: This account takes no opening balance: a loan, a mortgage or a manually valued asset has a value source of its own.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  deleteOpeningBalance: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description No Content */
      204: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content?: never;
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       *     - `OPENING_BALANCE_NOT_RECORDED`: The account has no opening balance yet; record one with POST.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getAccountPositions: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountPositionsResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `POSITIONS_NOT_APPLICABLE`: This account does not hold securities positions.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  reassignAccountPortfolio: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ReassignAccountPortfolioRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listReconciliations: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: createdAt,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('createdAt' | 'createdAt,asc' | 'createdAt,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseReconciliationResultResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getReconciliation: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        resultId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReconciliationResultResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  acceptReconciliation: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        resultId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ReconciliationDecisionRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReconciliationResultResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `RECONCILIATION_STALE`: The reconciliation result no longer describes the newest comparison (status, differenceAmount); reload and decide again.
       *     - `RECONCILIATION_FINALIZED`: A newer snapshot has finalized this decision; correct the difference in the latest reconciliation.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  dismissReconciliation: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        resultId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ReconciliationDecisionRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReconciliationResultResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `RECONCILIATION_STALE`: The reconciliation result no longer describes the newest comparison (status, differenceAmount); reload and decide again.
       *     - `RECONCILIATION_FINALIZED`: A newer snapshot has finalized this decision; correct the difference in the latest reconciliation.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  reopenReconciliation: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        resultId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReconciliationResultResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `RECONCILIATION_STALE`: The reconciliation result no longer describes the newest comparison (status, differenceAmount); reload and decide again.
       *     - `RECONCILIATION_FINALIZED`: A newer snapshot has finalized this decision; correct the difference in the latest reconciliation.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listLoanRepayments: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: bookingDate,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('bookingDate' | 'bookingDate,asc' | 'bookingDate,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseLoanRepaymentResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  recordLoanRepayment: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreateLoanRepaymentRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoanRepaymentResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getLoanRepaymentYearlyTotals: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoanRepaymentYearlyTotalsResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  restoreAccount: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  linkAccountSavingsPocket: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['LinkSavingsPocketRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `SAVINGS_POCKET_IN_USE`: The chosen account is already the savings pocket of another account.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `SAVINGS_POCKET_NOT_APPLICABLE`: The account can have no savings pocket: a card, a loan, an account without transactions, or one that is itself another account's pocket.
       *     - `SAVINGS_POCKET_UNSUITABLE`: The chosen account cannot be the savings pocket: the account itself, not active, without transactions, a card or loan, in another currency, or with a pocket of its own.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listAccountSnapshots: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: snapshotDate,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('snapshotDate' | 'snapshotDate,asc' | 'snapshotDate,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseAccountSnapshotResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  recordAccountSnapshot: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['RecordAccountSnapshotRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSnapshotResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `RETRY`: A concurrent request won a race for the same key; the retry answers with the winner.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getAccountSnapshot: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        snapshotId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSnapshotResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  replaceAccountSnapshot: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        snapshotId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ReplaceAccountSnapshotRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSnapshotResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  correctAccountSnapshotHolding: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        snapshotId: string;
        securityId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CorrectSnapshotHoldingRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSnapshotResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  removeAccountSnapshotHoldingCorrection: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        snapshotId: string;
        securityId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSnapshotResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  confirmAccountSnapshotUnits: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        snapshotId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSnapshotResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  withdrawAccountSnapshotUnitsConfirmation: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        snapshotId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AccountSnapshotResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listAccountTransactions: {
    parameters: {
      query?: {
        uncategorized?: boolean;
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: bookingDate,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: (
          | 'bookingDate'
          | 'bookingDate,asc'
          | 'bookingDate,desc'
          | 'amount'
          | 'amount,asc'
          | 'amount,desc'
        )[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseTransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  recordTransaction: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreateTransactionRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `RETRY`: A concurrent request won a race for the same key; the retry answers with the winner.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listRemovedTransactions: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseTransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getAccountTransaction: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  correctTransaction: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CorrectTransactionRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionCorrectionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `RECONCILIATION_ADJUSTMENT_LOCKED`: The transaction is the adjusting entry of an accepted reconciliation; reopen the reconciliation result instead.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  removeTransaction: {
    parameters: {
      query?: {
        reason?: string;
      };
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionRemovalResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `RECONCILIATION_ADJUSTMENT_LOCKED`: The transaction is the adjusting entry of an accepted reconciliation; reopen the reconciliation result instead.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  overrideTransactionCategory: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SetTransactionCategoryRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `RECONCILIATION_ADJUSTMENT_LOCKED`: The transaction is the adjusting entry of an accepted reconciliation; reopen the reconciliation result instead.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  resetTransactionCategory: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `RECONCILIATION_ADJUSTMENT_LOCKED`: The transaction is the adjusting entry of an accepted reconciliation; reopen the reconciliation result instead.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getTransactionHistory: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: occurredAt,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('occurredAt' | 'occurredAt,asc' | 'occurredAt,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseTransactionHistoryEntryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  restoreTransaction: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionRemovalResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `RECONCILIATION_ADJUSTMENT_LOCKED`: The transaction is the adjusting entry of an accepted reconciliation; reopen the reconciliation result instead.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  confirmUntrackedTransfer: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  undoUntrackedTransfer: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
        transactionId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['TransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listAccountValuations: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: valuationDate,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('valuationDate' | 'valuationDate,asc' | 'valuationDate,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseCustomAssetValuationResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  recordAccountValuation: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        accountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreateCustomAssetValuationRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CustomAssetValuationResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  runSettlementMatching: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        cardAccountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SettlementMatchRunResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getSettlementSource: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        cardAccountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SettlementSourceResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  setSettlementSource: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        cardAccountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SetSettlementSourceRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SettlementSourceResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getCurrentCardStatement: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        cardAccountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CardStatementResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getCardStatementConfig: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        cardAccountId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['StatementConfigResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  setCardStatementConfig: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        cardAccountId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SetStatementConfigRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['StatementConfigResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getFxImportSettings: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['FxImportSettingsResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  updateFxImportInterval: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['UpdateFxImportIntervalRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['FxImportSettingsResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getReferenceData: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ReferenceDataResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createUser: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreateUserRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['UserSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getUser: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['UserSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  updateUser: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['EditUserRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['UserSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  disableUser: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['UserSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  reactivateUser: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['UserSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listAdminWorkspaces: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseAdminWorkspaceSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `FORBIDDEN`: Signed in, but not allowed to do this (e.g. an administration endpoint).
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  login: {
    parameters: {
      query?: never;
      header?: {
        'User-Agent'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['LoginRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoginResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `LOCKED`: The user account is temporarily locked after failed sign-ins.
       */
      423: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `RATE_LIMITED`: Too many requests; honour Retry-After.
       */
      429: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  verifyMfa: {
    parameters: {
      query?: never;
      header?: {
        'User-Agent'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['MfaVerifyRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AuthTokensResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `LOCKED`: The user account is temporarily locked after failed sign-ins.
       */
      423: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `RATE_LIMITED`: Too many requests; honour Retry-After.
       */
      429: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  refreshToken: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['RefreshTokenRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AuthTokensResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `RATE_LIMITED`: Too many requests; honour Retry-After.
       */
      429: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getCashFlow: {
    parameters: {
      query: {
        month: string;
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CashFlowResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listCategories: {
    parameters: {
      query?: {
        includeInactive?: boolean;
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseCategoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createCategory: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreateCategoryRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CategoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `RETRY`: A concurrent request won a race for the same key; the retry answers with the winner.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getCategory: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CategoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  updateCategory: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['UpdateCategoryRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CategoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `RETRY`: A concurrent request won a race for the same key; the retry answers with the winner.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  deleteCategory: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description No Content */
      204: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content?: never;
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  activateCategory: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CategoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  deactivateCategory: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CategoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listCategorizationRules: {
    parameters: {
      query?: {
        includeInactive?: boolean;
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseCategorizationRuleResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createCategorizationRule: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreateCategorizationRuleRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CategorizationRuleResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  deactivateCategorizationRule: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CategorizationRuleResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getDataChecks: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['DataChecksResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listImportTemplates: {
    parameters: {
      query?: {
        institutionCatalogueId?: string;
        includeInactive?: boolean;
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseImportTemplateResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createImportTemplate: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ImportTemplateRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          Location: components['headers']['Location'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportTemplateResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  detectImportTemplate: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: {
      content: {
        'multipart/form-data': {
          /** Format: binary */
          file: string;
          pageable?: components['schemas']['Pageable'];
        };
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseImportTemplateCandidateResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_FILE_TOO_LARGE`: The uploaded file exceeds the 5 MB import limit.
       */
      413: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_SPREADSHEET_LIMIT_EXCEEDED`: A spreadsheet holds more sheets, rows, cells or text than one import may; exporting less helps.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_SPREADSHEET_BUSY`: The server is reading as many spreadsheets as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  testUnsavedImportTemplate: {
    parameters: {
      query?: {
        accountId?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: {
      content: {
        'multipart/form-data': {
          /** Format: binary */
          file: string;
          template: components['schemas']['ImportTemplateRequest'];
        };
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportTemplateTestResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_FILE_TOO_LARGE`: The uploaded file exceeds the 5 MB import limit.
       */
      413: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_NO_DATA_ROWS`: The file has a header but no data row.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getImportTemplate: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportTemplateResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  updateImportTemplate: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ImportTemplateRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportTemplateResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_READ_ONLY`: A shipped import template is shared by every workspace and never edited by one.
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  deleteImportTemplate: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description No Content */
      204: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content?: never;
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_READ_ONLY`: A shipped import template is shared by every workspace and never edited by one.
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_IN_USE`: An import batch used a version of this template, so it cannot be deleted; deactivate it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  activateImportTemplate: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportTemplateResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_READ_ONLY`: A shipped import template is shared by every workspace and never edited by one.
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  deactivateImportTemplate: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportTemplateResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_READ_ONLY`: A shipped import template is shared by every workspace and never edited by one.
       */
      403: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  testImportTemplate: {
    parameters: {
      query?: {
        accountId?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: {
      content: {
        'multipart/form-data': {
          /** Format: binary */
          file: string;
        };
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportTemplateTestResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_FILE_TOO_LARGE`: The uploaded file exceeds the 5 MB import limit.
       */
      413: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_NO_DATA_ROWS`: The file has a header but no data row.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  proposeAccountFromFile: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        templateId: string;
      };
      cookie?: never;
    };
    requestBody?: {
      content: {
        'multipart/form-data': {
          /** Format: binary */
          file: string;
        };
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportAccountProposalResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_FILE_TOO_LARGE`: The uploaded file exceeds the 5 MB import limit.
       */
      413: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_NO_DATA_ROWS`: The file has a header but no data row.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createImport: {
    parameters: {
      query?: {
        templateId?: string;
      };
      header?: {
        /** @description A fresh UUID for each upload, the same UUID on every retry of it (ADR 0006). A retry within 24 hours of an upload that created a batch answers that 201 again and creates no second batch. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: {
      content: {
        'multipart/form-data': {
          /** Format: binary */
          file: string;
        };
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportRoutingResponse'];
        };
      };
      /** @description Created */
      201: {
        headers: {
          Location: components['headers']['Location'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ImportRoutingResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       *     - `ACCOUNT_ARCHIVED`: The account is archived; restore it first.
       *     - `IMPORT_TOO_MANY_OPEN_BATCHES`: The account holds as many open import batches as it may (maxOpenBatches); commit or discard one first.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_FILE_TOO_LARGE`: The uploaded file exceeds the 5 MB import limit.
       */
      413: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       *     - `IMPORT_TEMPLATE_INVALID`: The import template breaks a rule; field names the template field, detail the rule.
       *     - `IMPORT_TEMPLATE_UNSUPPORTED`: A valid template this release cannot import yet.
       *     - `IMPORT_TEMPLATE_MISMATCH`: The file's header lacks columns the template maps (missingColumns); no row is parsed.
       *     - `IMPORT_ENCODING_SUSPECT`: The header holds characters the template's encoding cannot decode; the file is probably in another encoding.
       *     - `IMPORT_FILE_EMPTY`: The file is empty, or holds nothing after the skipped preamble.
       *     - `IMPORT_FILE_NO_DATA_ROWS`: The file has a header but no data row.
       *     - `IMPORT_FILE_MALFORMED`: The file is not valid CSV for the template's delimiter, or not a readable PDF, XML or spreadsheet (damaged, encrypted).
       *     - `IMPORT_FILE_TOO_MANY_ROWS`: The file has more data rows than one import may hold (maxRows).
       *     - `IMPORT_CAMT_UNSUPPORTED`: An XML file is no supported ISO 20022 message: only camt.053 and camt.052, versions 001.02, 001.04 and 001.08.
       *     - `IMPORT_CAMT_LIMIT_EXCEEDED`: A CAMT file holds more than one import may; exporting a shorter period helps.
       *     - `IMPORT_CAMT_MULTIPLE_ACCOUNTS`: A CAMT file holds statements of more than one account; import each account's file on its own.
       *     - `IMPORT_FILE_TOO_MANY_PAGES`: A PDF has more pages than one import may hold (maxPages).
       *     - `IMPORT_PDF_LIMIT_EXCEEDED`: A PDF holds more than one statement may (text, objects, images); exporting a shorter statement helps.
       *     - `IMPORT_PDF_NO_TEXT`: A scanned PDF without a text layer, but the template reads text; use an OCR template.
       *     - `IMPORT_SPREADSHEET_LIMIT_EXCEEDED`: A spreadsheet holds more sheets, rows, cells or text than one import may; exporting less helps.
       *     - `IMPORT_OCR_FAILED`: Local OCR could not read a scanned page (it failed or produced too much text).
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IMPORT_PDF_BUSY`: The server is reading as many PDF statements as it may at once.
       *     - `IMPORT_SPREADSHEET_BUSY`: The server is reading as many spreadsheets as it may at once.
       *     - `IMPORT_OCR_UNAVAILABLE`: Local OCR is not installed, busy, or did not finish within the time limit.
       *     - `ACCOUNT_IDENTIFICATION_UNAVAILABLE`: Account identification is switched off on this server (no key configured).
       */
      503: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  searchInstitutionCatalogue: {
    parameters: {
      query?: {
        query?: string;
        /** @description US-04-10: ISO 3166-1 alpha-2 country codes, repeated or comma-separated; blank values are ignored. Any other value (such as a three-letter code) is a 400 VALIDATION_FAILED. */
        country?: string[];
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: name,asc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('name' | 'name,asc' | 'name,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseInstitutionCatalogueEntrySummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getNetWorth: {
    parameters: {
      query?: {
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['NetWorthResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getNetWorthHistory: {
    parameters: {
      query?: {
        /** @description The history window: 1W, 1M, YTD, 1Y, 5Y or MAX; any other value is a 400 VALIDATION_FAILED. */
        period?: string;
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ValueHistoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getNetWorthSectionHistory: {
    parameters: {
      query?: {
        /** @description The history window: 1W, 1M, YTD, 1Y, 5Y or MAX; any other value is a 400 VALIDATION_FAILED. */
        period?: string;
        /** @description Display currency. Defaults to the workspace currency. */
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        section:
          | 'CASH_AND_SAVINGS'
          | 'PILLAR_3A'
          | 'PENSION'
          | 'DEPOT'
          | 'CRYPTO'
          | 'CARDS'
          | 'PROPERTY_AND_MORTGAGE'
          | 'OTHER';
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ValueHistoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listPortfolios: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponsePortfolioListItemResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  createPortfolio: {
    parameters: {
      query?: never;
      header?: {
        /** @description A fresh UUID for each create, the same UUID on every retry of it (ADR 0006). A retry of the same request within 24 hours answers the first request's 201 again and creates nothing. */
        'Idempotency-Key'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreatePortfolioRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PortfolioResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       *     - `IDEMPOTENCY_KEY_IN_USE`: A request with this Idempotency-Key is still running; retry it with the same key to get its result.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `IDEMPOTENCY_KEY_MISMATCH`: This Idempotency-Key was already used for a different request; a new request needs a new key.
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getPortfolio: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        portfolioId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PortfolioResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  updatePortfolio: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        portfolioId: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['UpdatePortfolioRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PortfolioResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getPortfolioHistory: {
    parameters: {
      query?: {
        /** @description The history window: 1W, 1M, YTD, 1Y, 5Y or MAX; any other value is a 400 VALIDATION_FAILED. */
        period?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        portfolioId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ValueHistoryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getPortfolioSummary: {
    parameters: {
      query?: {
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        portfolioId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PortfolioSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getPortfolioView: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        portfolioId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PortfolioViewResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getSecurityPositions: {
    parameters: {
      query?: {
        /** @description Only this account's positions. Defaults to every active account that holds positions, pension accounts included. */
        accountId?: string;
        /** @description Display currency. Defaults to the workspace currency. */
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SecurityPositionsResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `POSITIONS_NOT_APPLICABLE`: This account does not hold securities positions.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getPositionAllocation: {
    parameters: {
      query?: {
        /** @description Only this account's positions. Defaults to every active account that holds positions, pension accounts included. */
        accountId?: string;
        /** @description Display currency. Defaults to the workspace currency. */
        currency?: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AllocationResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `POSITIONS_NOT_APPLICABLE`: This account does not hold securities positions.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  findSecurity: {
    parameters: {
      query: {
        isin: string;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SecurityResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `RATE_LIMITED`: Too many requests; honour Retry-After.
       */
      429: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  findOrCreateSecurity: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['CreateSecurityRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SecurityResponse'];
        };
      };
      /** @description Created */
      201: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SecurityResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNPROCESSABLE`: Well-formed, but breaks a business rule; detail names the rule.
       */
      422: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `RATE_LIMITED`: Too many requests; honour Retry-After.
       */
      429: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getSecurity: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SecurityResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listSessions: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseSessionSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  revokeSession: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SessionSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `RATE_LIMITED`: Too many requests; honour Retry-After.
       */
      429: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listSettlementMatches: {
    parameters: {
      query?: {
        /** @description The status to list. */
        status?: 'PROPOSED' | 'CONFIRMED' | 'REJECTED';
        /** @description Lists one kind of match only; both kinds when absent. */
        kind?: 'CARD_SETTLEMENT' | 'TRANSFER';
        /** @description Only matches belonging to this card or credited account. */
        cardAccountId?: string;
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: createdAt,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: ('createdAt' | 'createdAt,asc' | 'createdAt,desc')[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseSettlementMatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  confirmSettlementMatch: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        matchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SettlementMatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  rejectSettlementMatch: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        matchId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SettlementMatchResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  setupAdministrator: {
    parameters: {
      query?: never;
      header?: {
        'User-Agent'?: string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SetupAdministratorRequest'];
      };
    };
    responses: {
      /** @description Created */
      201: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AuthTokensResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `RATE_LIMITED`: Too many requests; honour Retry-After.
       */
      429: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listWorkspaceTransactions: {
    parameters: {
      query?: {
        accountId?: string[];
        portfolioId?: string[];
        categoryId?: string[];
        /** @description Only transactions of the active accounts in this section of the net worth. An archived account's transactions are not included. A blank or unknown section is a 400 VALIDATION_FAILED. */
        section?:
          | 'CASH_AND_SAVINGS'
          | 'PILLAR_3A'
          | 'PENSION'
          | 'DEPOT'
          | 'CRYPTO'
          | 'CARDS'
          | 'PROPERTY_AND_MORTGAGE'
          | 'OTHER';
        /** @description Only transactions of these types, as transactionType names them in the response. A blank or unknown type is a 400 VALIDATION_FAILED. */
        transactionType?: string[];
        /** @description Only transactions booked on this security, in every account. */
        securityId?: string;
        bookingDateFrom?: string;
        bookingDateTo?: string;
        uncategorized?: boolean;
        q?: string;
        amountMin?: DecimalString;
        amountMax?: DecimalString;
        currency?: string;
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
        /** @description Repeatable <field>[,asc|desc]; any other field is a 400 INVALID_SORT. Default: bookingDate,desc. The order always ends with a unique tie-breaker, so pages never overlap. */
        sort?: (
          | 'bookingDate'
          | 'bookingDate,asc'
          | 'bookingDate,desc'
          | 'amount'
          | 'amount,asc'
          | 'amount,desc'
        )[];
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseTransactionResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getCurrentUser: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['CurrentUserResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  confirmMfa: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['MfaConfirmRequest'];
      };
    };
    responses: {
      /** @description No Content */
      204: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content?: never;
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `LOCKED`: The user account is temporarily locked after failed sign-ins.
       */
      423: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `RATE_LIMITED`: Too many requests; honour Retry-After.
       */
      429: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  disableMfa: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['MfaDisableRequest'];
      };
    };
    responses: {
      /** @description No Content */
      204: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content?: never;
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `LOCKED`: The user account is temporarily locked after failed sign-ins.
       */
      423: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  enrollMfa: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['MfaEnrollmentRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['MfaEnrollmentResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `LOCKED`: The user account is temporarily locked after failed sign-ins.
       */
      423: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          /** @description Seconds to wait before retrying, when the server can tell. */
          'Retry-After'?: number;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getWorkspace: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WorkspaceResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  listWorkspaceMembers: {
    parameters: {
      query?: {
        /** @description Zero-based page number. */
        page?: number;
        /** @description Items per page; a larger value is capped to 200, and page.size in the response says the size applied. */
        size?: number;
      };
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PageResponseWorkspaceMemberListItemResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       *     - `INVALID_SORT`: A paged list was asked to sort by a field it does not offer, or in a malformed way; detail names the field and the fields the list sorts by.
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  getWorkspaceMember: {
    parameters: {
      query?: never;
      header?: {
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        memberId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WorkspaceMemberSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  deactivateWorkspaceMember: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path: {
        memberId: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WorkspaceMemberSummaryResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `CONFLICT`: The request conflicts with the current state; detail says how.
       */
      409: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  updateWorkspaceCurrency: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['UpdateWorkspaceCurrencyRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WorkspaceResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
  updateWorkspaceName: {
    parameters: {
      query?: never;
      header: {
        /** @description Strong ETag of the resource version last read, for example "7". Missing values return 428 VERSION_REQUIRED; stale values return 412 VERSION_CONFLICT. */
        'If-Match': string;
        /** @description Optional caller correlation id. Must match [A-Za-z0-9._-]{8,64}; otherwise the server generates a UUID. */
        'X-Correlation-Id'?: string;
        /** @description W3C trace context. Invalid or absent values start a trace. */
        traceparent?: components['parameters']['Traceparent'];
        /** @description The app's version, MAJOR.MINOR.PATCH (#576). An app sends it on every request; other callers leave it out and are always served. Older than the server's configured minimum app version: 426 APP_UPDATE_REQUIRED. Not MAJOR.MINOR.PATCH: 400 VALIDATION_FAILED. */
        'X-App-Version'?: components['parameters']['AppVersion'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['UpdateWorkspaceNameRequest'];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          ETag: components['headers']['ETag'];
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WorkspaceResponse'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VALIDATION_FAILED`: The request body or parameters are malformed or fail validation; errors lists each rejected field. Also any other 4xx without a code of its own (e.g. 405, 415).
       */
      400: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `UNAUTHENTICATED`: No valid access token, or a sign-in was refused.
       */
      401: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `NOT_FOUND`: Not found, or not visible to the caller; the two are never told apart.
       */
      404: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_CONFLICT`: The record changed since it was read: 412 with If-Match, 409 for a lost race without it.
       */
      412: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `APP_UPDATE_REQUIRED`: The X-App-Version sent is older than the oldest app version this server serves (#576).
       */
      426: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `VERSION_REQUIRED`: A state-changing request omitted the If-Match version it must protect.
       */
      428: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      /**
       * @description Problem codes:
       *     - `INTERNAL`: Unexpected; quote the correlationId when reporting it. Also any other 5xx without a code of its own.
       */
      500: {
        headers: {
          /** @description Correlation id assigned to this request. */
          'X-Correlation-Id'?: string;
          traceparent: components['headers']['Traceparent'];
          [name: string]: unknown;
        };
        content: {
          'application/problem+json': components['schemas']['ApiProblem'];
        };
      };
      default: components['responses']['ApiProblemResponse'];
    };
  };
}
