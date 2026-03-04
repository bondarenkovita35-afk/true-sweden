import { z } from "zod";
import { withErrorHandler } from "../../../lib/api/withErrorHandler";
import { ok, fail } from "../../../lib/api/http";
import { isSmtpConfigured, sendMail } from "../../../lib/mailer";
import { getClientIp, rateLimit } from "../../../lib/rateLimit";

export const runtime = "nodejs";

const ContactSchema = z.object({
  name: z.string().max(100).optional().default("").transform((v) => v.trim()),
  email: z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .pipe(z.string().email()),
  subject: z.string().max(140).optional().default("").transform((v) => v.trim()),
  message: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(5).max(5000)),
});

export const POST = withErrorHandler(async (req: Request) => {
  // ✅ ЛОГ: этот лог должен появиться каждый раз при отправке формы
  console.log("CONTACT_HIT", new Date().toISOString());

  // Rate limit
  const ip = getClientIp(req);
  const rl = rateLimit({ key: `contact:${ip}`, limit: 5, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    console.warn("CONTACT_RATE_LIMITED", { ip, retryAfterSec: rl.retryAfterSec });
    return fail(
      "rate_limited",
      429,
      undefined,
      { retryAfterSec: rl.retryAfterSec },
      { headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  // Parse body
  const raw = await req.json().catch(() => ({}));
  const parsed = ContactSchema.safeParse(raw);
  if (!parsed.success) {
    console.warn("CONTACT_INVALID_PAYLOAD", parsed.error.issues);
    return fail("invalid_payload", 400, undefined, { issues: parsed.error.issues });
  }

  const { name, email, subject, message } = parsed.data;

  const inbox =
    process.env.ADMIN_INBOX_EMAIL ||
    process.env.NEXT_PUBLIC_CONTACT_EMAIL ||
    "info@truesweden.co";

  const subjectFinal = subject ? `True Sweden: ${subject}` : "True Sweden: Contact";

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

  // SMTP check + лог env (без пароля!)
  const debugEnv = {
    SMTP_HOST: process.env.SMTP_HOST ? "set" : "missing",
    SMTP_PORT: process.env.SMTP_PORT || "missing",
    SMTP_USER: process.env.SMTP_USER ? "set" : "missing",
    SMTP_FROM: process.env.SMTP_FROM || "missing",
    ADMIN_INBOX_EMAIL: process.env.ADMIN_INBOX_EMAIL || "missing",
  };
  console.log("CONTACT_SMTP_ENV", debugEnv);

  if (!isSmtpConfigured()) {
    console.error("CONTACT_SMTP_NOT_CONFIGURED", debugEnv);
    return fail("smtp_not_configured", 503, undefined, debugEnv);
  }

  // SEND
  try {
    const r = await sendMail({ to: inbox, subject: subjectFinal, html });
    console.log("CONTACT_SENDMAIL_OK", {
      to: inbox,
      messageId: (r as any)?.messageId,
      accepted: (r as any)?.accepted,
      rejected: (r as any)?.rejected,
    });
  } catch (e: any) {
    console.error("CONTACT_SENDMAIL_FAILED", e?.message || e, e);
    return fail("email_send_failed", 500, undefined, { message: e?.message || String(e) });
  }

  // Autoreply (optional)
  if (process.env.CONTACT_AUTOREPLY === "1") {
    try {
      await sendMail({
        to: email,
        subject: "True Sweden: ми отримали ваше повідомлення",
        html: "<p>Дякуємо! Ми отримали ваше повідомлення і скоро відповімо.</p><p>— True Sweden</p>",
      });
      console.log("CONTACT_AUTOREPLY_OK", { to: email });
    } catch (e: any) {
      console.error("CONTACT_AUTOREPLY_FAILED", e?.message || e, e);
    }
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
    .replaceAll("'", "&quot;")
    .replaceAll("'", "&#39;");
}