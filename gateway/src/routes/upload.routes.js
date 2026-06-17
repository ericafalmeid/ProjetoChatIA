import express from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";

import { EVENTS, ROUTING_KEYS } from "../../../shared/events.js";
import { publishEvent } from "../../../shared/eventBus.service.js";
import { createPendingImage } from "../../../shared/image.repository.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  uploadBufferToMinio,
  getPresignedUrl,
} from "../../services/minioStorage.service.js";
import { logger } from "../../../shared/logger.js";
import {
  appErrorsTotal,
  externalDependencyDurationSeconds,
  startTimer,
} from "../../../shared/metrics.js";
import { getCurrentTraceContext } from "../../../shared/trace-context.js";

const router = express.Router();

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const allowedPresets = ["enhance", "remove-bg", "anime-style", "upscale"];
const allowedModels = ["gemini-flash", "gemini-pro"];
const maxImagesPerUpload = 10;

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(new Error("Formato inválido. Envie JPEG, PNG ou WEBP."));
    }

    return callback(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: maxImagesPerUpload,
  },
});

function uploadMultipleImages(req, res, next) {
  upload.fields([
    { name: "images", maxCount: maxImagesPerUpload },
    { name: "image", maxCount: 1 },
  ])(req, res, (error) => {
    if (error) {
      appErrorsTotal.inc({
        component: "gateway-upload",
        operation: "validate-files",
        error_code: "UPLOAD_VALIDATION_FAILED",
      });

      logger.warn("upload_validation_failed", {
        component: "gateway-upload",
        operation: "validate-files",
        errorMessage: error.message || "Erro ao enviar imagens.",
      });

      return res.status(400).json({
        message: error.message || "Erro ao enviar imagens.",
      });
    }

    return next();
  });
}

function getUploadedFiles(req) {
  const filesByField = req.files || {};

  return [...(filesByField.images || []), ...(filesByField.image || [])];
}

function getProcessingPreset(value) {
  if (allowedPresets.includes(value)) {
    return value;
  }

  return "enhance";
}

function getProcessingModel(value) {
  if (allowedModels.includes(value)) {
    return value;
  }

  return "gemini-flash";
}

function getNumberInRange(value, fallback, min, max) {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return fallback;
  }

  return Math.min(Math.max(parsedValue, min), max);
}

function getProcessingOptions(body) {
  return {
    preset: getProcessingPreset(body.processingPreset),
    model: getProcessingModel(body.processingModel),
    quality: getNumberInRange(body.quality, 80, 1, 100),
    creativity: getNumberInRange(body.creativity, 30, 0, 100),
  };
}

async function processUploadedFile({
  file,
  projectId,
  userId,
  processingOptions,
  traceContext,
}) {
  const imageId = randomUUID();
  const extension = path.extname(file.originalname) || ".jpg";
  const storedFileName = `projects/${projectId}/${imageId}${extension}`;
  const stopMinioTimer = startTimer();

  await uploadBufferToMinio({
    objectName: storedFileName,
    buffer: file.buffer,
    mimeType: file.mimetype,
  });

  const originalPresignedUrl = await getPresignedUrl(storedFileName);

  externalDependencyDurationSeconds.observe(
    {
      dependency: "minio",
      operation: "upload-original-image",
      status: "success",
    },
    stopMinioTimer(),
  );

  const image = await createPendingImage({
    imageId,
    projectId,
    userId,
    fileName: file.originalname,
    storedFileName,
    mimeType: file.mimetype,
    fileSize: file.size,
    originalUrl: storedFileName,
    metadata: {
      storage: "minio",
      processing: processingOptions,
      traceId: traceContext?.traceId,
      correlationId: traceContext?.correlationId,
    },
  });

  const imageUploadedEvent = {
    eventId: randomUUID(),
    eventType: EVENTS.IMAGE_UPLOADED,
    version: "1.0",
    occurredAt: new Date().toISOString(),
    data: {
      imageId: image.id,
      projectId: image.project_id,
      userId: image.user_id,
      fileName: image.file_name,
      storedFileName: image.stored_file_name,
      mimeType: image.mime_type,
      fileSize: image.file_size,
      imageUrl: originalPresignedUrl,
      status: image.status,
      processingPreset: processingOptions.preset,
      processingModel: processingOptions.model,
      processingOptions,
    },
  };

  publishEvent(ROUTING_KEYS.IMAGE_UPLOADED, imageUploadedEvent);

  logger.info("image_upload_accepted", {
    component: "gateway-upload",
    operation: "upload-image",
    imageId: image.id,
    projectId: image.project_id,
    userId: image.user_id,
    fileSize: image.file_size,
    mimeType: image.mime_type,
    processingPreset: processingOptions.preset,
    processingModel: processingOptions.model,
    quality: processingOptions.quality,
    creativity: processingOptions.creativity,
  });

  return {
    message: "Imagem recebida. Processamento iniciado.",
    imageId: image.id,
    status: image.status,
    originalUrl: originalPresignedUrl,
    processingPreset: processingOptions.preset,
    processingModel: processingOptions.model,
    processingOptions,
    traceId: traceContext?.traceId,
    correlationId: traceContext?.correlationId,
    event: imageUploadedEvent,
  };
}

router.post("/", authMiddleware, uploadMultipleImages, async (req, res) => {
  const traceContext = getCurrentTraceContext();

  if (traceContext && req.user?.userId) {
    traceContext.userId = req.user.userId;
  }

  try {
    const files = getUploadedFiles(req);

    if (files.length === 0) {
      appErrorsTotal.inc({
        component: "gateway-upload",
        operation: "receive-files",
        error_code: "IMAGES_NOT_SENT",
      });

      return res.status(400).json({
        message: "Nenhuma imagem foi enviada.",
      });
    }

    if (files.length > maxImagesPerUpload) {
      appErrorsTotal.inc({
        component: "gateway-upload",
        operation: "validate-files",
        error_code: "MAX_IMAGES_EXCEEDED",
      });

      return res.status(400).json({
        message: `Envie no máximo ${maxImagesPerUpload} imagens por vez.`,
      });
    }

    const projectId = req.body.projectId;
    const processingOptions = getProcessingOptions(req.body);

    if (!projectId) {
      appErrorsTotal.inc({
        component: "gateway-upload",
        operation: "validate-project",
        error_code: "PROJECT_ID_REQUIRED",
      });

      return res.status(400).json({
        message: "Project ID is required.",
      });
    }

    const uploadedImages = await Promise.all(
      files.map((file) =>
        processUploadedFile({
          file,
          projectId,
          userId: req.user.userId,
          processingOptions,
          traceContext,
        }),
      ),
    );

    return res.status(202).json({
      message: `${uploadedImages.length} imagem(ns) recebida(s). Processamento iniciado.`,
      total: uploadedImages.length,
      processingOptions,
      images: uploadedImages,
      events: uploadedImages.map((image) => image.event),
      traceId: traceContext?.traceId,
      correlationId: traceContext?.correlationId,
    });
  } catch (error) {
    appErrorsTotal.inc({
      component: "gateway-upload",
      operation: "upload-images",
      error_code: "UPLOAD_FAILED",
    });

    logger.error("image_upload_failed", {
      component: "gateway-upload",
      operation: "upload-images",
      errorMessage: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });

    return res.status(500).json({
      message: "Erro interno ao realizar upload das imagens.",
      traceId: traceContext?.traceId,
      correlationId: traceContext?.correlationId,
    });
  }
});

export default router;
