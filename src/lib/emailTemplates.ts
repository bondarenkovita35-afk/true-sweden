type EmailOptions = {
  title: string;
  preheader?: string;
  intro?: string;
  lines?: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  footer?: string;
};

const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

export function renderEmail(opts: EmailOptions) {
  const title = esc(opts.title);
  const preheader = esc(opts.preheader || "");
  const intro = opts.intro ? `<p style="margin:0 0 14px; color:#222; font-size:14px; line-height:1.5">${esc(opts.intro)}</p>` : "";
  const lines = (opts.lines || [])
    .map(
      (l) =>
        `<li style="margin:8px 0; color:#222; font-size:14px; line-height:1.5">${esc(l)}</li>`
    )
    .join("");
  const list = lines ? `<ul style="padding-left:18px; margin:0 0 16px">${lines}</ul>` : "";

  const cta =
    opts.ctaLabel && opts.ctaUrl
      ? `
      <div style="margin:18px 0 8px">
        <a href="${esc(opts.ctaUrl)}" style="display:inline-block; text-decoration:none; padding:12px 16px; border-radius:12px; background:#111; color:#fff; font-weight:700; font-size:14px">${esc(
          opts.ctaLabel
        )}</a>
      </div>
      <div style="color:#666; font-size:12px; line-height:1.4">Если кнопка не работает, открой ссылку: ${esc(
        opts.ctaUrl
      )}</div>
    `
      : "";

  const footer = esc(
    opts.footer ||
      "True Sweden • Premium shopping service. Если вы не запрашивали это письмо — просто игнорируйте его."
  );

  // Simple, reliable HTML (works in most clients)
  return `
  <!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>${title}</title>
    </head>
    <body style="margin:0; padding:0; background:#f6f3ee; font-family:ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial;">
      <div style="display:none; max-height:0; overflow:hidden; opacity:0;">${preheader}</div>
      <div style="padding:22px 12px;">
        <div style="max-width:640px; margin:0 auto; background:rgba(255,255,255,0.85); border:1px solid rgba(0,0,0,0.08); border-radius:18px; overflow:hidden;">
          <div style="padding:18px 18px 12px; border-bottom:1px solid rgba(0,0,0,0.06);">
            <div style="font-weight:900; letter-spacing:0.12em; font-size:12px; color:#111;">TRUE SWEDEN</div>
            <div style="margin-top:8px; font-size:18px; font-weight:900; color:#111;">${title}</div>
          </div>

          <div style="padding:18px;">
            ${intro}
            ${list}
            ${cta}
          </div>

          <div style="padding:14px 18px; border-top:1px solid rgba(0,0,0,0.06); color:#666; font-size:12px; line-height:1.4;">
            ${footer}
          </div>
        </div>
      </div>
    </body>
  </html>`;
}
