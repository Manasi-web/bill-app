import { localLineAmounts, outstationLineAmounts, resolveTripType } from './trip';
import type { Invoice, InvoiceDraft, TripType } from './types';

export function parseAmount(value: string): number {
  const cleaned = value.replace(/[₹,\s]/g, '');
  if (!cleaned) return 0;
  const amount = Number(cleaned);
  if (!Number.isFinite(amount) || amount < 0) return Number.NaN;
  return Math.round(amount * 100) / 100;
}

function money(n: number): number {
  return Math.round(n * 100) / 100;
}

export type InvoiceAmounts = {
  localMinAmount: number;
  localBeyondKmRate: number;
  localBeyondKmQty: number;
  localBeyondHourRate: number;
  localBeyondHourQty: number;
  outstationTotalKm: number;
  outstationPerKmRate: number;
  overnightRate: number;
  overnightNights: number;
  nightHaltRate: number;
  nightHaltNights: number;
  packageExtraKmQty: number;
  packageExtraKmRate: number;
  tollParking: number;
  advance: number;
};

export type InvoiceBreakdown = {
  localBeyondKmAmount: number;
  localBeyondHourAmount: number;
  outstationKmAmount: number;
  overnightAmount: number;
  nightHaltAmount: number;
  packageExtraAmount: number;
  chargesSubtotal: number;
  grandTotal: number;
  balanceTotal: number;
};

export function amountsFromDraft(draft: InvoiceDraft): InvoiceAmounts {
  return {
    localMinAmount: parseAmount(draft.localMinAmount),
    localBeyondKmRate: parseAmount(draft.localBeyondKmRate),
    localBeyondKmQty: parseAmount(draft.localBeyondKmQty),
    localBeyondHourRate: parseAmount(draft.localBeyondHourRate),
    localBeyondHourQty: parseAmount(draft.localBeyondHourQty),
    outstationTotalKm: parseAmount(draft.outstationTotalKm),
    outstationPerKmRate: parseAmount(draft.outstationPerKmRate),
    overnightRate: parseAmount(draft.overnightRate),
    overnightNights: parseAmount(draft.overnightNights),
    nightHaltRate: parseAmount(draft.nightHaltRate),
    nightHaltNights: parseAmount(draft.nightHaltNights),
    packageExtraKmQty: parseAmount(draft.packageExtraKmQty),
    packageExtraKmRate: parseAmount(draft.packageExtraKmRate),
    tollParking: parseAmount(draft.tollParking),
    advance: parseAmount(draft.advance),
  };
}

export function breakdownFromAmounts(a: InvoiceAmounts, tripType: TripType): InvoiceBreakdown {
  const { localBeyondKmAmount, localBeyondHourAmount } = localLineAmounts(a);
  const { outstationKmAmount, overnightAmount, nightHaltAmount } = outstationLineAmounts(a);
  const packageExtraAmount = money(a.packageExtraKmQty * a.packageExtraKmRate);

  let tripCharges = 0;
  if (tripType === 'local') {
    tripCharges = a.localMinAmount + localBeyondKmAmount + localBeyondHourAmount;
  } else {
    tripCharges = outstationKmAmount + overnightAmount + nightHaltAmount;
  }
  const chargesSubtotal = money(tripCharges + packageExtraAmount);
  const grandTotal = money(chargesSubtotal + a.tollParking);
  const balanceTotal = money(grandTotal - a.advance);
  return {
    localBeyondKmAmount,
    localBeyondHourAmount,
    outstationKmAmount,
    overnightAmount,
    nightHaltAmount,
    packageExtraAmount,
    chargesSubtotal,
    grandTotal,
    balanceTotal,
  };
}

export function invoiceBreakdown(invoice: Invoice): InvoiceBreakdown {
  return breakdownFromAmounts(invoice, resolveTripType(invoice));
}

/** Final amount due (grand total − advance). */
export function invoiceTotal(invoice: Invoice): number {
  return invoiceBreakdown(invoice).balanceTotal;
}

function groupIndian(whole: string): string {
  const negative = whole.startsWith('-');
  const digits = negative ? whole.slice(1) : whole;
  if (digits.length <= 3) return whole;
  const head = digits.slice(0, -3);
  const tail = digits.slice(-3);
  const groupedHead = head.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}${groupedHead},${tail}`;
}

export function formatMoney(amount: number, currency: string): string {
  const negative = amount < 0;
  const [whole, fraction] = Math.abs(amount).toFixed(2).split('.');
  return `${negative ? '-' : ''}${currency}${groupIndian(whole)}.${fraction}`;
}

export function formatAmountPlain(amount: number): string {
  if (!amount) return '';
  const [whole, fraction] = amount.toFixed(2).split('.');
  return fraction === '00' ? groupIndian(whole) : `${groupIndian(whole)}.${fraction}`;
}

export function todayLabel(date = new Date()): string {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function todayBillDate(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ''}`.trim();
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h && rest) return `${ONES[h]} Hundred ${twoDigits(rest)}`;
  if (h) return `${ONES[h]} Hundred`;
  return twoDigits(rest);
}

/** Indian currency words, e.g. "Nineteen Thousand One Hundred Forty Only". */
export function amountInWords(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  if (rounded === 0) return 'Zero Only';

  const crore = Math.floor(rounded / 10000000);
  const lakh = Math.floor((rounded % 10000000) / 100000);
  const thousand = Math.floor((rounded % 100000) / 1000);
  const hundred = rounded % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${threeDigits(crore)} Crore`);
  if (lakh) parts.push(`${threeDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${threeDigits(thousand)} Thousand`);
  if (hundred) parts.push(threeDigits(hundred));

  const words = parts.join(' ').replace(/\s+/g, ' ').trim();
  return `${amount < 0 ? 'Minus ' : ''}${words} Only`;
}
