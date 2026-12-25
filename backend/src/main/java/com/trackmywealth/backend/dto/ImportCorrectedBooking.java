package com.trackmywealth.backend.dto;

/**
 * A ledger row imported from a preview row a member had corrected (US-07-43), with what the file
 * said about it: a later file still says that. A query projection, like {@link
 * ImportDuplicateCandidate}; its three cross-currency values are null.
 */
public interface ImportCorrectedBooking extends ImportDuplicateCandidate {

  /** The file's {@link CanonicalImportRow} as JSON. */
  String getFileCanonicalData();
}
