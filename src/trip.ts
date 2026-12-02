import type { InvoiceAmounts } from './money';
import { blankInvoiceDraft, type Invoice, type InvoiceDraft, type TripType } from './types';

const chargeDefaults = blankInvoiceDraft('');

function money(n: number): number {
  return Math.round(n * 100) / 100;
}

export function localLineAmounts(a: InvoiceAmounts) {
  const localBeyondKmAmount = money(a.localBeyondKmRate * a.localBeyondKmQty);
  const localBeyondHourAmount = money(a.localBeyondHourRate * a.localBeyondHourQty);
  return { localBeyondKmAmount, localBeyondHourAmount };
}

export function outstationLineAmounts(a: InvoiceAmounts) {
  const outstationKmAmount = money(a.outstationTotalKm * a.outstationPerKmRate);
  const overnightAmount = money(a.overnightRate * a.overnightNights);
  const nightHaltAmount = money(a.nightHaltRate * a.nightHaltNights);
  return { outstationKmAmount, overnightAmount, nightHaltAmount };
}

export function localChargesBillable(a: InvoiceAmounts): boolean {
  const { localBeyondKmAmount, localBeyondHourAmount } = localLineAmounts(a);
  return a.localMinAmount > 0 || localBeyondKmAmount > 0 || localBeyondHourAmount > 0;
}

export function outstationChargesBillable(a: InvoiceAmounts): boolean {
  const { outstationKmAmount, overnightAmount, nightHaltAmount } = outstationLineAmounts(a);
  return outstationKmAmount > 0 || overnightAmount > 0 || nightHaltAmount > 0;
}

export function resolveTripType(invoice: Pick<Invoice, 'tripType'> & InvoiceAmounts): TripType {
  if (invoice.tripType === 'local' || invoice.tripType === 'outstation') {
    return invoice.tripType;
  }
  const local = localChargesBillable(invoice);
  const out = outstationChargesBillable(invoice);
  if (out && !local) return 'outstation';
  if (local && !out) return 'local';
  if (out && local) {
    const { localBeyondKmAmount, localBeyondHourAmount } = localLineAmounts(invoice);
    const localTotal = invoice.localMinAmount + localBeyondKmAmount + localBeyondHourAmount;
    const { outstationKmAmount, overnightAmount, nightHaltAmount } = outstationLineAmounts(invoice);
    const outTotal = outstationKmAmount + overnightAmount + nightHaltAmount;
    return outTotal >= localTotal ? 'outstation' : 'local';
  }
  return 'local';
}

export function tripTypeLabel(type: TripType): string {
  return type === 'local' ? 'Local trip' : 'Outstation trip';
}

/** Reset all outstation charge fields (when switching to local). */
export function clearOutstationTripFields(draft: InvoiceDraft): InvoiceDraft {
  return {
    ...draft,
    routeFrom: chargeDefaults.routeFrom,
    routeTo: chargeDefaults.routeTo,
    routeBack: chargeDefaults.routeBack,
    perDayAverageKm: chargeDefaults.perDayAverageKm,
    outstationDays: chargeDefaults.outstationDays,
    outstationTotalKm: chargeDefaults.outstationTotalKm,
    outstationPerKmRate: chargeDefaults.outstationPerKmRate,
    overnightRate: chargeDefaults.overnightRate,
    overnightNights: chargeDefaults.overnightNights,
    nightHaltRate: chargeDefaults.nightHaltRate,
    nightHaltNights: chargeDefaults.nightHaltNights,
  };
}

/** Reset all local charge fields (when switching to outstation). */
export function clearLocalTripFields(draft: InvoiceDraft): InvoiceDraft {
  return {
    ...draft,
    localMinHours: chargeDefaults.localMinHours,
    localMinKm: chargeDefaults.localMinKm,
    localMinAmount: chargeDefaults.localMinAmount,
    localBeyondKmRate: chargeDefaults.localBeyondKmRate,
    localBeyondKmQty: chargeDefaults.localBeyondKmQty,
    localBeyondHourRate: chargeDefaults.localBeyondHourRate,
    localBeyondHourQty: chargeDefaults.localBeyondHourQty,
  };
}

export type TripSaveValidation = { ok: true } | { ok: false; message: string };

export function validateTripOnSave(tripType: TripType, amounts: InvoiceAmounts): TripSaveValidation {
  const localActive = localChargesBillable(amounts);
  const outActive = outstationChargesBillable(amounts);

  if (tripType === 'local') {
    if (outActive) {
      return {
        ok: false,
        message:
          'This bill is a local trip. Remove outstation charges (km rate, overnight, night halt) or switch to Outstation trip.',
      };
    }
    if (!localActive) {
      return {
        ok: false,
        message: 'Add local charges (minimum package and/or beyond km/hr) for this local trip.',
      };
    }
    return { ok: true };
  }

  if (localActive) {
    return {
      ok: false,
      message:
        'This bill is an outstation trip. Remove local charges (minimum and beyond km/hr) or switch to Local trip.',
    };
  }
  if (!outActive) {
    return {
      ok: false,
      message: 'Add outstation charges (km rate, overnight, and/or night halt) for this outstation trip.',
    };
  }
  return { ok: true };
}
