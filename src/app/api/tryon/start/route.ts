import { NextRequest } from "next/server";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { fail, ok } from "@/lib/api/http";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { uploadToFalStorage } from "@/lib/tryon/falStorage";
import { runTryOn } from "@/lib/tryon/provider";

// Background processor
async function processTryOnJob(jobId: string) {
  try {
    const job = await prisma.tryOnJob.findUnique({
      where: { id: jobId },
    });

    if (!job) return;

    const out = await runTryOn({
      inputImageUrl: job.inputImage,
      garmentImageUrl: job.garmentImage,
      mode: "single",
    });

    await prisma.tryOnJob.update({
      where: { id: jobId },
      data: {
        status: "completed",
        resultImage: out.resultImageUrl,
        provider: out.provider,
        providerJobId: out.providerJobId || null,
        costUsd: typeof out.costUsd === "number" ? out.costUsd : null,
        error: null,
      },
    });
  } catch (e: any) {
    const job = await prisma.tryOnJob.findUnique({
      where: { id: jobId },
      include: { user: true },
    });

    if (job) {
      await prisma.tryOnJob.update({
        where: { id: jobId },
        data: { status: "failed", error: String(e?.message || "tryon_failed") },
      });

      // refund credit if failed
      await prisma.userAiCredits.updateMany({
        where: { userId: job.userId },
        data: { credits: { increment: 1 } },
      });
    }
  }
}

// POST /api/tryon/start
export const POST = withErrorHandler(async (req: NextRequest) => {
  const formData = await req.formData();

  const consent = String(formData.get("consent") ?? "");
  const photo = formData.get("photo") as File | null;
  const garmentPhoto = formData.get("garmentPhoto") as File | null;

  if (consent !== "1") return fail("consent_required", 400, "Consent is required");
  if (!photo) return fail("missing_photo", 400, "Photo is required");
  if (!garmentPhoto) return fail("missing_garment", 400, "Garment photo is required");

  const maxMb = Number(process.env.TRYON_MAX_FILE_MB || 8);
  const maxBytes = Math.max(1, maxMb) * 1024 * 1024;
  const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);

  const validate = (f: File, label: string) => {
    const type = String((f as any)?.type || "");
    const size = Number((f as any)?.size || 0);
    if (!allowed.has(type)) {
      throw new Error(`${label} must be JPG/PNG/WEBP`);
    }
    if (size <= 0 || size > maxBytes) {
      throw new Error(`${label} is too large (max ${maxMb} MB)`);
    }
  };

  try {
    validate(photo, "Photo");
    validate(garmentPhoto, "Garment photo");
  } catch (e: any) {
    return fail("invalid_upload", 400, String(e?.message || "Invalid upload"));
  }

  const user = await requireUser();

  // Ensure credits exist
  await prisma.userAiCredits.upsert({
    where: { userId: user.id },
    create: { userId: user.id, credits: 0 },
    update: {},
  });

  const dec = await prisma.userAiCredits.updateMany({
    where: { userId: user.id, credits: { gt: 0 } },
    data: { credits: { decrement: 1 } },
  });

  if (dec.count !== 1) {
    return fail("no_credits", 402, "No AI credits. Please buy a pack.");
  }

  // Upload images first
  const inputImageUrl = await uploadToFalStorage(photo);
  const garmentImageUrl = await uploadToFalStorage(garmentPhoto);

  // Create job immediately
  const job = await prisma.tryOnJob.create({
    data: {
      userId: user.id,
      status: "processing",
      garmentSource: garmentImageUrl,
      garmentImage: garmentImageUrl,
      inputImage: inputImageUrl,
      provider: (process.env.TRYON_PROVIDER || "fal").toLowerCase(),
    },
    select: { id: true },
  });

  // Start background processing (non-blocking)
  processTryOnJob(job.id);

  // Return immediately
  return ok({
    jobId: job.id,
    status: "processing",
  });
});