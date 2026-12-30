package com.trackmywealth.backend.controller;

import com.trackmywealth.backend.dto.PageResponse;
import com.trackmywealth.backend.dto.ReconciliationDecisionRequest;
import com.trackmywealth.backend.dto.ReconciliationResultResponse;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.service.ReconciliationDecisionService;
import com.trackmywealth.backend.service.ReconciliationHistoryService;
import com.trackmywealth.backend.web.IfMatchVersionParser;
import com.trackmywealth.backend.web.Paged;
import com.trackmywealth.backend.web.Paged.SortField;
import com.trackmywealth.backend.web.ProblemCodes;
import com.trackmywealth.backend.web.ResponseHeader;
import com.trackmywealth.backend.web.SendsHeaders;
import com.trackmywealth.backend.web.VersionedResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * US-25-02: detailed reconciliation history; the account-level status comes with {@code GET
 * /accounts/{id}}.
 *
 * <p>US-25-03: a member accepts, dismisses or reopens one result; rules in {@link
 * ReconciliationDecisionService}.
 */
@RestController
@RequestMapping("/api/v1/accounts/{accountId}/reconciliations")
@Tag(name = "Reconciliation")
public class ReconciliationController {

  private final ReconciliationHistoryService historyService;
  private final ReconciliationDecisionService reconciliationDecisionService;

  public ReconciliationController(
      ReconciliationHistoryService historyService,
      ReconciliationDecisionService reconciliationDecisionService) {
    this.historyService = historyService;
    this.reconciliationDecisionService = reconciliationDecisionService;
  }

  @Operation(
      operationId = "listReconciliations",
      summary = "List an account's reconciliation results")
  @GetMapping
  public PageResponse<ReconciliationResultResponse> list(
      @PathVariable UUID accountId,
      @Paged(sort = @SortField(name = "createdAt"), defaultSort = "createdAt,desc")
          Pageable pageable,
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    return PageResponse.of(historyService.list(accountId, pageable, actor));
  }

  @Operation(operationId = "getReconciliation", summary = "Read a reconciliation result")
  @GetMapping("/{resultId}")
  @SendsHeaders(ResponseHeader.ETAG)
  public ResponseEntity<ReconciliationResultResponse> get(
      @PathVariable UUID accountId,
      @PathVariable UUID resultId,
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    ReconciliationResultResponse response = historyService.get(accountId, resultId, actor);
    return VersionedResponse.ok(response, response.version());
  }

  @Operation(
      operationId = "acceptReconciliation",
      summary = "Accept a difference with an adjusting entry")
  @ProblemCodes({
    ProblemCode.ACCOUNT_ARCHIVED,
    ProblemCode.RECONCILIATION_STALE,
    ProblemCode.RECONCILIATION_FINALIZED
  })
  @PostMapping("/{resultId}/accept")
  @SendsHeaders(ResponseHeader.ETAG)
  public ResponseEntity<ReconciliationResultResponse> accept(
      @PathVariable UUID accountId,
      @PathVariable UUID resultId,
      @RequestHeader(value = IfMatchVersionParser.HEADER, required = false) String ifMatch,
      @Valid @RequestBody ReconciliationDecisionRequest request,
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    ReconciliationResultResponse response =
        reconciliationDecisionService.accept(
            accountId, resultId, request.note(), IfMatchVersionParser.parse(ifMatch), actor);
    return VersionedResponse.ok(response, response.version());
  }

  @Operation(operationId = "dismissReconciliation", summary = "Dismiss a difference")
  @ProblemCodes({
    ProblemCode.ACCOUNT_ARCHIVED,
    ProblemCode.RECONCILIATION_STALE,
    ProblemCode.RECONCILIATION_FINALIZED
  })
  @PostMapping("/{resultId}/dismiss")
  @SendsHeaders(ResponseHeader.ETAG)
  public ResponseEntity<ReconciliationResultResponse> dismiss(
      @PathVariable UUID accountId,
      @PathVariable UUID resultId,
      @RequestHeader(value = IfMatchVersionParser.HEADER, required = false) String ifMatch,
      @Valid @RequestBody ReconciliationDecisionRequest request,
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    ReconciliationResultResponse response =
        reconciliationDecisionService.dismiss(
            accountId, resultId, request.note(), IfMatchVersionParser.parse(ifMatch), actor);
    return VersionedResponse.ok(response, response.version());
  }

  @Operation(
      operationId = "reopenReconciliation",
      summary = "Reopen an accepted or dismissed difference")
  @ProblemCodes({
    ProblemCode.ACCOUNT_ARCHIVED,
    ProblemCode.RECONCILIATION_STALE,
    ProblemCode.RECONCILIATION_FINALIZED
  })
  @PostMapping("/{resultId}/reopen")
  @SendsHeaders(ResponseHeader.ETAG)
  public ResponseEntity<ReconciliationResultResponse> reopen(
      @PathVariable UUID accountId,
      @PathVariable UUID resultId,
      @RequestHeader(value = IfMatchVersionParser.HEADER, required = false) String ifMatch,
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    ReconciliationResultResponse response =
        reconciliationDecisionService.reopen(
            accountId, resultId, IfMatchVersionParser.parse(ifMatch), actor);
    return VersionedResponse.ok(response, response.version());
  }
}
