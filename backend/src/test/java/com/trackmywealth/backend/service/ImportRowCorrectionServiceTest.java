package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.CanonicalImportRow;
import com.trackmywealth.backend.dto.ImportRowCorrectionRequest;
import com.trackmywealth.backend.dto.ImportRowErrorValues;
import com.trackmywealth.backend.dto.ImportRowFileValues;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import org.junit.jupiter.api.Test;

/**
 * US-07-43: which of the file's values a corrected row keeps. What the ledger, the duplicate check
 * and the commit make of it is {@code ImportRowCorrectionControllerTest}'s part.
 */
class ImportRowCorrectionServiceTest {

  private static final LocalDate FILE_DAY = LocalDate.of(2026, 3, 2);
  private static final LocalDate DAY = LocalDate.of(2026, 3, 4);

  @Test
  void theMembersFourValuesReplaceTheFilesAndEverythingElseStays() {
    CanonicalImportRow file = fileRow("TRANSFER", true, false);

    CanonicalImportRow corrected = correct(file, null, request("TRANSFER", "Savings"));

    assertThat(corrected)
        .usingRecursiveComparison()
        .ignoringFields("bookingDate", "amount", "description")
        .isEqualTo(file);
    assertThat(corrected.bookingDate()).isEqualTo(DAY);
    assertThat(corrected.amount()).isEqualTo(new BigDecimal("-7.50"));
    assertThat(corrected.description()).isEqualTo("Savings");
  }

  @Test
  void anotherTypeMakesASavingsPocketMoveAnOrdinaryBooking() {
    assertThat(correct(fileRow("TRANSFER", true, false), null, request("EXPENSE", "x")))
        .satisfies(row -> assertThat(row.savingsPocket()).isFalse())
        .satisfies(row -> assertThat(row.transactionType()).isEqualTo("EXPENSE"));
    // The warning says the row was typed by its sign; the member's type answers it.
    assertThat(
            correct(fileRow("EXPENSE", false, true), null, request("FEE", "x"))
                .savingsPocketOtherCurrency())
        .isFalse();
    assertThat(
            correct(fileRow("EXPENSE", false, true), null, request("EXPENSE", "x"))
                .savingsPocketOtherCurrency())
        .isTrue();
  }

  @Test
  void onlyARowThatRepeatsAReferenceLosesIt() {
    CanonicalImportRow file = fileRow("EXPENSE", false, false);

    assertThat(
            correct(file, ImportRowErrorValues.EXTERNAL_ID_REPEATED, request("EXPENSE", "x"))
                .externalId())
        .isNull();
    assertThat(
            correct(file, ImportRowErrorValues.LEDGER_REJECTED, request("EXPENSE", "x"))
                .externalId())
        .isEqualTo("REF-1");
  }

  @Test
  void anUnreadableRowIsInTheAccountsCurrency() {
    CanonicalImportRow corrected =
        correct(null, ImportRowErrorValues.DATE_UNPARSEABLE, request("EXPENSE", "Kiosk"));

    assertThat(corrected)
        .isEqualTo(
            new CanonicalImportRow(
                DAY,
                null,
                new BigDecimal("-7.50"),
                "CHF",
                "EXPENSE",
                "Kiosk",
                null,
                null,
                null,
                null,
                null));
  }

  @Test
  void aDescriptionIsTrimmedAndABlankOneIsNone() {
    assertThat(request("EXPENSE", "  Kiosk ").description()).isEqualTo("Kiosk");
    assertThat(request("EXPENSE", "  ").description()).isNull();
    assertThat(request("EXPENSE", null).description()).isNull();
  }

  private static CanonicalImportRow correct(
      CanonicalImportRow file, String errorCode, ImportRowCorrectionRequest request) {
    return ImportRowCorrectionService.corrected(
        new ImportRowFileValues(file, errorCode, Map.of()), request, "CHF");
  }

  private static ImportRowCorrectionRequest request(String type, String description) {
    return new ImportRowCorrectionRequest(type, DAY, new BigDecimal("-7.50"), description);
  }

  private static CanonicalImportRow fileRow(
      String type, boolean savingsPocket, boolean savingsPocketOtherCurrency) {
    return new CanonicalImportRow(
        FILE_DAY,
        FILE_DAY.plusDays(1),
        new BigDecimal("-5.00"),
        "EUR",
        type,
        "File text",
        "Example GmbH",
        "REF-1",
        "5411",
        "PMNT",
        "Note",
        new BigDecimal("-6.00"),
        "USD",
        new BigDecimal("1.2"),
        true,
        "GROUP-1",
        savingsPocket,
        savingsPocketOtherCurrency);
  }
}
