export function buildImageUrl(fileName) {
  const baseUrl =
    process.env.UPLOADS_BASE_URL || "http://localhost:3001/uploads";

  return `${baseUrl}/${fileName}`;
}
