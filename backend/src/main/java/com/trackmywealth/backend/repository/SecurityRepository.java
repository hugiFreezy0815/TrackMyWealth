package com.trackmywealth.backend.repository;

import com.trackmywealth.backend.entity.Security;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface SecurityRepository extends JpaRepository<Security, UUID> {

  Optional<Security> findByIsin(String isin);

  /** #273: the securities of {@code isins}, in one query however many positions a statement has. */
  List<Security> findByIsinIn(Collection<String> isins);

  Optional<Security> findBySyntheticKey(String syntheticKey);

  /**
   * #779: those of {@code ids} whose denomination currency is only the one a statement quoted the
   * position in, which need not be the security's own.
   */
  @Query(
      "SELECT p.securityId FROM SecurityFieldProvenance p WHERE p.securityId IN :ids"
          + " AND p.fieldName = 'denominationCurrency' AND p.confidence = 'DERIVED'")
  Set<UUID> findIdsWithDerivedCurrency(@Param("ids") Collection<UUID> ids);

  /** Locks the row, so that two members completing it take turns (see {@link #complete}). */
  @Query(value = "SELECT id FROM security WHERE id = :id FOR NO KEY UPDATE", nativeQuery = true)
  UUID lock(@Param("id") UUID id);

  /** #779: sets the values given on a record an import added; {@code null} keeps the stored one. */
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query(
      value =
          "UPDATE security SET display_name = COALESCE(:displayName, display_name),"
              + " legal_name = COALESCE(:legalName, legal_name),"
              + " instrument_type = COALESCE(:instrumentType, instrument_type),"
              + " security_country = COALESCE(:securityCountry, security_country),"
              + " issuer_country = COALESCE(:issuerCountry, issuer_country),"
              + " denomination_currency = COALESCE(:currency, denomination_currency)"
              + " WHERE id = :id",
      nativeQuery = true)
  void complete(
      @Param("id") UUID id,
      @Param("legalName") String legalName,
      @Param("displayName") String displayName,
      @Param("instrumentType") String instrumentType,
      @Param("securityCountry") String securityCountry,
      @Param("issuerCountry") String issuerCountry,
      @Param("currency") String currency);

  /**
   * Inserts the row unless one with the same ISIN (or, for an idempotent no-ISIN request, the same
   * synthetic key) already exists, returning the number of rows written (1 or 0). {@code ON
   * CONFLICT DO NOTHING} rather than catching a unique violation: in PostgreSQL a violation aborts
   * the whole transaction, and two workspaces buying the same new ISIN at the same moment is
   * exactly the case this exists for - the loser blocks on the winner's uncommitted row, then
   * simply gets 0 and reads the winner's record.
   */
  @Modifying
  @Query(
      value =
          "INSERT INTO security (id, isin, synthetic_key, legal_name, display_name,"
              + " instrument_type, security_country, issuer_country, denomination_currency)"
              + " VALUES (:id, :isin, :syntheticKey, :legalName, :displayName, :instrumentType,"
              + " :securityCountry, :issuerCountry, :currency)"
              + " ON CONFLICT DO NOTHING",
      nativeQuery = true)
  int insertIfAbsent(
      @Param("id") UUID id,
      @Param("isin") String isin,
      @Param("syntheticKey") String syntheticKey,
      @Param("legalName") String legalName,
      @Param("displayName") String displayName,
      @Param("instrumentType") String instrumentType,
      @Param("securityCountry") String securityCountry,
      @Param("issuerCountry") String issuerCountry,
      @Param("currency") String currency);
}
