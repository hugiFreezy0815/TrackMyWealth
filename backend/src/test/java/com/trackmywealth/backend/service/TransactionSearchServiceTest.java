package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.trackmywealth.backend.dto.ImportTemplateValues;
import com.trackmywealth.backend.dto.PortfolioPlacement;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.TransactionResponse;
import com.trackmywealth.backend.dto.TransactionSearchFilter;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Transaction;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.TransactionRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * US-07-42 (#692): what {@link TransactionSearchService} decides before the query - who may ask,
 * which filters are refused, and when a section needs no query. What the filters match is checked
 * against PostgreSQL in {@code WorkspaceTransactionControllerTest}.
 */
class TransactionSearchServiceTest {

  private static final UUID WORKSPACE = UUID.randomUUID();
  private static final Pageable PAGE =
      PageRequest.of(1, 20, Sort.by(Sort.Direction.DESC, "bookingDate", "id"));

  private final AccessControlService accessControl = mock(AccessControlService.class);
  private final AccountRepository accounts = mock(AccountRepository.class);
  private final AccountService accountService = mock(AccountService.class);
  private final TransactionRepository transactions = mock(TransactionRepository.class);
  private final AuthenticatedUserPrincipal actor = mock(AuthenticatedUserPrincipal.class);
  private final TransactionSearchService service =
      new TransactionSearchService(
          accessControl,
          accounts,
          accountService,
          transactions,
          mock(CategorizationService.class),
          mock(TransactionService.class));

  @BeforeEach
  void actInTheWorkspace() {
    when(actor.workspaceId()).thenReturn(WORKSPACE);
  }

  @Test
  void aSectionWithoutActiveAccountsIsAnEmptyPageWithoutALedgerQuery() {
    placeOneActiveAccountIn(PortfolioSection.CASH_AND_SAVINGS);

    Page<TransactionResponse> page =
        service.listWorkspaceTransactions(section(PortfolioSection.CRYPTO), PAGE, actor);

    assertThat(page.getContent()).isEmpty();
    assertThat(page.getTotalElements()).isZero();
    assertThat(page.getPageable()).isEqualTo(PAGE);
    verifyNoInteractions(transactions);
  }

  @Test
  void aSectionWithAnActiveAccountQueriesTheLedger() {
    placeOneActiveAccountIn(PortfolioSection.DEPOT);
    answerEmptyPage();

    service.listWorkspaceTransactions(section(PortfolioSection.DEPOT), PAGE, actor);

    verify(transactions).findAll(anySpecification(), eq(PAGE));
  }

  @Test
  void withoutASectionNoAccountIsRead() {
    answerEmptyPage();

    service.listWorkspaceTransactions(section(null), PAGE, actor);

    verifyNoInteractions(accounts, accountService);
  }

  @Test
  void accessIsRefusedBeforeAnyFilterIsLookedAt() {
    ResponseStatusException notFound = new ResponseStatusException(HttpStatus.NOT_FOUND);
    doThrow(notFound).when(accessControl).requireWorkspaceAccess(actor, WORKSPACE);

    assertThatThrownBy(
            () -> service.listWorkspaceTransactions(types(List.of("UNKNOWN")), PAGE, actor))
        .isSameAs(notFound);
    verifyNoInteractions(accounts, transactions);
  }

  @Test
  void everyLedgerTypeIsAcceptedAndAnythingElseIsA400() {
    assertThatNoException()
        .isThrownBy(
            () ->
                TransactionSearchService.requireValid(
                    types(List.copyOf(ImportTemplateValues.TRANSACTION_TYPES))));
    for (List<String> refused :
        List.of(
            List.of("dividend"),
            List.of("DIVIDEND", "BONUS"),
            Collections.nCopies(TransactionSearchFilter.MAX_VALUES_PER_FILTER + 1, "FEE"))) {
      assertThatThrownBy(() -> TransactionSearchService.requireValid(types(refused)))
          .isInstanceOfSatisfying(
              ResponseStatusException.class,
              refusal -> assertThat(refusal.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }
  }

  private void placeOneActiveAccountIn(PortfolioSection section) {
    UUID id = UUID.randomUUID();
    Account account = mock(Account.class);
    when(account.getId()).thenReturn(id);
    when(accounts.findByWorkspaceIdAndStatusOrderByCreatedAtAsc(WORKSPACE, "ACTIVE"))
        .thenReturn(List.of(account));
    when(accountService.portfolioPlacementsOf(List.of(account)))
        .thenReturn(Map.of(id, new PortfolioPlacement("ANY", section)));
  }

  private void answerEmptyPage() {
    when(transactions.findAll(anySpecification(), any(Pageable.class)))
        .thenReturn(new PageImpl<>(List.of(), PAGE, 0));
  }

  private static Specification<Transaction> anySpecification() {
    return any();
  }

  private static TransactionSearchFilter section(PortfolioSection section) {
    return filter(section, List.of());
  }

  private static TransactionSearchFilter types(List<String> types) {
    return filter(null, types);
  }

  private static TransactionSearchFilter filter(PortfolioSection section, List<String> types) {
    return new TransactionSearchFilter(
        List.of(), List.of(), List.of(), section, types, null, null, null, false, null, null, null,
        null);
  }
}
