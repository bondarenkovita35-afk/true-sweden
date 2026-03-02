import { fal } from "@fal-ai/client";

export async function uploadToFalStorage(file: File): Promise<string> {
  // fal берет ключ из env: FAL_KEY
  return await fal.storage.upload(file);
}