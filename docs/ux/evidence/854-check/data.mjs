// #854: a synthetic import batch with a new, a duplicate, an edited, a skipped and two error rows,
// and the correction endpoints with the server's rules (the duplicate check, 412, 422).
export const BATCH = "00000000-0000-4000-8000-000000000854";
const BASE = `/accounts/a1/imports`;
const canonical = (bookingDate, amount, description, transactionType) => ({
  bookingDate,
  valueDate: null,
  amount,
  currency: "CHF",
  transactionType:
    transactionType ?? (amount.startsWith("-") ? "EXPENSE" : "INCOME"),
  description,
  counterpartyName: null,
  externalId: null,
  mcc: null,
  iso20022BankTransactionCode: null,
  notes: null,
  originalAmount: null,
  originalCurrency: null,
  bankExchangeRate: null,
  valueDateAdjusted: false,
  groupReference: null,
  savingsPocket: false,
  savingsPocketOtherCurrency: false,
});
const row = (rowNumber, status, values, extra = {}) => ({
  rowNumber,
  status,
  included: status === "PARSED",
  rawData: {},
  canonical: values,
  duplicateOfTransactionId: null,
  duplicateOf: null,
  error: null,
  warnings: [],
  resultingTransactionId: null,
  recheck: null,
  correction: null,
  ...extra,
});
const booked = {
  bookingDate: "2026-09-30",
  amount: "-24.00",
  currency: "CHF",
  merchantDescription: "Custody fee Q3",
};

export function importApi(de) {
  const error = (code, en, german) => ({
    code,
    args: {},
    message: de ? german : en,
  });
  let version = 4;
  let status = "PARSED";
  let rows = [
    row(1, "PARSED", canonical("2026-10-01", "2000.00", "Deposit", "DEPOSIT")),
    row(2, "PARSED", canonical("2026-10-03", "-10.35", "Synthetic grocery")),
    row(3, "PARSED", canonical("2026-10-06", "-13.70", "Synthetic railway"), {
      rawData: {
        Datum: "06.10.2026",
        Text: "Synthetic railway",
        Betrag: "-31.70",
      },
      correction: {
        correctedAt: "2026-12-29T10:00:00Z",
        fileValues: canonical("2026-10-06", "-31.70", "Synthetic railway"),
        fileError: null,
      },
    }),
    row(
      4,
      "DUPLICATE",
      canonical("2026-09-30", "-24.00", "Custody fee Q3", "FEE"),
      { duplicateOf: booked },
    ),
    row(5, "SKIPPED", canonical("2026-10-07", "0.00", "Zero booking")),
    row(14, "ERROR", null, {
      rawData: {
        Datum: "31.09.2026",
        Text: "Synthetic pharmacy",
        Betrag: "-18.20",
      },
      error: error(
        "IMPORT_ROW_DATE_UNPARSEABLE",
        'Column "Datum": "31.09.2026" is not a date in the format dd.MM.yyyy.',
        "Spalte „Datum“: „31.09.2026“ ist kein Datum im Format dd.MM.yyyy.",
      ),
    }),
    row(21, "ERROR", null, {
      rawData: {
        Datum: "12.10.2026",
        Text: "Synthetic bakery",
        Betrag: "12,50",
      },
      error: error(
        "IMPORT_ROW_AMOUNT_UNPARSEABLE",
        'Column "Betrag": "12,50" is not an amount with this template’s decimal and thousands separators.',
        "Spalte „Betrag“: „12,50“ ist kein Betrag mit dem Dezimal- und Tausendertrennzeichen dieser Vorlage.",
      ),
    }),
  ];
  const count = (s) => rows.filter((r) => r.status === s).length;
  const batch = () => ({
    id: BATCH,
    accountId: "a1",
    status,
    sourceKind: "CSV",
    sourceFileName: "2026-10_privatkonto.csv",
    templateId: "t-pf",
    templateVersion: "1",
    counts: {
      total: rows.length,
      newRows: count("PARSED"),
      duplicates: count("DUPLICATE"),
      errors: count("ERROR"),
      skipped: count("SKIPPED"),
      warnings: 0,
      included: rows.filter((r) => r.included).length,
      imported: 0,
    },
    sameFileImportedIn: null,
    templateCandidates: [],
    uploadedAt: "2026-12-29T09:00:00Z",
    parsedAt: "2026-12-29T09:01:00Z",
    committedAt: null,
    rolledBackAt: null,
    rollbackReason: null,
    accountIdentification: null,
    statementBalance: null,
    holdings: null,
    version,
  });
  const page = (content) => ({
    content,
    page: { number: 0, size: 50, totalElements: content.length, totalPages: 1 },
  });
  const problem = (code, http, detail) => ({
    status: http,
    body: { type: "about:blank", title: code, status: http, code, detail },
  });
  /** The answer to a request below `/api/v1`, or null when it is not about the import. */
  return (method, path, query, ifMatch, body) => {
    const ok = (value) => ({ status: 200, body: value });
    if (path === "/import-templates/t-pf")
      return ok({ id: "t-pf", name: "PostFinance CSV" });
    if (path === BASE && method === "GET") return ok(page([batch()]));
    if (!path.startsWith(`${BASE}/${BATCH}`)) return null;
    const rest = path.slice(`${BASE}/${BATCH}`.length);
    if (rest === "" && method === "GET") return ok(batch());
    if (rest === "/rows" && method === "GET") {
      const wanted = query.get("status");
      return ok(page(rows.filter((r) => !wanted || r.status === wanted)));
    }
    if (ifMatch !== `"${version}"`) return problem("VERSION_CONFLICT", 412);
    if (rest === "/discard") {
      status = "DISCARDED";
      version += 1;
      return ok(batch());
    }
    const [, number, correction] =
      rest.match(/^\/rows\/(\d+)(\/correction)?$/) ?? [];
    const old = rows.find((r) => r.rowNumber === Number(number));
    if (!old) return problem("NOT_FOUND", 404);
    let next;
    if (!correction) next = { ...old, included: body.included };
    else if (method === "DELETE") {
      const { fileValues = null, fileError = null } = old.correction ?? {};
      next = row(old.rowNumber, fileError ? "ERROR" : "PARSED", fileValues, {
        rawData: old.rawData,
        error: fileError,
      });
    } else {
      if (body.transactionType === "INCOME" && body.amount.startsWith("-"))
        return problem(
          "UNPROCESSABLE",
          422,
          "INCOME must have a positive amount.",
        );
      const duplicate =
        body.amount === booked.amount &&
        body.bookingDate === booked.bookingDate;
      next = row(
        old.rowNumber,
        duplicate ? "DUPLICATE" : "PARSED",
        {
          ...canonical(body.bookingDate, body.amount, body.description ?? null),
          transactionType: body.transactionType,
        },
        {
          rawData: old.rawData,
          duplicateOf: duplicate ? booked : null,
          correction: old.correction ?? {
            correctedAt: "2026-12-29T10:00:00Z",
            fileValues: old.canonical,
            fileError: old.error,
          },
        },
      );
    }
    rows = rows.map((r) => (r === old ? next : r));
    version += 1;
    return ok(correction ? { batch: batch(), row: next } : batch());
  };
}
