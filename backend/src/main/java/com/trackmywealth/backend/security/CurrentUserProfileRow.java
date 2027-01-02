package com.trackmywealth.backend.security;

import org.jspecify.annotations.Nullable;

/** What {@code AppUserRepository.findCurrentUserProfile} reads of a user's own login (US-01-26). */
public interface CurrentUserProfileRow {

  String getEmail();

  @Nullable String getDisplayName();
}
