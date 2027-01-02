package com.trackmywealth.backend.controller;

import com.trackmywealth.backend.dto.CurrentUserResponse;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.service.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * US-02-06: the caller's own verified identity and role, so the mobile app never decides what to
 * show from a token it decoded itself. Deliberately outside {@code /api/v1/auth/**}, which is
 * public (SecurityConfig): here a missing or expired token is a plain 401, the signal the client
 * refreshes on. Admin endpoints still enforce the role themselves; this only drives the UI.
 */
@RestController
@Tag(name = "Current user")
public class CurrentUserController {

  private final CurrentUserService currentUserService;

  public CurrentUserController(CurrentUserService currentUserService) {
    this.currentUserService = currentUserService;
  }

  @Operation(operationId = "getCurrentUser", summary = "Read the signed-in user")
  @GetMapping("/api/v1/users/me")
  public ResponseEntity<CurrentUserResponse> currentUser(
      @AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
    return ResponseEntity.ok(currentUserService.describe(principal));
  }
}
