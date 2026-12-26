package com.trackmywealth.backend.dto;

import java.util.List;

/**
 * US-07-45 (S15): everything that makes the workspace's figures uncertain.
 *
 * @param open the open checks, those affecting a total first, then in the order of {@link
 *     DataCheckKind}
 * @param resolved the balance differences settled in the last 30 days, newest first
 */
public record DataChecksResponse(
    List<DataCheckResponse> open, List<ResolvedDataCheckResponse> resolved) {

  public DataChecksResponse {
    // Defensive/immutable copies (SpotBugs EI_EXPOSE_REP).
    open = List.copyOf(open);
    resolved = List.copyOf(resolved);
  }
}
