import * as Minio from "minio";

const bucketName = process.env.MINIO_BUCKET || "pixpro-images";
const minioRegion = process.env.MINIO_REGION || "us-east-1";

const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || "minio",
  port: Number(process.env.MINIO_PORT || 9000),
  useSSL: process.env.MINIO_USE_SSL === "true",
  accessKey: process.env.MINIO_ACCESS_KEY || "pixpro",
  secretKey: process.env.MINIO_SECRET_KEY || "pixpro123",
  region: minioRegion,
});

let bucketReady = false;

async function ensureBucket() {
  if (bucketReady) {
    return;
  }

  const exists = await minioClient.bucketExists(bucketName);

  if (!exists) {
    await minioClient.makeBucket(bucketName, minioRegion);
  }

  bucketReady = true;
}

function streamToBuffer(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

export async function readObjectFromMinio(objectName) {
  await ensureBucket();

  const objectStream = await minioClient.getObject(bucketName, objectName);

  return streamToBuffer(objectStream);
}

export async function uploadProcessedImageToMinio({
  objectName,
  buffer,
  mimeType,
}) {
  await ensureBucket();

  await minioClient.putObject(bucketName, objectName, buffer, buffer.length, {
    "Content-Type": mimeType,
  });

  return objectName;
}