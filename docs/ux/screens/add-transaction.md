# S16 Add a transaction by hand

**Figma:**

| Frame | EN | DE |
|---|---|---|
| M18 Expense and income, phone | 91:2516 | 94:2930 |
| M18b Buy and sell, phone | 276:6879 | 276:7118 |
| M18c Dividend, phone | 276:6966 | 276:7205 |
| M18d Transfer, phone | 276:7045 | 276:7284 |
| M18e Choose a security, phone | 279:7223 | 279:7504 |
| M18f New security, phone | 279:7316 | 279:7593 |
| W21 Expense and income, web | 276:13847 | 276:14118 |
| W21b Buy and sell, web | 276:13985 | 276:14252 |
| W21c Choose a security, web | 279:7371 | 279:7648 |
| W21d New security, web | 279:7447 | 279:7724 |

On the web, dividend and transfer use the dialog of W21 with the fields of M18c and M18d.

**Story:** #769. **Requirements:** US-07-01 (record a transaction), FR-API-010 (no figure computed
in the app).
**Rules for every screen:** see [README](README.md#rules-for-every-screen).

## Purpose

Record one transaction without importing a file.

## Entry points

| From | Phone | Web | Filled in |
|---|---|---|---|
| Account (S3) | "+" in the header (M25, M27b, M06) | "Add transaction" (W03), "Add" (W06) | Account |
| Position (S12) | "+" in the header (M29, M37) | "Add transaction" (W19, W20) | Security; the depot too if only one holds it |

The "+" is labelled "Add transaction" for screen readers.

There's no button on:

- loans and mortgages: a payment is recorded with its interest split (`POST …/repayments`)
- pension accounts that hold no positions
- accounts without transactions, for example a property
- archived accounts

## Layout

- **Phone:** a pushed screen. **Web:** a dialog, 560 px wide, that scrolls as a whole.
- Type chips at the top, then the fields, then **Save transaction**.
- Field pairs stack at 320 px and at large text sizes.

## Types

Only the types the account accepts are offered. Changing the account updates the chips.

| Account | Chips | `transactionType` |
|---|---|---|
| Current or savings account | Expense, Income, Transfer | `EXPENSE`, `INCOME`, `TRANSFER` |
| Depot, or a pension that holds positions | Buy, Sell, Dividend, Transfer | `BUY`, `SELL`, `DIVIDEND`, `TRANSFER` |
| Credit card | Purchase, Refund (fields as for an expense) | `CREDIT_CARD_PURCHASE`, `REFUND` |

## Fields

| Type | Field | Sent as |
|---|---|---|
| All | Account | path `{accountId}` |
| All | Amount, Total or Received | `amount`, `currency` |
| Expense, Income, Purchase, Refund | Date | `bookingDate` |
| | Description | `merchantDescription` |
| | Category (optional) | see "Save" |
| Buy, Sell | Security | `securityId` |
| | Trade date | `tradeDate` |
| | Settlement date | `settlementDate` and `bookingDate` |
| | Units | `quantity` |
| | Price per unit | `unitPrice` |
| | Fee (optional) | `feeAmount` |
| Dividend | Security | `securityId` |
| | Date | `bookingDate` |
| | Before tax, tax withheld | `grossAmount`, `taxWithheldAmount` (both or neither) |
| Transfer | To account | `counterpartyAccountId` |
| | Date | `bookingDate` |
| | Amount received, only if the accounts have different currencies | `counterpartyAmount` |
| | Note (optional) | `notes` |

- **The member enters every amount as on the statement.** The app doesn't calculate the total. The
  server checks it against units, price and fee.
- **Currency** is the account's and can be changed, except for a transfer. The app sends no rate: the
  server converts at its daily rate and marks the result as estimated (decided 2027-01-02).
- The settlement date starts empty, because it is usually later than the trade date.
- The member types amounts and units without a sign. The app adds the minus the API expects:
  `amount` for an expense, purchase, buy or transfer, and `quantity` for a sale.
- "To account" lists accounts that can receive a transfer. Credit cards, loans and pensions are
  left out, because their payments have types of their own.

## Choose a security

The Security field opens M18e or W21c.

- The list shows the securities the member holds: for a buy in all accounts, for a sale or dividend
  in the chosen account (`GET /api/v1/positions`). Typing filters it by name.
- **Buy:** a complete ISIN also searches all known securities (`GET /api/v1/securities?isin=`). If
  there's no match, **Add a new security** opens M18f or W21d with the ISIN filled in (PO 2026-12-04).
- **Sell and Dividend:** only securities the member holds; "Add a new security" is hidden.

A new security is saved with `POST /api/v1/securities`, and the form returns with it selected:

| Field | Sent as |
|---|---|
| ISIN (optional) | `isin` |
| Name | `displayName` |
| Type | `instrumentType` |
| Asset class | `assetClass` |
| Currency | `denominationCurrency` |

- Without an ISIN, the app sends an `idempotencyKey` in the body, so a retry doesn't create a second
  security.
- If the ISIN exists already, the server returns the existing security unchanged. The form shows that
  name.

## Save

1. `POST /api/v1/accounts/{accountId}/transactions` with an `Idempotency-Key`. A retry uses the
   same key, so the transaction is recorded once.
2. If the member picked a category: `PUT …/transactions/{transactionId}/category` with `If-Match`.
   Without a choice, the server's automatic category stays.
3. The form closes, and the account, its balance and the position reload.

| Case | What the member sees |
|---|---|
| A required field is empty | A message at the field; nothing is sent |
| 422 `UNPROCESSABLE` | The message from the error catalogue above the button; the entries stay |
| No connection | "Try again"; the entries stay |
| Saved, but the category failed | The transaction is kept. The message says that the category was not saved |
| Closing with unsaved entries | A question before the entries are discarded |

## Differences from Figma

The frames could not be opened while #769 was built (Figma call limit), so the layout follows this
spec and the existing add forms. The comparison with the frames is still open.

| Figma | App | Why |
|---|---|---|
| Not compared | A Currency field on every type except a transfer | A foreign trade is entered as on the statement (decided 2027-01-02) |

## Open points

| Point | Until decided |
|---|---|
| `UNPROCESSABLE` has no separate code for a total that doesn't match | The general message is shown |
| Corrections (Edit on S4) | Separate story |

## Acceptance checks for the UI story

- Given a current account, when an expense of 84.35 is saved, then `amount` is `-84.35` and the list
  shows it.
- Given a buy of 12.5 units at 97.10 with a fee of 9.00, when the total 1'222.75 is saved, then the
  server accepts it.
- Given a loan, then there's no button.
- Given a lost connection after sending, when the member tries again, then one transaction exists.
- Given a security the member doesn't hold yet, when they add it and save a buy, then the depot shows
  the new position.
