package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * US-11-06: server-calculated history for net worth or one portfolio, never client-derived. {@code
 * warnings} are account-specific sentences for support; {@code warningCodes} are their stable,
 * de-duplicated codes ({@link ValueHistoryWarningValues}, {@link DataQualityWarningValues}) that a
 * client localises.
 */
public record ValueHistoryResponse(
    String currency,
    @Schema(allowableValues = {"1W", "1M", "YTD", "1Y", "5Y", "MAX"}) String period,
    @Schema(
            description =
                "The start of the requested period; change covers from to to. For 5Y the first"
                    + " point is later when tracking began inside the period (#746).")
        LocalDate from,
    LocalDate to,
    @Schema(
            description =
                "Sampled values from the first chart date to to. The first chart date is from,"
                    + " except for 5Y: there it is the first tracked day when that is later.")
        List<Point> points,
    Change change,
    List<SectionChange> sections,
    boolean complete,
    List<String> warnings,
    @ArraySchema(
            schema =
                @Schema(
                    allowableValues = {
                      ValueHistoryWarningValues.VALUE_UNKNOWN,
                      ValueHistoryWarningValues.INCEPTION_UNCERTAIN,
                      ValueHistoryWarningValues.LIFECYCLE_UNVERIFIED,
                      ValueHistoryWarningValues.ATTRIBUTION_PENDING_REVIEW,
                      ValueHistoryWarningValues.ATTRIBUTION_FX_UNAVAILABLE,
                      ValueHistoryWarningValues.CAPITAL_MOVEMENTS_UNAVAILABLE,
                      DataQualityWarningValues.TRANSACTIONS_BEFORE_OPENING_BALANCE,
                      DataQualityWarningValues.BOOKED_BEFORE_OPENING_BALANCE,
                      DataQualityWarningValues.OPEN_RECONCILIATION_DIFFERENCE
                    }))
        List<String> warningCodes) {

  public ValueHistoryResponse {
    points = List.copyOf(points);
    sections = List.copyOf(sections);
    warnings = List.copyOf(warnings);
    warningCodes = List.copyOf(warningCodes);
  }

  /** A bounded sampled value. Unknown accounts are omitted from the sum, not treated as zero. */
  public record Point(LocalDate date, BigDecimal value, boolean estimated) {}

  /**
   * {@code percent} is the wealth change ({@code amount / |value at from|}, #477), unavailable for
   * a zero starting value; flows are in the response currency. {@code returnPercent} (#607) is the
   * period return - Modified Dietz over each account's tracked history, so net saving and accounts
   * entering tracking are flows, never gain - measured from {@code returnFrom}: the period start,
   * or the scope's earliest tracking start when that is later. It is null when a tracked value or
   * flow is unknown or the denominator is 0 or less; {@code returnFrom} is null when nothing in the
   * scope is tracked during the period.
   */
  public record Change(
      BigDecimal amount,
      @Nullable BigDecimal percent,
      @Nullable BigDecimal contributions,
      @Nullable BigDecimal marketAndFx,
      @Nullable BigDecimal capitalMovements,
      @Nullable BigDecimal returnPercent,
      @Nullable LocalDate returnFrom) {

    public Change(
        BigDecimal amount,
        @Nullable BigDecimal percent,
        @Nullable BigDecimal contributions,
        @Nullable BigDecimal marketAndFx,
        @Nullable BigDecimal capitalMovements) {
      this(amount, percent, contributions, marketAndFx, capitalMovements, null, null);
    }

    public Change(
        BigDecimal amount,
        @Nullable BigDecimal percent,
        @Nullable BigDecimal contributions,
        @Nullable BigDecimal marketAndFx) {
      this(amount, percent, contributions, marketAndFx, null);
    }

    /** This change with the period return of the same scope. */
    public Change withReturn(PeriodReturn periodReturn) {
      return new Change(
          amount,
          percent,
          contributions,
          marketAndFx,
          capitalMovements,
          periodReturn.percent(),
          periodReturn.from());
    }
  }

  /** Only workspace-wide history includes a per-section period change. */
  public record SectionChange(PortfolioSection section, Change change) {}
}
