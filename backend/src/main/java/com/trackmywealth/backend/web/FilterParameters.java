package com.trackmywealth.backend.web;

import com.trackmywealth.backend.error.ApiException;
import com.trackmywealth.backend.error.ProblemCode;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Arrays;

/** Checks on a list's filter parameters that their bound values no longer allow. */
public final class FilterParameters {

  private FilterParameters() {}

  /**
   * 400 when {@code filter} was sent blank. Spring binds a blank value to null or an empty list,
   * exactly as if the filter was not sent: the caller would get the whole list and take it for the
   * filtered one. Only the request still tells.
   */
  public static void requireNotBlank(HttpServletRequest request, String filter) {
    String[] values = request.getParameterValues(filter);
    if (values != null && Arrays.stream(values).anyMatch(String::isBlank)) {
      throw new ApiException(
          ProblemCode.VALIDATION_FAILED, "%s must not be blank.".formatted(filter));
    }
  }
}
