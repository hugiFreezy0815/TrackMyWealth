package com.trackmywealth.backend.dto;

/**
 * A preview row after its correction or reset (US-07-43), its duplicate check run again, and the
 * batch with its new counts and version. A correction can change other rows too: one that is the
 * same booking as a ledger row this one no longer matches becomes its duplicate.
 */
public record CorrectedImportRowResponse(ImportBatchResponse batch, ImportRowResponse row) {}
