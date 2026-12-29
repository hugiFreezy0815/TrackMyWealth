package com.trackmywealth.backend.web;

import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.trackmywealth.backend.error.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletRequest;

/** #692, #691: a filter sent blank is refused, one left out or filled is not. */
class FilterParametersTest {

  @ParameterizedTest
  @ValueSource(strings = {"", " "})
  void aBlankValueIsRefusedEvenBesideAFilledOne(String blank) {
    MockHttpServletRequest request = new MockHttpServletRequest();
    request.addParameter("section", "DEPOT", blank);

    assertThatThrownBy(() -> FilterParameters.requireNotBlank(request, "section"))
        .isInstanceOf(ApiException.class)
        .hasMessageContaining("section must not be blank.");
  }

  @Test
  void anAbsentOrFilledFilterPasses() {
    MockHttpServletRequest request = new MockHttpServletRequest();
    request.addParameter("section", "DEPOT");

    assertThatNoException()
        .isThrownBy(
            () -> {
              FilterParameters.requireNotBlank(request, "section");
              FilterParameters.requireNotBlank(request, "transactionType");
            });
  }
}
