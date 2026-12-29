package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.AccountListFilter;
import com.trackmywealth.backend.dto.AccountListItemResponse;
import com.trackmywealth.backend.dto.AccountTypeValues;
import com.trackmywealth.backend.dto.AccountValuation;
import com.trackmywealth.backend.dto.CardStatementDates;
import com.trackmywealth.backend.dto.MultiCurrencyValuations;
import com.trackmywealth.backend.dto.PagingValues;
import com.trackmywealth.backend.dto.PortfolioPlacement;
import com.trackmywealth.backend.dto.SignedAmounts;
import com.trackmywealth.backend.dto.ValueStatus;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.validation.CurrencyCodes;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * US-05-06 (#380): every account of the workspace with its current value, for the app to show and
 * navigate them. Every active member sees all of them (US-03-06); RLS keeps workspaces apart.
 *
 * <p>No second calculation path: each value is an {@link AccountValuation} from {@link
 * AccountValuationService#valueAllIn}, the one net worth and the Portfolio View use, in the
 * workspace's currency, in the one asked for (US-04-15, #691) and in the account's own. The number
 * of queries does not grow with the number of accounts: the accounts with their portfolios, their
 * placements, their card statement dates and each kind of value source are one query each. A
 * section reads the accounts it is picked from once more, a workspace's worth at most.
 */
@Service
public class AccountListService {

  // Oldest first, as in the Portfolio View; the id makes the order unique.
  private static final Sort LIST_ORDER = Sort.by("createdAt", "id");
  private static final String ARCHIVED = "ARCHIVED";

  private final AccessControlService accessControlService;
  private final AccountRepository accountRepository;
  private final AccountService accountService;
  private final AccountValuationService accountValuationService;
  private final CardStatementService cardStatementService;
  private final BusinessDateService businessDateService;

  public AccountListService(
      AccessControlService accessControlService,
      AccountRepository accountRepository,
      AccountService accountService,
      AccountValuationService accountValuationService,
      CardStatementService cardStatementService,
      BusinessDateService businessDateService) {
    this.accessControlService = accessControlService;
    this.accountRepository = accountRepository;
    this.accountService = accountService;
    this.accountValuationService = accountValuationService;
    this.cardStatementService = cardStatementService;
    this.businessDateService = businessDateService;
  }

  /**
   * The accounts matching {@code filter}, with their values also in {@code requestedCurrency}: an
   * ISO 4217 code, or null or blank for the workspace's currency.
   */
  @Transactional(readOnly = true)
  public Page<AccountListItemResponse> listAccounts(
      AccountListFilter filter,
      @Nullable String requestedCurrency,
      Pageable pageable,
      AuthenticatedUserPrincipal actor) {
    // Authorization first: a non-member gets the same 404 whatever filters it sends.
    accessControlService.requireWorkspaceAccess(actor, actor.workspaceId());
    requireValid(filter);
    // Null for the workspace's currency, which only the accounts bring along.
    String requested = CurrencyCodes.requestedOrDefault(requestedCurrency, null);
    PagingValues.requireBoundedFixedOrder(pageable);
    Specification<Account> matching = matching(filter, actor.workspaceId());
    Page<Account> page =
        PagingValues.jpaPage(
            pageable,
            () ->
                accountRepository.findAll(
                    matching,
                    PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), LIST_ORDER)),
            () -> accountRepository.count(matching));
    if (page.isEmpty()) {
      return new PageImpl<>(List.of(), pageable, page.getTotalElements());
    }
    List<Account> accounts = page.getContent();

    // Fetched with the accounts, the same workspace for all of them.
    String workspaceCurrency = accounts.get(0).getWorkspace().getCurrency();
    String currency = requested == null ? workspaceCurrency : requested;
    LocalDate asOf = businessDateService.today();
    MultiCurrencyValuations valuations =
        accountValuationService.valueAllIn(
            accounts, Stream.of(workspaceCurrency, currency).distinct().toList(), asOf);
    List<AccountValuation> inWorkspace = valuations.in(workspaceCurrency);
    List<AccountValuation> inRequested = valuations.in(currency);
    List<AccountValuation> inOwn = valuations.inOwnCurrency();
    Map<UUID, PortfolioPlacement> placements = accountService.portfolioPlacementsOf(accounts);
    Map<UUID, CardStatementDates> cardDates =
        cardStatementService.currentStatementDatesOf(accounts);

    List<AccountListItemResponse> rows = new ArrayList<>(accounts.size());
    // The valuations come back in the order the accounts were given.
    for (int i = 0; i < accounts.size(); i++) {
      Account account = accounts.get(i);
      rows.add(
          toRow(
              account,
              placements.get(account.getId()),
              inWorkspace.get(i),
              inRequested.get(i),
              inOwn.get(i),
              cardDates.getOrDefault(account.getId(), CardStatementDates.NONE),
              workspaceCurrency,
              currency,
              asOf));
    }
    return new PageImpl<>(rows, pageable, page.getTotalElements());
  }

  // A section's accounts are picked from the ones matching the other filters and placed by
  // AccountService, the only place that derives a section from an account's type. An IN over no
  // accounts matches nothing, so a section without any is an empty page.
  private Specification<Account> matching(AccountListFilter filter, UUID workspaceId) {
    Specification<Account> matching = AccountRepository.listedBy(workspaceId, filter);
    if (filter.section() == null) {
      return matching;
    }
    Map<UUID, PortfolioPlacement> placements =
        accountService.portfolioPlacementsOf(accountRepository.findAll(matching));
    return matching.and(
        AccountRepository.anyOf(PortfolioPlacement.accountsIn(filter.section(), placements)));
  }

  // A filter that cannot match anything by construction is the client's mistake, said as a 400
  // rather than answered with an empty list that would look like "no such accounts".
  static void requireValid(AccountListFilter filter) {
    if (filter.accountType() != null && !AccountTypeValues.isKnown(filter.accountType())) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "accountType must be one of the account types.");
    }
  }

  private static AccountListItemResponse toRow(
      Account account,
      PortfolioPlacement placement,
      AccountValuation inWorkspace,
      AccountValuation inRequested,
      AccountValuation inOwn,
      CardStatementDates cardDates,
      String workspaceCurrency,
      String requestedCurrency,
      LocalDate asOf) {
    return new AccountListItemResponse(
        account.getId(),
        account.getVersion(),
        account.getName(),
        placement.accountType(),
        inWorkspace.nature(),
        account.getPortfolio().getId(),
        account.getPortfolio().getName(),
        inOwn.currency(),
        ARCHIVED.equals(account.getStatus()),
        account.isHasTransactions(),
        account.isHasStatementCycle(),
        account.isHasAmortisation(),
        account.getSavingsPocketAccountId(),
        SignedAmounts.of(inOwn),
        workspaceCurrency,
        SignedAmounts.of(inWorkspace),
        inWorkspace.valueKnown(),
        ValueStatus.of(inWorkspace),
        inOwn.valueBasis(),
        asOf,
        // The value's own date, which converting it does not change: set as long as balance is,
        // even when no FX rate gives it a value in the workspace's currency.
        inOwn.valueSourceDate(),
        inWorkspace.warnings().stream().sorted().toList(),
        account.displayIdentifierMasked(),
        requestedCurrency,
        SignedAmounts.of(inRequested),
        ValueStatus.of(inRequested),
        cardDates.statementDate(),
        cardDates.dueDate());
  }
}
