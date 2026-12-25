package com.trackmywealth.backend.dto;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * What the file said about a preview row, whether or not a member corrected it since (US-07-43):
 * its canonical values ({@code null} when it could not be read) and, for a row that was not
 * importable, its error. Internal, not part of any API response.
 */
public record ImportRowFileValues(
    @Nullable CanonicalImportRow canonical,
    @Nullable String errorCode,
    Map<String, String> errorArgs) {

  public ImportRowFileValues {
    // The arguments' order is the message's.
    errorArgs = Collections.unmodifiableMap(new LinkedHashMap<>(errorArgs));
  }

  public boolean isError() {
    return errorCode != null;
  }
}
