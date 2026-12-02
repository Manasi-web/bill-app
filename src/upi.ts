import QRCode from 'qrcode';

import type { BusinessProfile } from './types';

/** Build a UPI payment deep link with optional fixed amount (bill balance). */
export function buildUpiPaymentLink(options: {
  upiId: string;
  payeeName: string;
  amount: number;
  note?: string;
}): string | null {
  const pa = options.upiId.trim();
  if (!pa) return null;

  // Manual encoding: some UPI apps mishandle "+" from URLSearchParams spaces.
  const parts = [
    `pa=${encodeURIComponent(pa)}`,
    `pn=${encodeURIComponent(options.payeeName.trim() || 'Siddhi Vinayak')}`,
    'cu=INR',
  ];

  if (Number.isFinite(options.amount) && options.amount > 0) {
    parts.push(`am=${encodeURIComponent(options.amount.toFixed(2))}`);
  }
  if (options.note?.trim()) {
    parts.push(`tn=${encodeURIComponent(options.note.trim().slice(0, 80))}`);
  }

  return `upi://pay?${parts.join('&')}`;
}

/** Generate an SVG string for embedding in the invoice PDF HTML. */
export async function generateUpiQrSvg(
  business: BusinessProfile,
  amountDue: number,
  billNumber: string,
): Promise<string | null> {
  const payeeName = business.name.trim() || 'Shri Siddhivinayak Tours & Travels';
  const link = buildUpiPaymentLink({
    upiId: business.upiId,
    payeeName,
    amount: amountDue,
    note: billNumber ? `Bill ${billNumber}` : undefined,
  });
  if (!link) return null;

  try {
    return await QRCode.toString(link, {
      type: 'svg',
      margin: 1,
      width: 100,
      color: {
        dark: '#002F6C',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    });
  } catch {
    return null;
  }
}
