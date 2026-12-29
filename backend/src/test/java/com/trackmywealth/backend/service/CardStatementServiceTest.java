package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.entry;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.trackmywealth.backend.dto.CardStatementDates;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.AccountCreditCard;
import com.trackmywealth.backend.repository.AccountCreditCardRepository;
import com.trackmywealth.backend.repository.SettlementMatchRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * #482: the current statement date a card row shows, and the due date derived from it. Both need no
 * account lookup: the Portfolio View passes the extensions it already loaded and authorized.
 */
class CardStatementServiceTest {

  private final BusinessDateService businessDateService = mock(BusinessDateService.class);
  private final AccountCreditCardRepository cards = mock(AccountCreditCardRepository.class);
  private final CardStatementService service =
      new CardStatementService(
          mock(AccountLookupService.class),
          mock(AccessControlService.class),
          cards,
          mock(SettlementMatchRepository.class),
          mock(AccountValuationService.class),
          businessDateService,
          mock(VersionPreconditionService.class));

  @ParameterizedTest
  @CsvSource({
    // A cycle closing on the 28th: before, on and after the closing day.
    "2026-11-08, 28, 2026-10-28",
    "2026-10-28, 28, 2026-10-28",
    "2026-10-29, 28, 2026-10-28",
    // Across a year end.
    "2026-01-05, 28, 2025-12-28",
    // A day the month does not have closes on its last day.
    "2026-03-01, 31, 2026-02-28",
    "2026-02-28, 31, 2026-02-28",
    "2028-02-29, 30, 2028-02-29"
  })
  void theStatementDateIsTheMostRecentClosingOnOrBeforeToday(
      LocalDate today, short statementDay, LocalDate expected) {
    when(businessDateService.today()).thenReturn(today);

    assertThat(service.currentStatementDate(card(statementDay, null))).contains(expected);
  }

  @Test
  void theDueDateIsTheSameStatementDatePlusItsOffset() {
    when(businessDateService.today()).thenReturn(LocalDate.of(2026, 11, 8));

    AccountCreditCard card = card((short) 28, (short) 20);

    assertThat(service.currentStatementDate(card)).contains(LocalDate.of(2026, 10, 28));
    assertThat(service.currentDueDate(card)).contains(LocalDate.of(2026, 11, 17));
  }

  @Test
  void aStatementDayAloneGivesAStatementDateButNoDueDate() {
    when(businessDateService.today()).thenReturn(LocalDate.of(2026, 11, 8));

    AccountCreditCard card = card((short) 28, null);

    assertThat(service.currentStatementDate(card)).isPresent();
    assertThat(service.currentDueDate(card)).isEmpty();
  }

  @Test
  void withoutAStatementDayThereIsNeitherDate() {
    AccountCreditCard card = card(null, (short) 20);

    assertThat(service.currentStatementDate(card)).isEmpty();
    assertThat(service.currentDueDate(card)).isEmpty();
  }

  @Test
  void theDatesOfManyAccountsAreReadAtOnceAndOnlyForCards() {
    when(businessDateService.today()).thenReturn(LocalDate.of(2026, 11, 8));
    Account cash = account(false);
    Account configured = account(true);
    Account unconfigured = account(true);
    AccountCreditCard withCycle = card((short) 28, (short) 20);
    ReflectionTestUtils.setField(withCycle, "accountId", configured.getId());
    AccountCreditCard withoutCycle = card(null, null);
    ReflectionTestUtils.setField(withoutCycle, "accountId", unconfigured.getId());
    when(cards.findAllById(List.of(configured.getId(), unconfigured.getId())))
        .thenReturn(List.of(withCycle, withoutCycle));

    assertThat(service.currentStatementDatesOf(List.of(cash, configured, unconfigured)))
        .containsOnly(
            entry(
                configured.getId(),
                new CardStatementDates(LocalDate.of(2026, 10, 28), LocalDate.of(2026, 11, 17))),
            entry(unconfigured.getId(), CardStatementDates.NONE));
  }

  @Test
  void withoutACardNoExtensionIsRead() {
    assertThat(service.currentStatementDatesOf(List.of(account(false)))).isEmpty();
    verifyNoInteractions(cards);
  }

  private static Account account(boolean hasStatementCycle) {
    Account account = mock(Account.class);
    when(account.getId()).thenReturn(UUID.randomUUID());
    when(account.isHasStatementCycle()).thenReturn(hasStatementCycle);
    return account;
  }

  private static AccountCreditCard card(Short statementDay, Short dueDateOffsetDays) {
    AccountCreditCard card = new AccountCreditCard();
    card.setStatementDay(statementDay);
    card.setDueDateOffsetDays(dueDateOffsetDays);
    return card;
  }
}
