import { renderEmail } from "../emailTemplates";

export function verifyEmailTemplate(params: { name: string; verifyUrl: string }) {
  const name = params.name || "Customer";
  const verifyUrl = params.verifyUrl;
  return renderEmail({
    title: "Підтвердження email",
    preheader: "Підтвердіть email, щоб активувати акаунт True Sweden",
    intro: `Привіт, ${name}!`,
    lines: [
      "Натисніть кнопку нижче, щоб підтвердити вашу адресу email.",
      "Посилання діє обмежений час.",
    ],
    ctaLabel: "Підтвердити email",
    ctaUrl: verifyUrl,
  });
}

export function resetPasswordTemplate(params: { name: string; resetUrl: string }) {
  const name = params.name || "Customer";
  const resetUrl = params.resetUrl;
  return renderEmail({
    title: "Відновлення пароля",
    preheader: "Змінити пароль True Sweden",
    intro: `Привіт, ${name}!`,
    lines: [
      "Натисніть кнопку нижче, щоб встановити новий пароль.",
      "Якщо ви не запитували відновлення — просто ігноруйте цей лист.",
    ],
    ctaLabel: "Скинути пароль",
    ctaUrl: resetUrl,
  });
}

export function passwordChangedTemplate(params: { name: string }) {
  const name = params.name || "Customer";
  return renderEmail({
    title: "Пароль змінено",
    preheader: "Ваш пароль True Sweden був змінений",
    intro: `Привіт, ${name}!`,
    lines: [
      "Ваш пароль був успішно змінений.",
      "Якщо це були не ви — негайно зверніться до підтримки.",
    ],
  });
}

export function orderStatusUpdateTemplate(params: { name: string; orderNo: number; statusLabel: string; trackingNumber?: string }) {
  const name = params.name || "Customer";
  return renderEmail({
    title: "Оновлення статусу замовлення",
    preheader: `Замовлення #${params.orderNo}: ${params.statusLabel}`,
    intro: `Привіт, ${name}!`,
    lines: [
      `Статус вашого замовлення #${params.orderNo} оновлено: **${params.statusLabel}**.`,
      params.trackingNumber ? `Трек-номер: ${params.trackingNumber}` : "",
    ].filter(Boolean),
  });
}

export function paymentSuccessTemplate(params: { name: string; orderNo: number; amountSek: number }) {
  const name = params.name || "Customer";
  const amount = Number(params.amountSek || 0).toFixed(2);
  return renderEmail({
    title: "Оплату отримано",
    preheader: `Оплата за замовлення #${params.orderNo} успішна`,
    intro: `Привіт, ${name}!`,
    lines: [
      `Ми отримали оплату за замовлення #${params.orderNo}.`,
      `Сума: ${amount} SEK.`,
      "Ми розпочинаємо обробку та закупівлю. Дякуємо!",
    ],
  });
}
