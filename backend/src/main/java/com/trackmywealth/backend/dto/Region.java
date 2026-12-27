package com.trackmywealth.backend.dto;

import java.util.HashMap;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * The region of the allocation by region (US-15-13, #696): a fixed grouping of the ISO 3166-1
 * countries, close to the United Nations' M49 regions. Mexico, Central America and the Caribbean
 * belong to Latin America; western Asia (Turkey and the Caucasus included) and Africa are one
 * region; central and southern Asia belong to Asia-Pacific.
 */
public enum Region {
  EUROPE(
      "AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT"
          + " LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK"),
  NORTH_AMERICA("BM CA GL PM US"),
  LATIN_AMERICA(
      "AG AI AR AW BB BL BO BQ BR BS BZ CL CO CR CU CW DM DO EC FK GD GF GP GT GY HN HT JM KN KY LC"
          + " MF MQ MS MX NI PA PE PR PY SR SV SX TC TT UY VC VE VG VI"),
  ASIA_PACIFIC(
      "AF AS AU BD BN BT CC CK CN CX FJ FM GU HK ID IN JP KG KH KI KP KR KZ LA LK MH MM MN MO MP MV"
          + " MY NC NF NP NR NU NZ PF PG PH PK PN PW SB SG TH TJ TK TL TM TO TV TW UM UZ VN VU WF"
          + " WS"),
  MIDDLE_EAST_AFRICA(
      "AE AM AO AZ BF BH BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GE GH GM GN GQ GW IL IQ IR"
          + " JO KE KM KW LB LR LS LY MA MG ML MR MU MW MZ NA NE NG OM PS QA RE RW SA SC SD SH SL"
          + " SN SO SS ST SY SZ TD TG TN TR TZ UG YE YT ZA ZM ZW"),
  /** No country, or one of no region, such as Antarctica. */
  UNKNOWN("");

  private static final Map<String, Region> BY_COUNTRY = byCountry();

  private final String countries;

  Region(String countries) {
    this.countries = countries;
  }

  /** The region of an ISO 3166-1 alpha-2 {@code country}; {@link #UNKNOWN} when it has none. */
  public static Region of(@Nullable String country) {
    return country == null ? UNKNOWN : BY_COUNTRY.getOrDefault(country, UNKNOWN);
  }

  private static Map<String, Region> byCountry() {
    Map<String, Region> regions = new HashMap<>();
    for (Region region : values()) {
      if (region != UNKNOWN) {
        for (String country : region.countries.split(" ")) {
          regions.put(country, region);
        }
      }
    }
    return Map.copyOf(regions);
  }
}
