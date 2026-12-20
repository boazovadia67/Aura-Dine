// Restaurant photos in the private Neon Object Storage bucket declared in neon.ts.
// Credentials, endpoint and region come from the AWS_* variables.
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const BUCKET = "uploads";
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const KEY = /^restaurants\/[a-z0-9]+\/[a-f0-9-]{36}\.(jpg|png|webp)$/;

let client: S3Client | undefined;
const s3 = () => (client ??= new S3Client({ forcePathStyle: true }));

/** Detects the image type from the file's first bytes, never from the client's claim. */
export function sniffImage(b: Uint8Array): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", type: "image/png" };
  const ascii = (from: number) => String.fromCharCode(...b.slice(from, from + 4));
  if (ascii(0) === "RIFF" && ascii(8) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

/** Stores a new photo under a fresh key and returns the URL to save on the restaurant. */
export async function putRestaurantPhoto(restaurantId: string, bytes: Uint8Array): Promise<string | null> {
  const kind = sniffImage(bytes);
  if (!kind || bytes.length > MAX_PHOTO_BYTES) return null;
  const key = `restaurants/${restaurantId}/${randomUUID()}.${kind.ext}`;
  await s3().send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: bytes, ContentType: kind.type }));
  return `/media/${key}`;
}

export async function getPhoto(key: string): Promise<{ body: ReadableStream; type: string } | null> {
  if (!KEY.test(key)) return null;
  try {
    const res = await s3().send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
    return { body: res.Body!.transformToWebStream(), type: res.ContentType ?? "application/octet-stream" };
  } catch (e) {
    if ((e as Error).name === "NoSuchKey") return null;
    throw e;
  }
}

/** Removes a replaced upload. Seed photos under /restaurants are left alone. */
export async function deletePhotoByUrl(url: string) {
  const key = url.startsWith("/media/") ? url.slice("/media/".length) : "";
  if (KEY.test(key)) await s3().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}
