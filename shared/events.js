export const EVENTS = {
  IMAGE_UPLOADED: "ImageUploaded",
  IMAGE_PROCESSING_STARTED: "ImageProcessingStarted",
  IMAGE_PROCESSED: "ImageProcessed",
  PROCESSING_ERROR: "ProcessingError",
};

export const EXCHANGES = {
  EVENTS: "pixpro.events",
};

export const ROUTING_KEYS = {
  IMAGE_UPLOADED: "image.uploaded",
  IMAGE_PROCESSING_STARTED: "image.processing.started",
  IMAGE_PROCESSED: "image.processed",
  PROCESSING_ERROR: "image.failed",
};

export const QUEUES = {
  IMAGE_PROCESS: "pixpro.image.process",
  IMAGE_PROCESSED: "pixpro.image.processed",
  NOTIFICATIONS: "pixpro.notifications",
  IMAGE_STATUS_UPDATES: "pixpro.websocket.image-status",
};
