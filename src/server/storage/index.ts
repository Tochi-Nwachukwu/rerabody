import "server-only";

import { env } from "@/env";

import { createLocalStorage } from "./local";
import { createS3Storage } from "./s3";
import type { StorageDriver } from "./types";

let driver: StorageDriver | undefined;

function createStorage(): StorageDriver {
  switch (env.STORAGE_DRIVER) {
    case "local":
      return createLocalStorage(env.BETTER_AUTH_SECRET);
    case "r2":
      return createS3Storage({
        endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        region: "auto",
        accessKeyId: env.R2_ACCESS_KEY_ID!,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
        bucket: env.R2_BUCKET!,
        publicBaseUrl: env.NEXT_PUBLIC_MEDIA_URL,
      });
    case "neon":
      return createS3Storage({
        endpoint: env.AWS_ENDPOINT_URL_S3!,
        region: env.AWS_REGION!,
        accessKeyId: env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
        bucket: env.STORAGE_BUCKET,
        publicBaseUrl: env.NEXT_PUBLIC_MEDIA_URL,
        forcePathStyle: true,
      });
  }
}

export function getStorage(): StorageDriver {
  driver ??= createStorage();
  return driver;
}

export type { StorageDriver };
