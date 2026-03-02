import { runOpenAITryOn } from "./openaiTryOn";

export type TryOnProviderResult = {
  resultImageUrl: string;
  provider: string;
  providerJobId?: string;
  costUsd?: number;
};

export type TryOnInput = {
  inputImageUrl: string;
  // Single garment (legacy / demo / fal)
  garmentImageUrl?: string;
  // Multi-garment full look (top + bottom + shoes)
  garmentImageUrls?: string[];
  mode?: "single" | "look";
};

/**
 * Provider adapter.
 *
 * To enable real try-on, set TRYON_PROVIDER=openai and configure OPENAI_API_KEY (and optional TRYON_OPENAI_*).
 */
export async function runTryOn(opts: TryOnInput): Promise<TryOnProviderResult> {
  const provider = (process.env.TRYON_PROVIDER || "demo").toLowerCase();

  if (provider === "fal") {
    // fal models accept only a single clothing image, so we fallback to:
    // - explicit garmentImageUrl (preferred)
    // - OR first item from garmentImageUrls
    const garmentImageUrl = opts.garmentImageUrl || (opts.garmentImageUrls?.[0] ?? "");
    return runFalTryOn({ inputImageUrl: opts.inputImageUrl, garmentImageUrl });
  }

  if (provider === "openai") {
    const r = await runOpenAITryOn(opts);
    return { resultImageUrl: r.resultImageUrl, provider: "openai", providerJobId: r.providerJobId, costUsd: r.costUsd };
  }

  // Demo mode: return the user's input photo as "result".
  return { resultImageUrl: opts.inputImageUrl, provider: "demo", costUsd: 0 };
}

async function runFalTryOn(opts: { inputImageUrl: string; garmentImageUrl: string }): Promise<TryOnProviderResult> {
  const key = process.env.FAL_KEY;
  const modelId = (process.env.FAL_MODEL_ID || process.env.FAL_MODEL || "fal-ai/image-apps-v2/virtual-try-on").trim();
  if (!key) throw new Error("FAL_KEY is missing");

  const endpoint = `https://fal.run/${modelId.replace(/^\/+/,"")}`;

  const input: Record<string, any> = buildFalInput(modelId, opts);

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
      "X-Fal-Object-Lifecycle-Preference": JSON.stringify({
        expiration_duration_seconds: Number(process.env.TRYON_OBJECT_TTL_SEC || "86400") || 86400,
      }),
    },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`fal_error_${res.status}: ${txt || res.statusText}`);
  }

  const data: any = await res.json();

  const outUrl =
    (Array.isArray(data?.images) ? data.images[0]?.url : null) ||
    data?.image?.url ||
    data?.output?.url ||
    (Array.isArray(data?.output) ? data.output[0]?.url || data.output[0] : null) ||
    data?.result?.url ||
    null;

  if (!outUrl) throw new Error("fal_no_output_url");

  return {
    resultImageUrl: String(outUrl),
    provider: "fal",
    providerJobId: data?.request_id ? String(data.request_id) : undefined,
  };
}

function buildFalInput(
  modelId: string,
  opts: { inputImageUrl: string; garmentImageUrl: string }
): Record<string, any> {
  const mid = modelId.toLowerCase();

  if (mid.includes("image-apps-v2/virtual-try-on")) {
    return {
      person_image_url: opts.inputImageUrl,
      clothing_image_url: opts.garmentImageUrl,
      preserve_pose: true,
      aspect_ratio: { ratio: process.env.TRYON_ASPECT_RATIO || "3:4" },
    };
  }

  if (mid.includes("leffa/virtual-tryon")) {
    return {
      human_image_url: opts.inputImageUrl,
      garment_image_url: opts.garmentImageUrl,
      garment_type: process.env.TRYON_GARMENT_TYPE || "upper_body",
    };
  }

  if (mid.includes("fashn/tryon")) {
    return {
      model_image: opts.inputImageUrl,
      garment_image: opts.garmentImageUrl,
      category: process.env.TRYON_FASHN_CATEGORY || "auto",
      garment_photo_type: process.env.TRYON_FASHN_PHOTO_TYPE || "auto",
      mode: process.env.TRYON_FASHN_MODE || "balanced",
    };
  }

  return {
    person_image_url: opts.inputImageUrl,
    clothing_image_url: opts.garmentImageUrl,
  };
}
