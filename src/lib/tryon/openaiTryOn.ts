import { saveToPublicUploads } from "./localUpload";
import { ApiError } from "../api/http";

/**
 * OpenAI image edit based try-on (server-side).
 *
 * Uses: POST https://api.openai.com/v1/images/edits
 * Docs: https://platform.openai.com/docs/api-reference/images/createEdit
 *
 * Supports:
 * - single garment: garmentImageUrl
 * - full look (multiple garments): garmentImageUrls (top+bottom+shoes)
 */
export async function runOpenAITryOn(opts: {
  inputImageUrl: string;
  garmentImageUrl?: string;
  garmentImageUrls?: string[];
  mode?: "single" | "look";
}): Promise<{ resultImageUrl: string; providerJobId?: string; costUsd?: number }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new ApiError("openai_key_missing", 500, "OPENAI_API_KEY is missing");

  const model = process.env.TRYON_OPENAI_MODEL || "gpt-image-1";
  const size = process.env.TRYON_OPENAI_SIZE || "1024x1536"; // portrait works best for fashion
  const quality = process.env.TRYON_OPENAI_QUALITY || "high";
  const background = process.env.TRYON_OPENAI_BACKGROUND || "opaque";

  const baseUrl = getBaseUrl();
  const inputUrl = toAbsolute(baseUrl, opts.inputImageUrl);

  const garmentUrls: string[] = Array.isArray(opts.garmentImageUrls) && opts.garmentImageUrls.length > 0
    ? opts.garmentImageUrls.map((u) => toAbsolute(baseUrl, u))
    : (opts.garmentImageUrl ? [toAbsolute(baseUrl, opts.garmentImageUrl)] : []);

  if (garmentUrls.length === 0) {
    throw new ApiError("garment_required", 400, "Garment image is required");
  }

  const inputRes = await fetch(inputUrl);
  if (!inputRes.ok) throw new ApiError("input_image_fetch_failed", 400, "Failed to fetch input image");
  const inputBuf = Buffer.from(await inputRes.arrayBuffer());

  const garmentBufs: Buffer[] = [];
  for (const gu of garmentUrls) {
    const r = await fetch(gu);
    if (!r.ok) throw new ApiError("garment_image_fetch_failed", 400, "Failed to fetch garment image");
    garmentBufs.push(Buffer.from(await r.arrayBuffer()));
  }

  const isLook = garmentBufs.length >= 2 || opts.mode === "look";

  const prompt = isLook
    ? (
        "You are a professional fashion try-on editor. " +
        "Take the PERSON from the first image and dress them using ALL provided garment images as one complete outfit. " +
        "Layer garments correctly (upper on torso, lower on legs, shoes on feet). " +
        "Keep the person's face, identity, hairstyle, body shape, pose, and background as close as possible to the first image. " +
        "Make the clothing look realistic: correct fabric, fit, folds, lighting and shadows. " +
        "Do not change the person's age, ethnicity, or facial features. " +
        "Do not add extra text or logos. Return a single photorealistic image."
      )
    : (
        "You are a professional fashion try-on editor. " +
        "Take the PERSON from the first image and dress them with the CLOTHING from the second image. " +
        "Keep the person's face, identity, hairstyle, body shape, pose, and background as close as possible to the first image. " +
        "Make the clothing look realistic: correct fabric, fit, folds, lighting and shadows. " +
        "Do not change the person's age, ethnicity, or facial features. " +
        "Do not add extra text or logos. Return a single photorealistic image."
      );

  const form = new FormData();
  form.append("model", model);
  form.append("prompt", prompt);

  // Images Edit endpoint accepts multiple "image" parts.
  // We pass: [person, ...garments]
  form.append("image", new File([inputBuf], "person.png", { type: "image/png" }));

  garmentBufs.forEach((buf, i) => {
    form.append("image", new File([buf], `garment-${i + 1}.png`, { type: "image/png" }));
  });

  form.append("size", size);
  form.append("quality", quality);
  form.append("background", background);

  const resp = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  const json = await resp.json().catch(() => null);

  if (!resp.ok) {
    const message = json?.error?.message || json?.message || "OpenAI request failed";
    throw new ApiError("openai_tryon_failed", resp.status, message);
  }

  const b64 = json?.data?.[0]?.b64_json;
  if (!b64) throw new ApiError("openai_empty_result", 502, "OpenAI returned no image data");

  const bytes = Buffer.from(b64, "base64");
  const file = new File([bytes], "tryon.png", { type: "image/png" });

  const saved = await saveToPublicUploads({
    file,
    folder: "tryon/results",
    filenamePrefix: "openai",
  });

  const providerJobId = json?.id || json?.created ? String(json?.id || json?.created) : undefined;

  return {
    resultImageUrl: saved.publicPath,
    providerJobId,
    costUsd: undefined,
  };
}

function getBaseUrl() {
  const explicit = (process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || "").trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const vercel = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "";
  if (vercel) return vercel.replace(/\/+$/, "");

  return "http://localhost:3000";
}

function toAbsolute(baseUrl: string, maybeRelative: string) {
  if (!maybeRelative) return baseUrl;
  if (maybeRelative.startsWith("http://") || maybeRelative.startsWith("https://")) return maybeRelative;
  if (!maybeRelative.startsWith("/")) return `${baseUrl}/${maybeRelative}`;
  return `${baseUrl}${maybeRelative}`;
}
