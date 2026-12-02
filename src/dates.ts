/** Bill dates are stored as DD/MM/YYYY to match the paper form. */

export function parseBillDate(value: string): Date | null {
  const trimmed = value.trim();
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  date.setHours(0, 0, 0, 0);
  return date;
}

export function formatBillDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function parseBillTime(value: string): { hours: number; minutes: number } | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const ampm = /^(1[0-2]|0?[1-9]):([0-5]\d)\s*([AaPp][Mm])$/.exec(trimmed);
  if (ampm) {
    let hours = Number(ampm[1]) % 12;
    if (/[Pp]/.test(ampm[3])) hours += 12;
    return { hours, minutes: Number(ampm[2]) };
  }

  const twentyFour = /^(2[0-3]|[01]?\d):([0-5]\d)$/.exec(trimmed);
  if (twentyFour) {
    return { hours: Number(twentyFour[1]), minutes: Number(twentyFour[2]) };
  }

  return null;
}

export function formatBillTime(date: Date): string {
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${suffix}`;
}

export function combineDateAndTime(dateValue: string, timeValue: string): Date | null {
  const date = parseBillDate(dateValue);
  if (!date) return null;
  const time = parseBillTime(timeValue);
  if (time) {
    date.setHours(time.hours, time.minutes, 0, 0);
  }
  return date;
}

/** Inclusive calendar days, matching paper bills (15→17 = 3 days). */
export function inclusiveDays(departureDate: string, arrivalDate: string): number | null {
  const start = parseBillDate(departureDate);
  const end = parseBillDate(arrivalDate);
  if (!start || !end) return null;
  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return null;
  return Math.floor(diffMs / 86_400_000) + 1;
}

/** Nights between dates: days − 1 (same-day trip = 0 nights). */
export function nightsBetween(departureDate: string, arrivalDate: string): number | null {
  const days = inclusiveDays(departureDate, arrivalDate);
  if (days == null) return null;
  return Math.max(0, days - 1);
}

export function hoursBetween(
  departureDate: string,
  departureTime: string,
  arrivalDate: string,
  arrivalTime: string,
): number | null {
  const start = combineDateAndTime(departureDate, departureTime || '12:00 AM');
  const end = combineDateAndTime(arrivalDate, arrivalTime || '11:59 PM');
  if (!start || !end) return null;
  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return null;
  return Math.round((diffMs / 3_600_000) * 100) / 100;
}

export function compareBillDates(a: string, b: string): number | null {
  const left = parseBillDate(a);
  const right = parseBillDate(b);
  if (!left || !right) return null;
  return left.getTime() - right.getTime();
}
