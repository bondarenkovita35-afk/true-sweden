import { z } from "zod";
import { withErrorHandler } from "../../../lib/api/withErrorHandler";
import { ok, fail } from "../../../lib/api/http";
import { enqueueEmail } from "../../../lib/email/queue";
import { getClientIp, rateLimit } from "../../../lib/rateLimit";

export const runtime = "nodejs"; // важно, если внутри nodemailer/SMTP
// export const dynamic = "force-dynamic"; // опционально

const ContactSchema = z.object({
  name: z.string().max(100).optional().default(""),
  email: z.string().email().transform((v) => v.trim().toLowerCase()),
  subject: z.string().max(140).optional().default(""),
  message: z.string().min(5).max(5000),
});

export const POST = withErrorHandler(async (req: Request) => {
  const ip = getClientIp(req);
  const rl = rateLimit({ key: `contact:${ip}`, limit: 5, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return fail(
      "rate_limited",
      429,
      undefined,
      { retryAfterSec: rl.retryAfterSec },
      { headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const raw = await req.json().catch(() => ({}));
  const parsed = ContactSchema.safeParse(raw);
  if (!parsed.success) {
    return fail("invalid_payload", 400, undefined, { issues: parsed.error.issues });
  }

  const { name, email, subject, message } = parsed.data;

  const inbox =
    process.env.ADMIN_INBOX_EMAIL ||
    process.env.NEXT_PUBLIC_CONTACT_EMAIL ||
    "info@truesweden.co";

  if (!inbox) return fail("missing_inbox_email", 500);

  const subjectFinal = subject.trim()
    ? `True Sweden: ${subject.trim()}`
    : "True Sweden: Contact";

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial;line-height:1.5">
      <h2>New message from True Sweden website</h2>
      <p><b>Name:</b> ${escapeHtml(name || "(not provided)")}</p>
      <p><b>Email:</b> ${escapeHtml(email)}</p>
      <p><b>Subject:</b> ${escapeHtml(subject || "(not provided)")}</p>
      <hr/>
      <pre style="white-space:pre-wrap">${escapeHtml(message)}</pre>
    </div>
  `;

  // ВАЖНО: если enqueueEmail падает — увидишь в логах
  try {
    await enqueueEmail({ to: inbox, subject: subjectFinal, html });

    if (process.env.CONTACT_AUTOREPLY === "1") {
      await enqueueEmail({
        to: email,
        subject: "True Sweden: ми отримали ваше повідомлення",
        html: "<p>Дякуємо! Ми отримали ваше повідомлення і скоро відповімо.</p><p>— True Sweden</p>",
      });
    }
  } catch (err: any) {
    console.error("CONTACT_EMAIL_SEND_FAILED:", err);
    return fail("email_send_failed", 500, undefined, {
      message: err?.message || String(err),
    });
  }

  return ok({ ok: true });
});

function escapeHtml(input: unknown) {
  const s = String(input ?? "");
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}