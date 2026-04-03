import nodemailer from "nodemailer";

function hasSmtpConfig() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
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

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // 465 = implicit TLS
    auth: { user, pass },
  });

  return transporter;
}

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

  // ВАЖНО: from лучше в формате "Name <email>"
  const from =
    process.env.SMTP_FROM || `True Sweden <${process.env.SMTP_USER || "no-reply@truesweden.co"}>`;

  const t = getTransporter();

  // (опционально) диагностика
  // console.log("SMTP_SEND", { host: process.env.SMTP_HOST, port: process.env.SMTP_PORT, user: process.env.SMTP_USER, from, to });

  return await t.sendMail({ from, to, subject, html });
}

export function isSmtpConfigured() {
  return hasSmtpConfig();
}