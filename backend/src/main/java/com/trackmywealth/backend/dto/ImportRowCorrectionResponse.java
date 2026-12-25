package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.OffsetDateTime;
import org.jspecify.annotations.Nullable;

/**
 * What the file said about a row a member corrected (US-07-43): the row's {@code canonical} holds
 * the corrected values, this the original ones.
 */
public record ImportRowCorrectionResponse(
    @Schema(description = "When the row was last corrected.") OffsetDateTime correctedAt,
    @Schema(description = "The file's own values. Null when the file's row could not be read.")
        @Nullable CanonicalImportRow fileValues,
    @Schema(
            description =
                "Why the file's own row was not importable; null when it was. Resetting the row"
                    + " brings this error back.")
        @Nullable ImportRowErrorResponse fileError) {}
