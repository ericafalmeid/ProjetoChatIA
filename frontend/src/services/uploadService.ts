const API_URL = import.meta.env.VITE_API_URL || "https://localhost:3001";

export type ProcessingPreset =
  | "enhance"
  | "remove-bg"
  | "anime-style"
  | "upscale";

export type ProcessingModel = "gemini-flash" | "gemini-pro";

export type ProcessingOptions = {
  preset: ProcessingPreset;
  model: ProcessingModel;
  quality: number;
  creativity: number;
};

export type UploadEvent = {
  eventId: string;
  eventType: string;
  version: string;
  occurredAt: string;
  data: {
    imageId: string;
    projectId: string;
    userId: string;
    fileName: string;
    storedFileName: string;
    mimeType: string;
    fileSize: number;
    imageUrl: string;
    status: string;
    processingPreset: ProcessingPreset;
    processingModel: ProcessingModel;
    processingOptions: ProcessingOptions;
  };
};

export type UploadedImage = {
  message: string;
  imageId: string;
  status: string;
  originalUrl: string;
  processingPreset: ProcessingPreset;
  processingModel: ProcessingModel;
  processingOptions: ProcessingOptions;
  traceId?: string;
  correlationId?: string;
  event: UploadEvent;
};

export type UploadImagesResponse = {
  message: string;
  total: number;
  processingOptions: ProcessingOptions;
  images: UploadedImage[];
  events: UploadEvent[];
  traceId?: string;
  correlationId?: string;
};

export async function uploadImages(
  images: File[],
  projectId: string,
  token: string | null,
  processingOptions: ProcessingOptions,
): Promise<UploadImagesResponse> {
  if (!token) {
    throw new Error("You must be authenticated to upload images.");
  }

  if (images.length === 0) {
    throw new Error("Please select at least one image before saving.");
  }

  const formData = new FormData();

  images.forEach((image) => {
    formData.append("images", image);
  });

  formData.append("projectId", projectId);
  formData.append("processingPreset", processingOptions.preset);
  formData.append("processingModel", processingOptions.model);
  formData.append("quality", String(processingOptions.quality));
  formData.append("creativity", String(processingOptions.creativity));

  const response = await fetch(`${API_URL}/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || data.error || "Erro ao enviar imagens.");
  }

  return data;
}
