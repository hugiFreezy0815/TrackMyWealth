# S16 Add a transaction by hand

**Figma:**

| Frame | EN | DE |
|---|---|---|
| M18 Expense and income, phone | 91:2516 | 94:2930 |
| M18b Buy and sell, phone | 276:6879 | 276:7118 |
| M18c Dividend, phone | 276:6966 | 276:7205 |
| M18d Transfer, phone | 276:7045 | 276:7284 |
| W21 Expense and income, web | 276:13847 | 276:14118 |
| W21b Buy and sell, web | 276:13985 | 276:14252 |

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

The "+" is labelled "Add transaction" for screen readers. Until #769 ships, it's hidden.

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
- The member types amounts and units without a sign. The app adds the minus the API expects:
  `amount` for an expense, purchase, buy or transfer, and `quantity` for a sale.
- "To account" lists accounts that can receive a transfer. Credit cards, loans and pensions are
  left out, because their payments have types of their own.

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

## Open points

| Point | Until decided |
|---|---|
| A security the member doesn't hold yet. The API finds one by ISIN and can create one, but needs its name, type, asset class and currency. No frame draws this | Only securities already held can be chosen |
| `UNPROCESSABLE` has no separate code for a total that doesn't match | The general message is shown |
| Corrections (Edit on S4) | Separate story |

## Acceptance checks for the UI story

- Given a current account, when an expense of 84.35 is saved, then `amount` is `-84.35` and the list
  shows it.
- Given a buy of 12.5 units at 97.10 with a fee of 9.00, when the total 1'222.75 is saved, then the
  server accepts it.
- Given a loan, then there's no button.
- Given a lost connection after sending, when the member tries again, then one transaction exists.
