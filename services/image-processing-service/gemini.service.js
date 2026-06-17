import { createHash } from "crypto";

const presetPrompts = {
  enhance:
    "Using the provided image, create a clearly improved edited version. Increase sharpness, lighting, color balance, contrast and professional quality. The result must be visibly different from the input while preserving the same subject and composition. Return only the edited image.",
  "remove-bg":
    "Using the provided image, remove the entire background and return the main subject only. The output must have a transparent PNG background. Do not return the original image. Do not use white, gray, black, studio, blurred or colored background. Keep the subject edges accurate.",
  "anime-style":
    "Using the provided image, transform the main subject into a polished anime illustration. Keep the subject recognizable, but make the visual style clearly anime with clean lines, stylized shading, expressive colors and illustration quality. Do not return the original photo.",
  upscale:
    "Using the provided image, create a visibly upscaled and enhanced version. Improve resolution, edges, details, sharpness and clarity. The result must look cleaner and higher quality than the input. Do not return the original image.",
};

const fallbackPreset = "enhance";

const fallbackProcessingOptions = {
  model: "gemini-flash",
  quality: 80,
  creativity: 30,
};

const modelResolvers = {
  "gemini-flash": () =>
    process.env.GEMINI_FLASH_MODEL ||
    process.env.GEMINI_MODEL ||
    "gemini-3.1-flash-image",
  "gemini-pro": () => process.env.GEMINI_PRO_MODEL || "gemini-3-pro-image",
};

function clampNumber(value, fallback, min, max) {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return fallback;
  }

  return Math.min(Math.max(parsedValue, min), max);
}

function createBufferHash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function normalizeModelAlias(modelAlias) {
  if (Object.prototype.hasOwnProperty.call(modelResolvers, modelAlias)) {
    return modelAlias;
  }

  return fallbackProcessingOptions.model;
}

export function normalizeProcessingPreset(preset) {
  if (preset && Object.prototype.hasOwnProperty.call(presetPrompts, preset)) {
    return preset;
  }

  return fallbackPreset;
}

export function normalizeProcessingOptions(processingOptions = {}) {
  const model = normalizeModelAlias(
    processingOptions.model || fallbackProcessingOptions.model,
  );

  return {
    model,
    quality: clampNumber(
      processingOptions.quality,
      fallbackProcessingOptions.quality,
      1,
      100,
    ),
    creativity: clampNumber(
      processingOptions.creativity,
      fallbackProcessingOptions.creativity,
      0,
      100,
    ),
  };
}

function resolveModel(modelAlias) {
  const normalizedModelAlias = normalizeModelAlias(modelAlias);

  return {
    alias: normalizedModelAlias,
    model: modelResolvers[normalizedModelAlias](),
  };
}

function buildPrompt(selectedPreset, processingOptions) {
  const qualityInstruction = `Apply processing quality ${processingOptions.quality}/100.`;
  const creativityInstruction = `Apply creativity ${processingOptions.creativity}/100.`;
  const strictInstruction =
    "Important: return a new edited image. Do not return the original uploaded image unchanged.";

  return `${presetPrompts[selectedPreset]}

${qualityInstruction}
${creativityInstruction}
${strictInstruction}`;
}

function extractGeminiErrorMessage(data) {
  return data?.error?.message || "Erro ao processar imagem com Gemini.";
}

function extractImagePart(parts) {
  return parts.find((part) => part.inlineData?.data || part.inline_data?.data);
}

function extractText(parts) {
  return parts
    .filter((part) => part.text)
    .map((part) => part.text)
    .join("\n")
    .trim();
}

export async function processImageWithGemini({
  imageBuffer,
  mimeType,
  preset,
  processingOptions,
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  const selectedPreset = normalizeProcessingPreset(preset);
  const normalizedOptions = normalizeProcessingOptions(processingOptions);
  const selectedModel = resolveModel(normalizedOptions.model);

  if (!apiKey || apiKey === "sua_chave_aqui") {
    throw new Error("GEMINI_API_KEY não foi configurada.");
  }

  if (!selectedModel.model.includes("image")) {
    throw new Error(
      `Modelo Gemini inválido para edição de imagem: ${selectedModel.model}.`,
    );
  }

  const base64Image = imageBuffer.toString("base64");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models/${selectedModel.model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: buildPrompt(selectedPreset, normalizedOptions),
              },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Image,
                },
              },
            ],
          },
        ],
      }),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(extractGeminiErrorMessage(data));
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = extractImagePart(parts);
  const text = extractText(parts);

  if (!imagePart) {
    throw new Error(
      text || "A Gemini API respondeu, mas não retornou uma imagem processada.",
    );
  }

  const inlineData = imagePart.inlineData || imagePart.inline_data;
  const processedBuffer = Buffer.from(inlineData.data, "base64");

  if (createBufferHash(processedBuffer) === createBufferHash(imageBuffer)) {
    throw new Error("A Gemini retornou a imagem original sem alteração.");
  }

  return {
    buffer: processedBuffer,
    mimeType: inlineData.mimeType || inlineData.mime_type || "image/png",
    model: selectedModel.model,
    modelAlias: selectedModel.alias,
    preset: selectedPreset,
    quality: normalizedOptions.quality,
    creativity: normalizedOptions.creativity,
    text,
    fallback: false,
  };
}
