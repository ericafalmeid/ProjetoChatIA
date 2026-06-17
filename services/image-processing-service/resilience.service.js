import { logger } from "../../shared/logger.js";
import {
  appErrorsTotal,
  externalDependencyDurationSeconds,
  startTimer,
} from "../../shared/metrics.js";

const retryLimit = Number(process.env.IMAGE_PROCESSING_RETRY_LIMIT || 2);
const circuitBreakerFailureLimit = Number(
  process.env.CIRCUIT_BREAKER_FAILURE_LIMIT || 3,
);
const circuitBreakerResetMs = Number(
  process.env.CIRCUIT_BREAKER_RESET_MS || 30000,
);
const fallbackEnabled = process.env.ENABLE_IMAGE_PROCESSING_FALLBACK === "true";

const circuitState = {
  status: "CLOSED",
  failures: 0,
  openedAt: null,
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function canTryExternalProvider() {
  if (circuitState.status === "CLOSED") {
    return true;
  }

  if (!circuitState.openedAt) {
    return true;
  }

  const elapsedMs = Date.now() - circuitState.openedAt;

  if (elapsedMs >= circuitBreakerResetMs) {
    circuitState.status = "HALF_OPEN";
    return true;
  }

  return false;
}

function registerSuccess() {
  circuitState.status = "CLOSED";
  circuitState.failures = 0;
  circuitState.openedAt = null;
}

function registerFailure() {
  circuitState.failures += 1;

  if (circuitState.failures >= circuitBreakerFailureLimit) {
    circuitState.status = "OPEN";
    circuitState.openedAt = Date.now();
  }
}

function createFallbackResult({
  imageBuffer,
  mimeType,
  preset,
  processingOptions,
  reason,
}) {
  return {
    buffer: imageBuffer,
    mimeType,
    model: processingOptions?.model || "local-controlled-degradation",
    modelAlias: processingOptions?.model || "local-controlled-degradation",
    preset,
    quality: processingOptions?.quality,
    creativity: processingOptions?.creativity,
    text: `Fallback controlado aplicado porque o provedor externo falhou: ${reason}`,
    fallback: true,
  };
}

function createProviderError(error) {
  const message =
    error instanceof Error
      ? error.message
      : "Erro desconhecido ao chamar o provedor de IA.";

  return new Error(`Falha real no processamento com IA: ${message}`);
}

export async function processImageWithResilience({
  imageBuffer,
  mimeType,
  preset,
  processingOptions,
  processExternalImage,
}) {
  if (!canTryExternalProvider()) {
    appErrorsTotal.inc({
      component: "image-processing",
      operation: "circuit-breaker",
      error_code: "CIRCUIT_OPEN",
    });

    logger.warn("image_processing_circuit_open", {
      component: "image-processing",
      operation: "circuit-breaker",
      circuitStatus: circuitState.status,
      failures: circuitState.failures,
      fallbackEnabled,
    });

    if (fallbackEnabled) {
      return createFallbackResult({
        imageBuffer,
        mimeType,
        preset,
        processingOptions,
        reason: "circuit breaker aberto",
      });
    }

    throw new Error("Circuit breaker aberto para o provedor de IA.");
  }

  let lastError = null;

  for (let attempt = 1; attempt <= retryLimit + 1; attempt += 1) {
    const stopTimer = startTimer();

    try {
      if (process.env.SIMULATE_GEMINI_NETWORK_ERROR === "true") {
        throw new Error("Erro de rede simulado para validar observabilidade.");
      }

      const result = await processExternalImage({
        imageBuffer,
        mimeType,
        preset,
        processingOptions,
      });

      externalDependencyDurationSeconds.observe(
        {
          dependency: "gemini",
          operation: "process-image",
          status: "success",
        },
        stopTimer(),
      );

      registerSuccess();

      logger.info("image_processing_external_provider_success", {
        component: "image-processing",
        operation: "gemini-call",
        preset,
        model: result.model,
        modelAlias: result.modelAlias,
        quality: result.quality,
        creativity: result.creativity,
        fallback: false,
      });

      return result;
    } catch (error) {
      lastError = error;

      externalDependencyDurationSeconds.observe(
        {
          dependency: "gemini",
          operation: "process-image",
          status: "failed",
        },
        stopTimer(),
      );

      appErrorsTotal.inc({
        component: "image-processing",
        operation: "gemini-call",
        error_code: "GEMINI_CALL_FAILED",
      });

      logger.warn("image_processing_external_attempt_failed", {
        component: "image-processing",
        operation: "gemini-call",
        attempt,
        maxAttempts: retryLimit + 1,
        errorMessage: error instanceof Error ? error.message : "Unknown error",
      });

      if (attempt <= retryLimit) {
        await sleep(500 * attempt);
      }
    }
  }

  registerFailure();

  logger.warn("image_processing_external_provider_failed", {
    component: "image-processing",
    operation: "gemini-call",
    circuitStatus: circuitState.status,
    failures: circuitState.failures,
    fallbackEnabled,
    reason: lastError instanceof Error ? lastError.message : "Unknown error",
  });

  if (fallbackEnabled) {
    return createFallbackResult({
      imageBuffer,
      mimeType,
      preset,
      processingOptions,
      reason: lastError instanceof Error ? lastError.message : "Unknown error",
    });
  }

  throw createProviderError(lastError);
}
