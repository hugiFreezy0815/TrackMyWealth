package com.trackmywealth.backend.service;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/**
 * #717: a broker's timestamp as a trade's execution instant ({@code transaction.executed_at}), only
 * where it can be resolved reliably. The source text itself always stays in the row's raw cells.
 *
 * <p><b>PostFinance E-Trading transactions (PF-3)</b>: {@code Datum} is {@code dd-MM-yyyy
 * HH:mm:ss}, to the second, with no offset. Checked against the product owner's export (2026-12-02,
 * counts only): every row carries a time, cash movements and dividends too, so it is the time the
 * broker recorded the row - for a {@code Kauf} or {@code Verkauf}, the execution. Trade times fall
 * within the exchanges' trading hours in Swiss local time (US trades in the afternoon and evening),
 * never in UTC's, so the zone is {@code Europe/Zurich}. Trades that share a second are partial
 * fills of one order. The trade confirmation PDF prints no time.
 *
 * <p>A local time that the zone skips (the spring change) or passes twice (the autumn change) has
 * no reliable instant and resolves to none, as does a missing or date-only timestamp: the row stays
 * importable, without an execution time. Only a trade ({@code Kauf}, {@code Verkauf}) gets one.
 *
 * <p>Not called yet: no import sets {@code executed_at} today. PF-3 becomes importable with the
 * securities import (#274), which is to map {@code Datum} through this class. Stateless: its
 * helpers are static, as in {@link ImportLedgerRowService}; the {@code @Service} annotation only
 * meets the service package's naming rule ({@code ArchitectureTest}).
 */
@Service
public class ExecutionTimestampService {

  /** PF-3's {@code Datum} column. */
  public static final DateTimeFormatter POSTFINANCE_E_TRADING_FORMAT =
      DateTimeFormatter.ofPattern("dd-MM-uuuu HH:mm:ss").withResolverStyle(ResolverStyle.STRICT);

  /** The zone PF-3's {@code Datum} is written in. */
  public static final ZoneId POSTFINANCE_E_TRADING_ZONE = ZoneId.of("Europe/Zurich");

  /** PF-3's transaction types that are trades: a buy and a sale. */
  public static final Set<String> POSTFINANCE_E_TRADING_TRADES = Set.of("Kauf", "Verkauf");

  /**
   * PF-3's {@code Datum} as an execution instant for a row of {@code transactionType}; empty for
   * any row that is not a trade (a dividend or a deposit carries a time too, but no execution: the
   * ledger accepts one only on a buy or sale), and when it cannot be resolved reliably.
   */
  public static Optional<OffsetDateTime> postFinanceETrading(
      @Nullable String transactionType, @Nullable String datum) {
    if (transactionType == null
        || !POSTFINANCE_E_TRADING_TRADES.contains(transactionType.strip())) {
      return Optional.empty();
    }
    return parse(datum, POSTFINANCE_E_TRADING_FORMAT)
        .flatMap(local -> resolve(local, POSTFINANCE_E_TRADING_ZONE));
  }

  /**
   * {@code text} as a local date and time of day in {@code format}; empty when it is missing or
   * does not match (a date without a time, say).
   */
  public static Optional<LocalDateTime> parse(@Nullable String text, DateTimeFormatter format) {
    if (text == null || text.isBlank()) {
      return Optional.empty();
    }
    try {
      return Optional.of(LocalDateTime.parse(text.strip(), format));
    } catch (DateTimeParseException e) {
      return Optional.empty();
    }
  }

  /**
   * {@code local} in {@code zone}, when it names exactly one instant there; empty in a gap or an
   * overlap of the zone's clock changes.
   */
  public static Optional<OffsetDateTime> resolve(LocalDateTime local, ZoneId zone) {
    List<ZoneOffset> offsets = zone.getRules().getValidOffsets(local);
    // None in a gap, two in an overlap: only a single offset names one instant.
    return offsets.size() == 1
        ? Optional.of(OffsetDateTime.of(local, offsets.get(0)))
        : Optional.empty();
  }
}
