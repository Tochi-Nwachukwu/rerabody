import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import type { StorageDriver } from "./types";

export type S3Config = {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicBaseUrl: string;
  /** Neon Object Storage only accepts path-style requests (endpoint/bucket/key). */
  forcePathStyle?: boolean;
};

/** Uploads are cached for a year: every upload gets a new key, so an object never changes. */
const CACHE_CONTROL = "public, max-age=31536000, immutable";

/**
 * Any S3-compatible store (Neon Object Storage, Cloudflare R2). The browser uploads straight
 * to the store with a presigned PUT; reads are served from the public base URL.
 */
export function createS3Storage(config: S3Config): StorageDriver {
  const client = new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    forcePathStyle: config.forcePathStyle ?? false,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
  });
  const base = config.publicBaseUrl.replace(/\/$/, "");

  return {
    async presignPut({ key, contentType, contentLength }) {
      // Content type, length and cache header are part of the signature, so the client cannot change them.
      const command = new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: contentLength,
        CacheControl: CACHE_CONTROL,
      });
      const url = await getSignedUrl(client, command, {
        expiresIn: 300,
        signableHeaders: new Set(["content-type", "content-length", "cache-control"]),
      });
      return {
        url,
        method: "PUT",
        headers: { "Content-Type": contentType, "Cache-Control": CACHE_CONTROL },
      };
    },
    async head(key) {
      try {
        const res = await client.send(new HeadObjectCommand({ Bucket: config.bucket, Key: key }));
        return { contentLength: res.ContentLength ?? 0, contentType: res.ContentType ?? null };
      } catch (error) {
        if ((error as { name?: string }).name === "NotFound") return null;
        throw error;
      }
    },
    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
    },
    publicUrl(key) {
      return `${base}/${key}`;
    },
  };
}
