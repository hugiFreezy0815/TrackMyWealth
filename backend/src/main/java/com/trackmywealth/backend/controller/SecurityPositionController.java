package com.trackmywealth.backend.controller;

import com.trackmywealth.backend.dto.AllocationResponse;
import com.trackmywealth.backend.dto.SecurityPositionsResponse;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.service.AllocationService;
import com.trackmywealth.backend.service.SecurityPositionService;
import com.trackmywealth.backend.web.ProblemCodes;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** US-15-13 (#696): positions per security across accounts, and their allocation. */
@RestController
@RequestMapping("/api/v1/positions")
@Tag(name = "Positions")
public class SecurityPositionController {

  private static final String ACCOUNT_DESCRIPTION =
      "Only this account's positions. Defaults to every active account that holds positions,"
          + " pension accounts included.";
  private static final String CURRENCY_DESCRIPTION =
      "Display currency. Defaults to the workspace currency.";

  private final SecurityPositionService securityPositionService;
  private final AllocationService allocationService;

  public SecurityPositionController(
      SecurityPositionService securityPositionService, AllocationService allocationService) {
    this.securityPositionService = securityPositionService;
    this.allocationService = allocationService;
  }

  @Operation(
      operationId = "getSecurityPositions",
      summary = "Positions per security, summed across accounts")
  @ProblemCodes({ProblemCode.NOT_FOUND, ProblemCode.POSITIONS_NOT_APPLICABLE})
  @GetMapping
  public SecurityPositionsResponse getPositions(
      @Parameter(description = ACCOUNT_DESCRIPTION) @RequestParam(required = false) UUID accountId,
      @Parameter(description = CURRENCY_DESCRIPTION) @RequestParam(required = false)
          String currency,
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    return securityPositionService.getPositions(accountId, currency, actor);
  }

  @Operation(
      operationId = "getPositionAllocation",
      summary = "Allocation of the positions by asset class, currency and region")
  @ProblemCodes({ProblemCode.NOT_FOUND, ProblemCode.POSITIONS_NOT_APPLICABLE})
  @GetMapping("/allocation")
  public AllocationResponse getAllocation(
      @Parameter(description = ACCOUNT_DESCRIPTION) @RequestParam(required = false) UUID accountId,
      @Parameter(description = CURRENCY_DESCRIPTION) @RequestParam(required = false)
          String currency,
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    return allocationService.getAllocation(accountId, currency, actor);
  }
}
