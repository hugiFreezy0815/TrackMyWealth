package com.trackmywealth.backend.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.trackmywealth.backend.error.ApiException;
import com.trackmywealth.backend.error.ExistingResourceConflictException;
import com.trackmywealth.backend.error.ProblemCode;
import java.io.IOException;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.context.support.ResourceBundleMessageSource;
import org.springframework.core.MethodParameter;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotWritableException;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.validation.ObjectError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.ServletWebRequest;

/**
 * Exercises exception translation without a database, with a standalone MVC check for response
 * rendering. This is what verifies the {@code account_currency_immutable}/generic-fallback {@link
 * DataIntegrityViolationException} branches and the {@link OptimisticLockingFailureException}
 * branch - {@code AccountControllerTest} only exercises the {@code account_type_immutable} and
 * {@code account_currency_immutable} branches end-to-end (a genuine concurrent-write race and an
 * arbitrary other constraint violation aren't practical to force deterministically over HTTP).
 * {@code custom_asset_valuation_currency_mismatch} (V26) is this branch's other case: {@code
 * CustomAssetValuationControllerTest} exercises the trigger itself, via direct JDBC (since {@code
 * CustomAssetValuationService} derives currency itself, no request the service builds can trigger
 * it any more) - but not this translation, so this unit test is that branch's only coverage of the
 * 409/FR-ACC-002 mapping.
 */
class GlobalExceptionHandlerTest {

  private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

  @Test
  void directProblemDetailIncludesTheRequestPath() throws Exception {
    MockMvcBuilders.standaloneSetup(new DeniedProbeController())
        .setControllerAdvice(handler)
        .build()
        .perform(get("/denied-probe"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.instance").value("/denied-probe"));
  }

  @Test
  void accountTypeImmutableViolationIsTranslatedToAConflictNamingFrAcc005() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: account_type_immutable: account 1 account_type cannot change from CASH to"
                    + " SAVINGS (FR-ACC-005/G5)"));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("FR-ACC-005/G5");
  }

  @Test
  void accountCurrencyImmutableViolationIsTranslatedToAConflictNamingFrAcc002() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: account_currency_immutable: account 1 native_currency cannot change from"
                    + " CHF to EUR (FR-ACC-002)"));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("FR-ACC-002");
  }

  @Test
  void aRacingDuplicateAccountIdentifierIsTheServicesOwnConflict() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint"
                    + " \"uq_account_workspace_identifier_hash\""));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.ACCOUNT_IDENTIFIER_IN_USE.name());
  }

  @Test
  void aRacingDuplicateContractIdentifierIsTheServicesOwnConflictToo() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint"
                    + " \"uq_account_workspace_contract_identifier\""));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.ACCOUNT_IDENTIFIER_IN_USE.name());
  }

  // #325 follow-up: a pocket belongs to one account (V101's unique index).
  @Test
  void aSecondLinkOfOnePocketIsTheServicesOwnConflict() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint"
                    + " \"uq_account_savings_pocket\""));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.SAVINGS_POCKET_IN_USE.name());
  }

  @Test
  void aRacingDuplicateCategoryCodeIsTranslatedToAConflictTellingTheCallerToRetry() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint"
                    + " \"uq_category_workspace_code\""));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("category").contains("Retry");
  }

  @Test
  void aRacingFirstCategoryCustomisationIsTranslatedToARetryableConflict() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint "
                    + "uq_workspace_category_override"));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("category").contains("Retry");
    assertThat(problem.getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.RETRY.name());
    assertThat(problem.getDetail()).doesNotContain("uq_workspace_category_override");
  }

  @Test
  void aRacingDuplicateExternalIdIsTranslatedToAConflictTellingTheCallerToRetry() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint"
                    + " \"uq_transaction_external_id\""));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("externalId").contains("Retry");
  }

  @Test
  void customAssetValuationCurrencyMismatchIsTranslatedToAConflictNamingFrAcc002() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: custom_asset_valuation_currency_mismatch: account 1 native_currency is CHF"
                    + " but a valuation in EUR was attempted (FR-ACC-002)"));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("FR-ACC-002");
  }

  @Test
  void aRacingFirstOpeningBalanceIsTranslatedToARetryableConflict() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint"
                    + " \"uq_account_snapshot_opening_balance\""));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("opening balance").contains("Retry");
    assertThat(problem.getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.RETRY.name());
    assertThat(problem.getDetail()).doesNotContain("uq_account_snapshot_opening_balance");
  }

  @Test
  void aRacingDuplicateSnapshotIsTranslatedToAConflictTellingTheCallerToRetry() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint"
                    + " \"account_snapshot_account_id_snapshot_date_source_key\""));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("already exists");
  }

  @Test
  void aSnapshotCurrencyMismatchIsTranslatedToAConflictNamingFrAcc002() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: account_snapshot_currency_mismatch: account 1 native_currency is CHF but a"
                    + " snapshot in EUR was attempted (FR-ACC-002)"));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).contains("FR-ACC-002");
  }

  @Test
  void anExistingResourceConflictNamesTheExistingId() {
    UUID existing = UUID.randomUUID();

    ProblemDetail problem =
        handler.handleExistingResourceConflict(
            new ExistingResourceConflictException(
                "Already there.", "existingSnapshotId", existing));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).isEqualTo("Already there.");
    assertThat(problem.getProperties()).containsEntry("existingSnapshotId", existing);
  }

  @Test
  void anUnrecognizedIntegrityViolationStillGetsACleanConflictNotTheRawDbMessage() {
    ProblemDetail problem =
        handler.handleDataIntegrityViolation(
            violationWithRootMessage(
                "ERROR: duplicate key value violates unique constraint \"some_internal_index\""));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getDetail()).doesNotContain("some_internal_index");
  }

  @Test
  void anOptimisticLockingFailureUnderIfMatchIsTheSamePreconditionConflict() {
    MockHttpServletRequest request = new MockHttpServletRequest();
    request.addHeader(HttpHeaders.IF_MATCH, "\"3\"");

    ProblemDetail problem =
        handler.handleOptimisticLockingFailure(
            new OptimisticLockingFailureException("Row was updated or deleted by another"),
            new ServletWebRequest(request));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.PRECONDITION_FAILED.value());
    assertThat(problem.getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.VERSION_CONFLICT.name());
    assertThat(problem.getDetail()).contains("Reload");
  }

  // RFC 9110: 412 means a precondition the client sent failed; without If-Match there was none.
  @Test
  void anOptimisticLockingFailureWithoutIfMatchStaysAConflict() {
    ProblemDetail problem =
        handler.handleOptimisticLockingFailure(
            new OptimisticLockingFailureException("Row was updated or deleted by another"),
            new ServletWebRequest(new MockHttpServletRequest()));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
    assertThat(problem.getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.VERSION_CONFLICT.name());
  }

  // --- EPIC-29 (#149): stable codes and no leaks ------------------------------------------------

  @Test
  void aConflictCarriesTheCodeAClientBranchesOn() {
    assertThat(
            handler
                .handleDataIntegrityViolation(
                    violationWithRootMessage(
                        "ERROR: duplicate key value violates unique constraint"
                            + " \"uq_transaction_external_id\""))
                .getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.RETRY.name());
    assertThat(
            handler
                .handleDataIntegrityViolation(
                    violationWithRootMessage("ERROR: account_type_immutable: ..."))
                .getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.IMMUTABLE_FIELD.name());
    assertThat(
            handler
                .handleOptimisticLockingFailure(
                    new ObjectOptimisticLockingFailureException(Object.class, "id"),
                    new ServletWebRequest(new MockHttpServletRequest()))
                .getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.VERSION_CONFLICT.name());
    assertThat(
            handler
                .handleDataIntegrityViolation(violationWithRootMessage("ERROR: something else"))
                .getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.CONFLICT.name());
  }

  @Test
  void anUnexpectedErrorSaysNothingAboutItsCause() {
    ProblemDetail problem =
        handler.handleUnexpected(
            new IllegalStateException("SELECT * FROM app_user WHERE password_hash = 'secret'"));

    assertThat(problem.getStatus()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR.value());
    assertThat(problem.getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.INTERNAL.name());
    assertThat(problem.getDetail())
        .doesNotContain("SELECT")
        .doesNotContain("secret")
        .doesNotContain("IllegalStateException");
  }

  @Test
  void methodNotAllowedIsARequestErrorNotNotFound() {
    assertThat(ProblemCode.forStatus(HttpStatus.METHOD_NOT_ALLOWED))
        .isEqualTo(ProblemCode.VALIDATION_FAILED)
        .isNotEqualTo(ProblemCode.NOT_FOUND);
  }

  @Test
  void aCodedExceptionKeepsItsOwnCode() {
    ApiException archived =
        new ApiException(HttpStatus.CONFLICT, ProblemCode.ACCOUNT_ARCHIVED, "Archived.");

    assertThat(ProblemDetails.decorate(archived.getBody()).getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.ACCOUNT_ARCHIVED.name());
    assertThat(archived.getBody().getDetail()).isEqualTo("Archived.");
  }

  // US-29-04 (#374): a code outside the registry never reaches a client; the status's class-level
  // code does, so the contract's ApiProblem.code enum stays true.
  @Test
  void anUnregisteredCodeIsReplacedByTheClassLevelCode() {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Raw.");
    problem.setProperty(ProblemCode.PROPERTY, "SOMETHING_UNREGISTERED");

    assertThat(ProblemDetails.decorate(problem).getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.CONFLICT.name());

    ProblemDetail notAString = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "Raw.");
    notAString.setProperty(ProblemCode.PROPERTY, 42);
    assertThat(ProblemDetails.decorate(notAString).getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.NOT_FOUND.name());
  }

  @Test
  void aProblemWithoutACodeGetsTheClassLevelCode() {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT, "Rule.");

    assertThat(ProblemDetails.decorate(problem).getProperties())
        .containsEntry(ProblemCode.PROPERTY, ProblemCode.UNPROCESSABLE.name());
  }

  private DataIntegrityViolationException violationWithRootMessage(String rootMessage) {
    return new DataIntegrityViolationException(
        "could not execute statement", new RuntimeException(rootMessage));
  }

  // #197: a client that went away mid-response is not answered with a 500 or logged as an error.
  // ClientDisconnectIntegrationTest shows the same through a real DispatcherServlet.
  @Test
  void aClientThatDisconnectedGetsNoErrorResponse() {
    assertThat(handler.handleUnexpected(new IOException("Broken pipe"))).isNull();
    assertThat(handler.handleUnexpected(new IllegalStateException("boom")).getStatus())
        .isEqualTo(500);
  }

  @Test
  void aClientThatDisconnectedWhileTheBodyWasWrittenGetsNoErrorResponse() {
    HttpMessageNotWritableException disconnected =
        new HttpMessageNotWritableException(
            "Could not write JSON", new IOException("Connection reset by peer"));

    assertThat(notWritable(disconnected)).isNull();
  }

  @Test
  void aBodyThatCannotBeWrittenForAnyOtherReasonIsStillA500() {
    HttpMessageNotWritableException broken =
        new HttpMessageNotWritableException(
            "Could not write JSON", new IllegalStateException("no serializer"));

    assertThat(notWritable(broken).getStatusCode().value()).isEqualTo(500);
  }

  // #153: a field or global error without a message of its own still gets one - "is invalid" - in
  // the request's language, like every other message and the detail around it.
  @Test
  void anErrorWithoutAMessageGetsTheLocalizedFallback() throws Exception {
    ResourceBundleMessageSource messages = new ResourceBundleMessageSource();
    messages.setBasename("messages");
    messages.setDefaultEncoding("UTF-8");
    messages.setFallbackToSystemLocale(false);
    GlobalExceptionHandler localized = new GlobalExceptionHandler();
    localized.setMessageSource(messages);
    BeanPropertyBindingResult result = new BeanPropertyBindingResult(new Object(), "request");
    result.addError(new FieldError("request", "amount", null, false, null, null, null));
    result.addError(new ObjectError("request", null, null, null));
    MethodArgumentNotValidException invalid =
        new MethodArgumentNotValidException(
            new MethodParameter(Object.class.getMethod("equals", Object.class), 0), result);

    try {
      LocaleContextHolder.setLocale(Locale.GERMAN);
      assertThat(String.valueOf(notValid(localized, invalid).getBody()))
          .contains("Die Anfrage ist ungültig.")
          .contains("message=ist ungültig")
          .doesNotContain("is invalid");

      LocaleContextHolder.setLocale(Locale.ENGLISH);
      assertThat(String.valueOf(notValid(localized, invalid).getBody()))
          .contains("The request is invalid.")
          .contains("message=is invalid");
    } finally {
      LocaleContextHolder.resetLocaleContext();
    }
  }

  private static ResponseEntity<Object> notValid(
      GlobalExceptionHandler localized, MethodArgumentNotValidException ex) {
    return localized.handleMethodArgumentNotValid(
        ex,
        new HttpHeaders(),
        HttpStatus.BAD_REQUEST,
        new ServletWebRequest(new MockHttpServletRequest()));
  }

  private ResponseEntity<Object> notWritable(HttpMessageNotWritableException ex) {
    return handler.handleHttpMessageNotWritable(
        ex,
        new HttpHeaders(),
        HttpStatus.INTERNAL_SERVER_ERROR,
        new ServletWebRequest(new MockHttpServletRequest()));
  }

  @RestController
  private static class DeniedProbeController {

    @GetMapping("/denied-probe")
    void deny() {
      throw new AccessDeniedException("Probe access denied");
    }
  }
}
