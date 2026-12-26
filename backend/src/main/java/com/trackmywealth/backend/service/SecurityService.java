package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CreateSecurityRequest;
import com.trackmywealth.backend.dto.SecurityCompleteness;
import com.trackmywealth.backend.dto.SecurityCreation;
import com.trackmywealth.backend.dto.SecurityResponse;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Security;
import com.trackmywealth.backend.entity.SecurityAssetClassWeight;
import com.trackmywealth.backend.entity.SecurityFieldProvenance;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.SecurityAssetClassWeightRepository;
import com.trackmywealth.backend.repository.SecurityFieldProvenanceRepository;
import com.trackmywealth.backend.repository.SecurityRepository;
import com.trackmywealth.backend.repository.WorkspaceSecurityTickerRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * US-12-01/FR-SMD-001/004/007: the global security master is created lazily, on first reference,
 * and shared by every workspace thereafter - ten workspaces holding the same ETF create one row.
 *
 * <p>There is no external reference-data provider yet (OPEN-005), so the only source is a
 * hand-entered record; manual mode is the supported baseline (NFR-LIC-004/008), and everything
 * downstream treats such a record exactly like any other. {@link #lookup} never writes
 * (FR-SMD-007); only an explicit {@link #findOrCreate} does, and the commit of a holdings statement
 * that lists a new ISIN ({@link #addFromStatement}, #779).
 *
 * <p>The table is shared, unscoped reference data (NFR-LIC-007), so: an existing record always wins
 * and is returned unchanged whatever a later caller supplies - except that the values an import
 * left open are filled once (#779); nothing on the row or in its provenance identifies the
 * workspace or user that caused it to exist; and creating one needs at least one active account in
 * the caller's workspace - a member with nowhere to record a transaction has no reason to add to
 * the shared master. A ticker sent along (#273) is mapped for the caller's workspace only ({@code
 * workspace_security_ticker}), not stored on the shared row.
 */
@Service
public class SecurityService {

  private static final String MANUAL = "MANUAL";
  private static final String IMPORT = "IMPORT";
  private static final String SYNTHETIC_PREFIX = "MANUAL-";
  private static final String EQUITY = "EQUITY";
  private static final String ACTIVE = "ACTIVE";
  private static final String DERIVED = "DERIVED";
  // Field names, as in the API and in security_field_provenance.
  private static final String DISPLAY_NAME = "displayName";
  private static final String LEGAL_NAME = "legalName";
  private static final String DENOMINATION_CURRENCY = "denominationCurrency";
  private static final String ASSET_CLASS = "assetClass";
  private static final String INSTRUMENT_TYPE = "instrumentType";
  private static final String SECURITY_COUNTRY = "securityCountry";
  private static final String ISSUER_COUNTRY = "issuerCountry";
  private static final int ACCESS_CHECK_BATCH = 20;

  private final SecurityRepository securityRepository;
  private final SecurityAssetClassWeightRepository weightRepository;
  private final SecurityFieldProvenanceRepository provenanceRepository;
  private final AccountRepository accountRepository;
  private final AccessControlService accessControlService;
  private final WorkspaceSecurityTickerRepository tickerRepository;

  public SecurityService(
      SecurityRepository securityRepository,
      SecurityAssetClassWeightRepository weightRepository,
      SecurityFieldProvenanceRepository provenanceRepository,
      AccountRepository accountRepository,
      AccessControlService accessControlService,
      WorkspaceSecurityTickerRepository tickerRepository) {
    this.securityRepository = securityRepository;
    this.weightRepository = weightRepository;
    this.provenanceRepository = provenanceRepository;
    this.accountRepository = accountRepository;
    this.accessControlService = accessControlService;
    this.tickerRepository = tickerRepository;
  }

  /** Read-only lookup by ISIN; writes nothing (FR-SMD-007). Any workspace member may look up. */
  @Transactional(readOnly = true)
  public SecurityResponse lookup(String isin, AuthenticatedUserPrincipal actor) {
    accessControlService.requireActingMember(actor);
    String normalized = isin == null ? "" : isin.trim().toUpperCase(Locale.ROOT);
    return securityRepository
        .findByIsin(normalized)
        .map(this::toResponse)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found."));
  }

  /**
   * Read-only lookup by id - the only way to find a security that has no ISIN again. The id is an
   * unguessable UUID and there is deliberately no search or listing of the shared master, so a
   * hand-entered private holding is not discoverable by another workspace (NFR-LIC-007).
   */
  @Transactional(readOnly = true)
  public SecurityResponse get(UUID id, AuthenticatedUserPrincipal actor) {
    accessControlService.requireActingMember(actor);
    return securityRepository
        .findById(id)
        .map(this::toResponse)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found."));
  }

  /**
   * Returns the record for the request's ISIN, creating it only if none exists. Without an ISIN a
   * new record is created under a generated synthetic key - or, when the request carries an {@code
   * idempotencyKey}, under a key derived from it and the caller's workspace, so a retry finds the
   * record instead of adding a duplicate. Safe under concurrent creation: exactly one row results
   * (see {@code SecurityRepository#insertIfAbsent}).
   */
  @Transactional
  public SecurityCreation findOrCreate(
      CreateSecurityRequest request, AuthenticatedUserPrincipal actor) {
    requireMayCreate(actor);
    if (request.isin() != null && request.idempotencyKey() != null) {
      throw new ResponseStatusException(
          HttpStatus.UNPROCESSABLE_CONTENT,
          "idempotencyKey is only for a security without an ISIN; the ISIN already is its identity.");
    }

    UUID id = UUID.randomUUID();
    String syntheticKey = request.isin() == null ? syntheticKeyFor(request, actor, id) : null;
    int inserted =
        securityRepository.insertIfAbsent(
            id,
            request.isin(),
            syntheticKey,
            request.legalName() == null ? request.displayName() : request.legalName(),
            request.displayName(),
            request.instrumentType(),
            request.securityCountry(),
            request.issuerCountry(),
            request.denominationCurrency());
    if (inserted == 0) {
      // Lost the race to (or simply repeats) an existing record: it wins. Only an ISIN
      // or an idempotency-derived key can conflict, so exactly one of the two lookups applies.
      Security existing =
          (request.isin() != null
                  ? securityRepository.findByIsin(request.isin())
                  : securityRepository.findBySyntheticKey(syntheticKey))
              .orElseThrow(
                  () ->
                      new IllegalStateException(
                          "INSERT into security was skipped by ON CONFLICT but neither the ISIN nor"
                              + " the synthetic key matches an existing row. The ON CONFLICT clause"
                              + " names no target (it cannot: one statement may name only one, and"
                              + " either column can be the conflicting one), so it absorbs every"
                              + " unique constraint on the table - including any added after this"
                              + " code was written. Check whether a migration added one."));
      mapTicker(request, actor, existing.getId());
      completeImported(existing.getId(), request);
      SecurityResponse response =
          toResponse(securityRepository.findById(existing.getId()).orElseThrow());
      return new SecurityCreation(response, false, ignoredFields(request, response));
    }

    recordAssetClass(id, request.assetClass());
    recordProvenance(id, request);
    mapTicker(request, actor, id);
    Security created = securityRepository.findById(id).orElseThrow();
    return new SecurityCreation(toResponse(created), true, List.of());
  }

  /**
   * #779: adds the security of a statement's position to the master, unless one with its ISIN was
   * added meanwhile - that one wins, unchanged. The statement gives a name and the currency it
   * quotes the position in; everything else stays open and is reported as missing (FR-SMD-011). Its
   * provenance is just {@code IMPORT}: nothing tells whose statement it was (NFR-LIC-007). Runs in
   * the import's transaction, so a commit that fails leaves nothing behind.
   *
   * @param id the new record's id
   * @param name the name on the statement, {@code null} for none: the ISIN then stands in for it
   * @return the id of the security with this ISIN
   */
  @Transactional
  public UUID addFromStatement(UUID id, String isin, String name, String currency) {
    String displayName = name == null ? isin : name;
    int inserted =
        securityRepository.insertIfAbsent(
            id, isin, null, displayName, displayName, null, null, null, currency);
    if (inserted == 0) {
      return securityRepository.findByIsin(isin).map(Security::getId).orElseThrow();
    }
    // The currency is the one the position is quoted in, which need not be the security's own.
    provenanceRepository.saveAll(
        List.of(
            provenance(id, "isin", IMPORT, null),
            provenance(id, DISPLAY_NAME, IMPORT, name == null ? DERIVED : null),
            provenance(id, LEGAL_NAME, IMPORT, DERIVED),
            provenance(id, DENOMINATION_CURRENCY, IMPORT, DERIVED)));
    return id;
  }

  // #779: a statement gives little more than the ISIN, so on a record an import added, the first
  // member to supply a value nobody gave yet fills it in. What a statement or a member did give
  // stays. Any other record is left alone.
  private void completeImported(UUID id, CreateSecurityRequest request) {
    securityRepository.lock(id);
    Map<String, SecurityFieldProvenance> known =
        provenanceRepository.findBySecurityId(id).stream()
            .collect(Collectors.toMap(SecurityFieldProvenance::getFieldName, Function.identity()));
    SecurityFieldProvenance isin = known.get("isin");
    if (isin == null || !IMPORT.equals(isin.getSource())) {
      return;
    }
    String displayName = fill(id, known, DISPLAY_NAME, request.displayName());
    String legalName = fill(id, known, LEGAL_NAME, request.legalName());
    String assetClass = fill(id, known, ASSET_CLASS, request.assetClass());
    if (assetClass != null) {
      recordAssetClass(id, assetClass);
    }
    securityRepository.complete(
        id,
        // Without a legal name, the display name keeps standing in for it.
        legalName == null ? displayName : legalName,
        displayName,
        fill(id, known, INSTRUMENT_TYPE, request.instrumentType()),
        fill(id, known, SECURITY_COUNTRY, request.securityCountry()),
        fill(id, known, ISSUER_COUNTRY, request.issuerCountry()),
        fill(id, known, DENOMINATION_CURRENCY, request.denominationCurrency()));
  }

  // The value if the field is still open, now recorded as entered by hand; null otherwise.
  private String fill(
      UUID id, Map<String, SecurityFieldProvenance> known, String field, String value) {
    SecurityFieldProvenance row = known.get(field);
    boolean open =
        row == null || IMPORT.equals(row.getSource()) && DERIVED.equals(row.getConfidence());
    if (value == null || !open) {
      return null;
    }
    if (row == null) {
      provenanceRepository.save(provenance(id, field, MANUAL, null));
    } else {
      row.setSource(MANUAL);
      row.setConfidence(null);
    }
    return value;
  }

  // #273: the ticker means this security on the caller's workspace's statements - never on any
  // other workspace's, so neither the mapping nor the security it names is visible elsewhere.
  private void mapTicker(
      CreateSecurityRequest request, AuthenticatedUserPrincipal actor, UUID securityId) {
    if (request.ticker() != null) {
      tickerRepository.map(actor.workspaceId(), request.ticker(), securityId);
    }
  }

  // A one-way hash of (workspace, key): stable for a retry, different for every workspace, and it
  // reveals neither the key nor the workspace (NFR-LIC-007). Without a key, a fresh random key.
  private static String syntheticKeyFor(
      CreateSecurityRequest request, AuthenticatedUserPrincipal actor, UUID freshId) {
    if (request.idempotencyKey() == null) {
      return SYNTHETIC_PREFIX + freshId;
    }
    try {
      byte[] digest =
          MessageDigest.getInstance("SHA-256")
              .digest(
                  (actor.workspaceId() + ":" + request.idempotencyKey())
                      .getBytes(StandardCharsets.UTF_8));
      return SYNTHETIC_PREFIX + HexFormat.of().formatHex(digest);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 is required by every Java platform", e);
    }
  }

  // The fields the caller supplied that differ from what is stored. Optional fields the caller
  // left out are not a difference.
  private static List<String> ignoredFields(
      CreateSecurityRequest request, SecurityResponse existing) {
    List<String> ignored = new ArrayList<>();
    addIfDiffers(ignored, DISPLAY_NAME, request.displayName(), existing.displayName());
    addIfDiffers(
        ignored,
        DENOMINATION_CURRENCY,
        request.denominationCurrency(),
        existing.denominationCurrency());
    addIfDiffers(ignored, INSTRUMENT_TYPE, request.instrumentType(), existing.instrumentType());
    addIfDiffers(ignored, ASSET_CLASS, request.assetClass(), existing.assetClass());
    addIfDiffers(ignored, SECURITY_COUNTRY, request.securityCountry(), existing.securityCountry());
    addIfDiffers(ignored, ISSUER_COUNTRY, request.issuerCountry(), existing.issuerCountry());
    addIfDiffers(ignored, LEGAL_NAME, request.legalName(), existing.legalName());
    return ignored;
  }

  private static void addIfDiffers(
      List<String> ignored, String field, String supplied, String stored) {
    if (supplied != null && !supplied.equals(stored)) {
      ignored.add(field);
    }
  }

  // Stops at the first batch containing an account the member may use, so a member with many
  // accounts does not pay for evaluating every one of them. Batches, not one call per account,
  // keep it to one membership lookup per batch (AccessControlService#accountsWithAccess).
  private void requireMayCreate(AuthenticatedUserPrincipal actor) {
    UUID memberId = accessControlService.requireActingMember(actor);
    List<Account> accounts =
        accountRepository.findByWorkspaceIdAndStatusOrderByCreatedAtAsc(
            actor.workspaceId(), ACTIVE);
    for (int from = 0; from < accounts.size(); from += ACCESS_CHECK_BATCH) {
      List<Account> batch =
          accounts.subList(from, Math.min(from + ACCESS_CHECK_BATCH, accounts.size()));
      if (!accessControlService.accountsWithAccess(memberId, batch).isEmpty()) {
        return;
      }
    }
    // Same 404 as every other denial (FR-TEN-006): no hint of what exists.
    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found.");
  }

  private void recordAssetClass(UUID securityId, String assetClass) {
    SecurityAssetClassWeight weight = new SecurityAssetClassWeight();
    weight.setSecurityId(securityId);
    weight.setAssetClass(assetClass);
    weight.setWeight(BigDecimal.ONE);
    weight.setEstimated(true); // FR-CLS-005: a declared allocation, not look-through data
    weight.setSource(MANUAL);
    weightRepository.save(weight);
  }

  private void recordProvenance(UUID securityId, CreateSecurityRequest request) {
    List<String> fields =
        new ArrayList<>(List.of(DISPLAY_NAME, DENOMINATION_CURRENCY, INSTRUMENT_TYPE, ASSET_CLASS));
    if (request.isin() != null) {
      fields.add("isin");
    }
    if (request.securityCountry() != null) {
      fields.add(SECURITY_COUNTRY);
    }
    if (request.issuerCountry() != null) {
      fields.add(ISSUER_COUNTRY);
    }
    List<SecurityFieldProvenance> rows = new ArrayList<>();
    for (String field : fields) {
      rows.add(provenance(securityId, field, MANUAL, null));
    }
    // A legal name the caller did not give is the display name standing in for it - recorded as
    // such, so nothing downstream mistakes it for an authoritative legal name.
    rows.add(
        provenance(securityId, LEGAL_NAME, MANUAL, request.legalName() == null ? DERIVED : null));
    provenanceRepository.saveAll(rows);
  }

  private static SecurityFieldProvenance provenance(
      UUID securityId, String field, String source, String confidence) {
    SecurityFieldProvenance row = new SecurityFieldProvenance();
    row.setSecurityId(securityId);
    row.setFieldName(field);
    row.setSource(source);
    row.setConfidence(confidence);
    return row;
  }

  private SecurityResponse toResponse(Security security) {
    Optional<SecurityAssetClassWeight> dominant =
        weightRepository.findEffectiveBySecurityId(security.getId()).stream().findFirst();
    return new SecurityResponse(
        security.getId(),
        security.getIsin(),
        security.getSyntheticKey(),
        security.getDisplayName(),
        security.getLegalName(),
        security.getDenominationCurrency(),
        security.getInstrumentType(),
        dominant.map(SecurityAssetClassWeight::getAssetClass).orElse(null),
        security.getSecurityCountry(),
        security.getIssuerCountry(),
        security.getState(),
        completeness(security, dominant.isPresent()));
  }

  /**
   * US-07-45: the fields still missing on each of {@code securities} that is incomplete, by id -
   * the same as each one's {@link SecurityResponse#completeness()}. One query for all of them.
   */
  @Transactional(readOnly = true)
  public Map<UUID, List<String>> missingFieldsOf(Collection<Security> securities) {
    if (securities.isEmpty()) {
      return Map.of();
    }
    Set<UUID> classified =
        weightRepository.findClassifiedAmong(securities.stream().map(Security::getId).toList());
    Map<UUID, List<String>> missing = new HashMap<>();
    for (Security security : securities) {
      SecurityCompleteness completeness =
          completeness(security, classified.contains(security.getId()));
      if (!completeness.complete()) {
        missing.put(security.getId(), completeness.missingFields());
      }
    }
    return missing;
  }

  // FR-SMD-011: the analysis-relevant fields. GICS applies to equity-nature instruments only
  // (FR-GICS-003), so its absence is a gap only for those.
  private static SecurityCompleteness completeness(Security security, boolean hasAssetClass) {
    List<String> missing = new ArrayList<>();
    if (security.getInstrumentType() == null) {
      missing.add(INSTRUMENT_TYPE);
    }
    if (!hasAssetClass) {
      missing.add(ASSET_CLASS);
    }
    if (security.getSecurityCountry() == null) {
      missing.add(SECURITY_COUNTRY);
    }
    if (security.getIssuerCountry() == null) {
      missing.add(ISSUER_COUNTRY);
    }
    if (EQUITY.equals(security.getInstrumentType()) && security.getGicsSubIndustryCode() == null) {
      missing.add("gicsSubIndustry");
    }
    return new SecurityCompleteness(missing.isEmpty(), List.copyOf(missing));
  }
}
