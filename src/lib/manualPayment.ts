export type ManualPaymentDetails = {
  recipientName: string;
  bankName: string;
  cardNumber: string;
  iban: string;
  noteTemplate: string; // e.g. "TRUE SWEDEN order {{orderNo}}"
};

/**
 * Manual payment (card transfer / IBAN) fallback.
 * Values are public-facing (shown to customers), so keep only what you want to display.
 */
export function getManualPaymentDetails(): ManualPaymentDetails {
  return {
    recipientName: process.env.NEXT_PUBLIC_MANUAL_PAY_RECIPIENT_NAME ?? "",
    bankName: process.env.NEXT_PUBLIC_MANUAL_PAY_BANK_NAME ?? "PrivatBank",
    cardNumber: process.env.NEXT_PUBLIC_MANUAL_PAY_CARD_NUMBER ?? "",
    iban: process.env.NEXT_PUBLIC_MANUAL_PAY_IBAN ?? "",
    noteTemplate:
      process.env.NEXT_PUBLIC_MANUAL_PAY_NOTE_TEMPLATE ??
      "TRUE SWEDEN order {{orderNo}}",
  };
}

export function isManualPaymentConfigured(): boolean {
  const d = getManualPaymentDetails();
  return Boolean(d.cardNumber || d.iban);
}
