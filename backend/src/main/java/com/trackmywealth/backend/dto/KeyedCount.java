package com.trackmywealth.backend.dto;

import java.util.UUID;

/** One row of a batched count (US-07-45): the id it is grouped by, as the query documents. */
public record KeyedCount(UUID key, long count) {}
