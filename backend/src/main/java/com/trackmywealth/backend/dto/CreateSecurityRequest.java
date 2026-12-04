package com.trackmywealth.backend.dto;

import com.trackmywealth.backend.validation.ValidCurrencyCode;
import com.trackmywealth.backend.validation.ValidIsin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Locale;

/**
 * Request body for {@code POST /api/v1/securities} (US-12-01): the minimal, hand-entered master
 * record that works with no external data provider (NFR-LIC-004/008).
 *
 * <p>{@code isin} is optional; without one the server generates a synthetic key (V7's {@code CHECK
 * (isin IS NOT NULL OR synthetic_key IS NOT NULL)}). If given it is upper-cased and must carry a
 * correct ISO 6166 check digit. {@code assetClass} is not a column of {@code security}: it is
 * stored as a single 100% {@code security_asset_class_weight} row flagged estimated.
 *
 * <p>{@code legalName} is optional and defaults to {@code displayName}, recorded with a {@code
 * DERIVED} provenance confidence so a defaulted name is never mistaken for an authoritative one.
 * {@code idempotencyKey} makes a request <em>without</em> an ISIN safe to retry: a repeat with the
 * same key (from the same workspace) returns the record it created instead of adding a second one.
 * It is stored only as a one-way hash inside the synthetic key, so it can never be read back and
 * never collides across workspaces. It is rejected together with an ISIN, which already is the
 * identity.
 *
 * <p>If the ISIN already exists, the existing record is returned unchanged and every other field
 * here is ignored - shared reference data is never edited by a later caller (NFR-LIC-007). Only the
 * values an import left open on a record it added are filled in, once (#779).
 *
 * <p>{@code ticker} (#273) is not part of the shared record: it maps the ticker, upper-cased, to
 * the returned security for the caller's workspace only, new or existing alike, so a holdings
 * statement that lists the position by ticker resolves to it. A later mapping of the same ticker
 * replaces it.
 */
public record CreateSecurityRequest(
    @ValidIsin String isin,
    @NotBlank @Size(max = 255) String displayName,
    @NotBlank @ValidCurrencyCode String denominationCurrency,
    @NotBlank @Pattern(regexp = "EQUITY|ETF|FUND|BOND|CRYPTO|DERIVATIVE|OTHER")
        String instrumentType,
    @NotBlank
        @Pattern(
            regexp =
                "EQUITY|FIXED_INCOME|CASH_EQUIVALENT|REAL_ESTATE|COMMODITY|PRECIOUS_METAL"
                    + "|CRYPTOCURRENCY|ALTERNATIVES|MULTI_ASSET|DERIVATIVES|OTHER")
        String assetClass,
    @Pattern(regexp = "[A-Z]{2}") String securityCountry,
    @Pattern(regexp = "[A-Z]{2}") String issuerCountry,
    @Size(max = 255) String legalName,
    @Size(max = 128) String idempotencyKey,
    @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9.:-]{0,19}") String ticker) {

  /** A security without a ticker for the caller's statements. */
  public CreateSecurityRequest(
      String isin,
      String displayName,
      String denominationCurrency,
      String instrumentType,
      String assetClass,
      String securityCountry,
      String issuerCountry,
      String legalName,
      String idempotencyKey) {
    this(
        isin,
        displayName,
        denominationCurrency,
        instrumentType,
        assetClass,
        securityCountry,
        issuerCountry,
        legalName,
        idempotencyKey,
        null);
  }

  public CreateSecurityRequest {
    isin = RequestStrings.blankToNull(isin);
    if (isin != null) {
      isin = isin.trim().toUpperCase(Locale.ROOT);
    }
    displayName = RequestStrings.blankToNull(displayName);
    denominationCurrency = RequestStrings.blankToNull(denominationCurrency);
    instrumentType = RequestStrings.blankToNull(instrumentType);
    assetClass = RequestStrings.blankToNull(assetClass);
    securityCountry = RequestStrings.blankToNull(securityCountry);
    issuerCountry = RequestStrings.blankToNull(issuerCountry);
    legalName = RequestStrings.blankToNull(legalName);
    idempotencyKey = RequestStrings.blankToNull(idempotencyKey);
    ticker = RequestStrings.blankToNull(ticker);
    if (ticker != null) {
      ticker = ticker.trim().toUpperCase(Locale.ROOT);
    }
  }
}
