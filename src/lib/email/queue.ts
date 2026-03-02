import { prisma } from "../prisma";
import { isSmtpConfigured, sendMail } from "../mailer";

const MAX_ATTEMPTS = Number(process.env.EMAIL_MAX_ATTEMPTS || 5);

function backoffMs(attempts: number) {
  // 1m, 5m, 15m, 1h, 6h
  const schedule = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000, 6 * 60 * 60_000];
  return schedule[Math.min(attempts, schedule.length - 1)];
}

export async function enqueueEmail(input: { to: string; subject: string; html: string }) {
  const record = await prisma.emailOutbox.create({
    data: {
      to: input.to,
      subject: input.subject,
      html: input.html,
      status: "PENDING",
      attempts: 0,
      nextAttemptAt: new Date(),
    },
  });

  // Try immediately (best UX). If it fails, it'll stay queued with retry schedule.
  await trySendRecord(record.id).catch(() => undefined);

  return record;
}

export async function trySendRecord(id: string) {
  const rec = await prisma.emailOutbox.findUnique({ where: { id } });
  if (!rec) return { ok: false, error: "not_found" } as const;

  if (rec.status === "SENT") return { ok: true, already: true } as const;
  if (rec.attempts >= MAX_ATTEMPTS) {
    return { ok: false, error: "max_attempts" } as const;
  }

  if (!isSmtpConfigured()) {
    // Keep queued, but make it visible as failed (until SMTP is configured)
    await prisma.emailOutbox.update({
      where: { id: rec.id },
      data: {
        status: "FAILED",
        attempts: rec.attempts + 1,
        lastError: "smtp_not_configured",
        nextAttemptAt: new Date(Date.now() + backoffMs(rec.attempts)),
      },
    });
    return { ok: false, error: "smtp_not_configured" } as const;
  }

  try {
    await sendMail({ to: rec.to, subject: rec.subject, html: rec.html });

    await prisma.emailOutbox.update({
      where: { id: rec.id },
      data: {
        status: "SENT",
        sentAt: new Date(),
        lastError: null,
      },
    });

    return { ok: true } as const;
  } catch (e: any) {
    const nextAttempts = rec.attempts + 1;
    const nextAt = new Date(Date.now() + backoffMs(nextAttempts - 1));

    await prisma.emailOutbox.update({
      where: { id: rec.id },
      data: {
        status: "FAILED",
        attempts: nextAttempts,
        lastError: String(e?.message || e),
        nextAttemptAt: nextAt,
      },
    });

    return { ok: false, error: "send_failed" } as const;
  }
}

export async function processEmailQueue(opts?: { limit?: number }) {
  const limit = Math.min(Math.max(opts?.limit ?? 25, 1), 100);
  const now = new Date();

  const batch = await prisma.emailOutbox.findMany({
    where: {
      status: { in: ["PENDING", "FAILED"] },
      nextAttemptAt: { lte: now },
      attempts: { lt: MAX_ATTEMPTS },
    },
    orderBy: [{ nextAttemptAt: "asc" }, { createdAt: "asc" }],
    take: limit,
  });

  let sent = 0;
  let failed = 0;

  for (const rec of batch) {
    const r = await trySendRecord(rec.id);
    if (r.ok) sent += 1;
    else failed += 1;
  }

  return { processed: batch.length, sent, failed, maxAttempts: MAX_ATTEMPTS };
}
