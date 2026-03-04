import nodemailer from "nodemailer";

function hasSmtpConfig() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.SMTP_PORT
  );
}

type SendMailArgs =
  | { to: string; subject: string; html: string }
  | [to: string, subject: string, html: string];

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST!;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER!;
  const pass = process.env.SMTP_PASS!;

  const secure = port === 465; // 465 => implicit TLS, 587/50587 => STARTTLS

  transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },

    // На практике иногда помогает на хостингах:
    // tls: { servername: host },
  });

  return transporter;
}

/**
 * Sends an email via SMTP.
 * Supports both sendMail(to, subject, html) and sendMail({to, subject, html}).
 */
export async function sendMail(...args: any[]) {
  if (!hasSmtpConfig()) {
    throw new Error("smtp_not_configured");
  }

  const input: SendMailArgs =
    args.length === 1 && typeof args[0] === "object"
      ? args[0]
      : ([args[0], args[1], args[2]] as any);

  const to = Array.isArray(input) ? input[0] : input.to;
  const subject = Array.isArray(input) ? input[1] : input.subject;
  const html = Array.isArray(input) ? input[2] : input.html;

  // ВАЖНО: дефолт FROM должен быть в твоём домене .co
  const from = process.env.SMTP_FROM || "True Sweden <info@truesweden.co>";

  // Вернём результат, иногда полезно для дебага
  return await getTransporter().sendMail({ from, to, subject, html });
}

export function isSmtpConfigured() {
  return hasSmtpConfig();
}