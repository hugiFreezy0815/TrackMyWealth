package com.trackmywealth.backend.controller;

import com.trackmywealth.backend.dto.ValueHistoryResponse;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.service.ValueHistoryService;
import com.trackmywealth.backend.web.ProblemCodes;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** US-11-12: historical value for a single account. */
@RestController
@RequestMapping("/api/v1/accounts/{accountId}/history")
@Tag(name = "Account values")
public class AccountHistoryController {

  private final ValueHistoryService historyService;

  public AccountHistoryController(ValueHistoryService historyService) {
    this.historyService = historyService;
  }

  @Operation(
      operationId = "getAccountHistory",
      summary = "An account's historical value and period change")
  @ProblemCodes({ProblemCode.NOT_FOUND})
  @GetMapping
  public ValueHistoryResponse getHistory(
      @PathVariable UUID accountId,
      @Parameter(description = "The history window: 1W, 1M, YTD, 1Y, 5Y or MAX.")
          @RequestParam(defaultValue = "1M")
          String period,
      @Parameter(description = "Display currency. Defaults to the account currency.")
          @RequestParam(required = false)
          String currency,
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    return historyService.accountHistory(accountId, period, currency, actor);
  }
}
