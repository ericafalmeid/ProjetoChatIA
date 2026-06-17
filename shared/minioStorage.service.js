import * as Minio from "minio";

const bucketName = process.env.MINIO_BUCKET || "pixpro-images";
const minioRegion = process.env.MINIO_REGION || "us-east-1";

const internalMinioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || "minio",
  port: Number(process.env.MINIO_PORT || 9000),
  useSSL: process.env.MINIO_USE_SSL === "true",
  accessKey: process.env.MINIO_ACCESS_KEY || "pixpro",
  secretKey: process.env.MINIO_SECRET_KEY || "pixpro123",
  region: minioRegion,
});

const presignedMinioClient = new Minio.Client({
  endPoint: process.env.MINIO_PRESIGNED_ENDPOINT || "localhost",
  port: Number(process.env.MINIO_PRESIGNED_PORT || 9002),
  useSSL: process.env.MINIO_PRESIGNED_USE_SSL === "true",
  accessKey: process.env.MINIO_ACCESS_KEY || "pixpro",
  secretKey: process.env.MINIO_SECRET_KEY || "pixpro123",
  region: minioRegion,
});

const PRESIGNED_EXPIRY_SECONDS = Number(
  process.env.MINIO_PRESIGNED_EXPIRY_SECONDS || 900,
);

let bucketReady = false;

function isMissingBucketPolicyError(error) {
  const errorCode = error?.code || error?.codeName || error?.name;

  return [
    "NoSuchBucketPolicy",
    "NoSuchBucketPolicyException",
    "NotFound",
  ].includes(errorCode);
}

async function getCurrentBucketPolicy() {
  try {
    return await internalMinioClient.getBucketPolicy(bucketName);
  } catch (error) {
    if (isMissingBucketPolicyError(error)) {
      return "";
    }

    throw error;
  }
}

async function enforcePrivateBucketPolicy() {
  const currentPolicy = await getCurrentBucketPolicy();

  if (!currentPolicy) {
    return;
  }

  await internalMinioClient.setBucketPolicy(bucketName, "");
}

async function ensureBucket() {
  if (bucketReady) {
    return;
  }

  const exists = await internalMinioClient.bucketExists(bucketName);

  if (!exists) {
    await internalMinioClient.makeBucket(bucketName, minioRegion);
  }

  await enforcePrivateBucketPolicy();

  bucketReady = true;
}

function extractObjectName(value) {
  if (!value) {
    return null;
  }

  if (!value.startsWith("http://") && !value.startsWith("https://")) {
    return value;
  }

  try {
    const url = new URL(value);
    const pathParts = url.pathname.split("/").filter(Boolean);
    const bucketIndex = pathParts.indexOf(bucketName);

    if (bucketIndex >= 0) {
      return pathParts.slice(bucketIndex + 1).join("/");
    }

    return pathParts.join("/");
  } catch {
    return value;
  }
}

export async function uploadBufferToMinio({ objectName, buffer, mimeType }) {
  await ensureBucket();

  await internalMinioClient.putObject(
    bucketName,
    objectName,
    buffer,
    buffer.length,
    {
      "Content-Type": mimeType,
    },
  );

  return objectName;
}

export async function getPresignedUrl(objectNameOrUrl) {
  const objectName = extractObjectName(objectNameOrUrl);

  if (!objectName) {
    return null;
  }

  await ensureBucket();

  return presignedMinioClient.presignedGetObject(
    bucketName,
    objectName,
    PRESIGNED_EXPIRY_SECONDS,
  );
}

export { bucketName, PRESIGNED_EXPIRY_SECONDS, enforcePrivateBucketPolicy };
