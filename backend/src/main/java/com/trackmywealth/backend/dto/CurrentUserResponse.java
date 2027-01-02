package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * Response body for {@code GET /api/v1/users/me} (US-02-06): who the presented access token belongs
 * to, as the server verified it. {@code role} is what a client shows or hides admin-only screens
 * by; {@code language} is the persisted EN/DE preference; {@code sessionId} is the session the
 * token belongs to, which a client revokes on sign-out without listing all sessions first. {@code
 * email} and {@code displayName} (US-01-26) show the user which login they are using. They are
 * personal data: never log this response.
 */
public record CurrentUserResponse(
    UUID userId,
    String role,
    String language,
    UUID sessionId,
    String email,
    @Schema(
            description =
                "US-01-26: the name of the user's workspace member; null for an administrator, who"
                    + " is not a member.")
        @Nullable String displayName) {}
