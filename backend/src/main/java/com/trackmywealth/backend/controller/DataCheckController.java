package com.trackmywealth.backend.controller;

import com.trackmywealth.backend.dto.DataChecksResponse;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.service.DataCheckService;
import com.trackmywealth.backend.web.ProblemCodes;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** US-07-45 (S15): what makes the workspace's figures uncertain. */
@RestController
@RequestMapping("/api/v1/data-checks")
@Tag(name = "Data checks")
public class DataCheckController {

  private final DataCheckService dataCheckService;

  public DataCheckController(DataCheckService dataCheckService) {
    this.dataCheckService = dataCheckService;
  }

  @Operation(
      operationId = "getDataChecks",
      summary = "The workspace's open data checks, and those settled in the last 30 days")
  @ProblemCodes({ProblemCode.NOT_FOUND})
  @GetMapping
  public DataChecksResponse getDataChecks(
      @AuthenticationPrincipal AuthenticatedUserPrincipal actor) {
    return dataCheckService.getDataChecks(actor);
  }
}
