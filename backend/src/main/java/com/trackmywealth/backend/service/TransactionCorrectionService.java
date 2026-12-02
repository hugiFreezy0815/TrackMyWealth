package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CorrectTransactionRequest;
import com.trackmywealth.backend.dto.CreateTransactionRequest;
import com.trackmywealth.backend.dto.TransactionCorrectionResponse;
import com.trackmywealth.backend.dto.TransactionRemovalResponse;
import com.trackmywealth.backend.dto.TransactionResponse;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Transaction;
import com.trackmywealth.backend.repository.TransactionRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * US-07-06 / FR-LIF-004: corrects a transaction without rewriting committed financial history.
 *
 * <p>A text-only edit changes {@code merchantDescription}/{@code counterpartyName}/{@code notes} in
 * place. Any immutable financial difference uses the existing lifecycle rules atomically: T1 is
 * soft-deleted, T2 is voided and reversed, then a validated replacement is inserted with an
 * immutable correction link. A member's current category override is carried to the replacement
 * after ordinary automatic categorization has run, as long as the replacement's type is categorized
 * and the category is still assignable.
 */
@Service
public class TransactionCorrectionService {

  private static final String FEE = "FEE";

  private final AccountLookupService accountLookupService;
  private final AccessControlService accessControlService;
  private final TransactionRepository transactionRepository;
  private final TransactionRemovalService transactionRemovalService;
  private final TransactionService transactionService;
  private final CategorizationService categorizationService;
  private final CategoryService categoryService;
  private final VersionPreconditionService versionPreconditionService;
  private final ReconciliationAdjustmentService reconciliationAdjustmentService;

  public TransactionCorrectionService(
      AccountLookupService accountLookupService,
      AccessControlService accessControlService,
      TransactionRepository transactionRepository,
      TransactionRemovalService transactionRemovalService,
      TransactionService transactionService,
      CategorizationService categorizationService,
      CategoryService categoryService,
      VersionPreconditionService versionPreconditionService,
      ReconciliationAdjustmentService reconciliationAdjustmentService) {
    this.accountLookupService = accountLookupService;
    this.accessControlService = accessControlService;
    this.transactionRepository = transactionRepository;
    this.transactionRemovalService = transactionRemovalService;
    this.transactionService = transactionService;
    this.categorizationService = categorizationService;
    this.categoryService = categoryService;
    this.versionPreconditionService = versionPreconditionService;
    this.reconciliationAdjustmentService = reconciliationAdjustmentService;
  }

  @Transactional
  public TransactionCorrectionResponse correct(
      UUID accountId,
      UUID transactionId,
      CorrectTransactionRequest request,
      Integer expectedVersion,
      AuthenticatedUserPrincipal actor) {
    Transaction original =
        transactionRemovalService.lockActiveTransaction(accountId, transactionId, actor);
    Account sourceAccount = original.getAccount();
    reconciliationAdjustmentService.requireNotAdjustment(original);

    if (TransactionService.removalOf(original) == null) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          original.isReversal()
              ? "A reversing entry cannot be corrected on its own."
              : "A removed transaction cannot be corrected.");
    }

    versionPreconditionService.requireCurrent(
        expectedVersion, original.getVersion(), TransactionService.VERSIONED_RESOURCE);

    if (request.clearExecutedAt() && request.executedAt() != null) {
      throw new ResponseStatusException(
          HttpStatus.UNPROCESSABLE_CONTENT,
          "Send executedAt or clearExecutedAt, not both: one sets the execution time, the other"
              + " removes it.");
    }

    // A client that sends back the row it read echoes a server-estimated rate as if it were an
    // explicit one. Unchanged, it is not a disclosed rate: left out, it counts as "derive it", so
    // a description edit stays in place and a replacement estimates its own rate again.
    // An omitted counterparty name keeps the original's (a client that predates the field must not
    // erase an imported one); from here on the request says exactly what the row should carry.
    // An omitted execution time likewise stays while the trade keeps its type, security and day
    // (#717).
    CorrectTransactionRequest resolved =
        request
            .withCounterpartyNameResolved(original.getCounterpartyName())
            .withExecutedAtResolved(
                original.getExecutedAt(),
                original.getTransactionType(),
                original.getSecurityId(),
                original.getTradeDate(),
                original.getBookingDate());
    CorrectTransactionRequest desired =
        echoesEstimatedRate(original, resolved) ? resolved.withoutFxRate() : resolved;

    UUID targetAccountId =
        desired.targetAccountId() == null ? sourceAccount.getId() : desired.targetAccountId();
    if (!targetAccountId.equals(sourceAccount.getId())) {
      Account targetAccount = accountLookupService.findAccountOrThrow(targetAccountId, actor);
      accessControlService.requireAccountAccess(actor, targetAccount);
      if (!targetAccount.getWorkspace().getId().equals(sourceAccount.getWorkspace().getId())) {
        throw accessControlService.denyAsNotFound(actor, "Account", targetAccountId);
      }
    }
    CreateTransactionRequest replacementRequest = desired.replacementRequest();
    if (TransactionService.isLoanPaymentRow(original)) {
      return editLoanPaymentText(original, targetAccountId, replacementRequest, desired);
    }
    boolean financialChange =
        !transactionService.financialStateMatches(original, targetAccountId, replacementRequest);

    if (!financialChange) {
      return editTextOnly(original, desired);
    }
    requireCorrectableOnItsOwn(original);

    // An override carries over only to a type that is categorized at all, and only while its
    // category can still be assigned; otherwise the replacement keeps whatever category it got
    // like any new row (US-08-01/02).
    UUID overriddenCategory =
        CategorizationService.CATEGORIZED_TYPES.contains(replacementRequest.transactionType())
                && categorizationService.isOverridden(original)
                && categoryService
                    .assignableCategoryIds(sourceAccount.getWorkspace().getId())
                    .contains(original.getCategoryId())
            ? original.getCategoryId()
            : null;

    TransactionRemovalResponse removal =
        transactionRemovalService.remove(
            accountId, transactionId, desired.reason(), expectedVersion, actor);

    TransactionResponse created =
        transactionService.recordCorrectionReplacement(
            targetAccountId,
            replacementRequest,
            original.getSource(),
            original.getRawSourceData(),
            original.getId(),
            actor);

    if (overriddenCategory != null) {
      Transaction replacement =
          transactionRepository
              .findByIdForUpdate(created.id())
              .orElseThrow(() -> new IllegalStateException("Correction replacement disappeared."));
      categorizationService.override(replacement, overriddenCategory, actor);
      created = transactionService.toResponses(List.of(replacement)).get(0);
    }

    return new TransactionCorrectionResponse(created.version(), created, removal);
  }

  /**
   * US-10-02: a loan payment's rows were split as one entry, so a replacement of one of them could
   * not keep the split - the interest and both principal legs must add up to the payment. Only its
   * description, counterparty name and notes are edited in place; any financial change is a 409
   * pointing the member at removing the payment (which takes all its rows) and recording it again.
   */
  private TransactionCorrectionResponse editLoanPaymentText(
      Transaction original,
      UUID targetAccountId,
      CreateTransactionRequest replacementRequest,
      CorrectTransactionRequest desired) {
    // A loan payment's rows are never trades, so an execution time is invalid here as on any other
    // non-trade (#743 review), not dropped by the text-only edit below.
    if (replacementRequest.executedAt() != null) {
      throw new ResponseStatusException(
          HttpStatus.UNPROCESSABLE_CONTENT, "executedAt is only valid for a BUY or SELL.");
    }
    boolean sameFinancialState =
        original.getAccount().getId().equals(targetAccountId)
            && original.getTransactionType().equals(replacementRequest.transactionType())
            && original.getBookingDate().equals(replacementRequest.bookingDate())
            && original.getAmount().compareTo(replacementRequest.amount()) == 0
            && original.getCurrency().equals(replacementRequest.currency());
    if (!sameFinancialState) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          "This transaction is part of a loan payment, split into interest and principal as one"
              + " entry; remove the payment and record it again instead.");
    }
    return editTextOnly(original, desired);
  }

  static boolean echoesEstimatedRate(Transaction original, CorrectTransactionRequest request) {
    return original.isFxRateEstimated()
        && request.billedAmount() == null
        && request.fxRateToAccountCurrency() != null
        && original.getFxRateToAccountCurrency() != null
        && original.getFxRateToAccountCurrency().compareTo(request.fxRateToAccountCurrency()) == 0;
  }

  /**
   * #216: a row that only exists as part of another one is corrected through that one. Its {@code
   * related_transaction_id} names it - set only on the incoming leg of a two-sided transfer and on
   * a card purchase's FEE row, and frozen once written (V49). Removing either removes its group,
   * but the request describes only this row, so a replacement could not re-create the group: an
   * incoming leg would come back one-sided while its outgoing leg vanished from the other account.
   * Text-only edits never reach this check.
   */
  private static void requireCorrectableOnItsOwn(Transaction transaction) {
    UUID owner = transaction.getRelatedTransactionId();
    if (owner == null) {
      return;
    }
    throw new ResponseStatusException(
        HttpStatus.CONFLICT, notCorrectableOnItsOwn(transaction, owner));
  }

  // Named for what the row is, so a linked type added later gets a true message, not the fee's.
  private static String notCorrectableOnItsOwn(Transaction transaction, UUID owner) {
    if (TransferRecordingService.TRANSFER_TYPES.contains(transaction.getTransactionType())) {
      return "This is the incoming leg of a transfer; correct the transfer from its outgoing leg ("
          + owner
          + ").";
    }
    if (FEE.equals(transaction.getTransactionType())) {
      return "This fee belongs to a card purchase; correct the purchase ("
          + owner
          + ") and its feeAmount instead.";
    }
    return "This transaction is part of transaction "
        + owner
        + " and is corrected through it, not on its own.";
  }

  private TransactionCorrectionResponse editTextOnly(
      Transaction transaction, CorrectTransactionRequest request) {
    boolean descriptionChanged =
        !Objects.equals(transaction.getMerchantDescription(), request.merchantDescription());
    boolean changed =
        descriptionChanged
            || !Objects.equals(transaction.getCounterpartyName(), request.counterpartyName())
            || !Objects.equals(transaction.getNotes(), request.notes());
    if (changed) {
      transaction.setMerchantDescription(request.merchantDescription());
      transaction.setCounterpartyName(request.counterpartyName());
      transaction.setNotes(request.notes());
      transactionRepository.saveAndFlush(transaction);
    }
    if (descriptionChanged) {
      // Rules and fuzzy matching read the merchant description, so the automatic category may
      // change with it. categorize() leaves a member's override alone (RULE-031, FR-CAT-014).
      categorizationService.categorize(transaction);
      // Flushed so the returned ETag is the stored version (ADR 0004).
      transactionRepository.flush();
    }
    TransactionResponse response = transactionService.toResponses(List.of(transaction)).get(0);
    return new TransactionCorrectionResponse(response.version(), response, null);
  }
}
