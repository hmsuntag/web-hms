import { S3Client } from "@aws-sdk/client-s3";

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

export const r2Bucket = process.env.R2_BUCKET_NAME ?? "hms-assets";
export const r2PublicUrl = (process.env.R2_PUBLIC_URL ?? "").replace(/\/+$/, "");

export function getR2Client() {
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Konfigurasi R2 belum lengkap di environment variables.");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export function isR2Configured() {
  return Boolean(accountId && accessKeyId && secretAccessKey && r2PublicUrl);
}
