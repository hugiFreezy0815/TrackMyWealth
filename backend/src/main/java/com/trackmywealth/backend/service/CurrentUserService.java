package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CurrentUserResponse;
import com.trackmywealth.backend.repository.AppUserRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.security.CurrentUserProfileRow;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * US-02-06/US-01-26: describes the signed-in user to themselves. It reads only the login the
 * verified token names, never an id from the request.
 */
@Service
public class CurrentUserService {

  private final AppUserRepository appUserRepository;

  public CurrentUserService(AppUserRepository appUserRepository) {
    this.appUserRepository = appUserRepository;
  }

  // The transaction sets the workspace for row-level security, which hides the member row without
  // one.
  @Transactional(readOnly = true)
  public CurrentUserResponse describe(AuthenticatedUserPrincipal principal) {
    CurrentUserProfileRow profile =
        appUserRepository
            .findCurrentUserProfile(principal.userId())
            .orElseThrow(() -> new IllegalStateException("The authenticated user has no login."));
    // An administrator has no workspace and so no member name, also if a legacy row links one.
    String displayName = principal.workspaceId() == null ? null : profile.getDisplayName();
    return new CurrentUserResponse(
        principal.userId(),
        principal.role(),
        principal.language(),
        principal.sessionId(),
        profile.getEmail(),
        displayName);
  }
}
