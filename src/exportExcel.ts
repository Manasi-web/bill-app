import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import * as XLSX from 'xlsx';

import { invoiceBreakdown } from './money';
import { resolveTripType, tripTypeLabel } from './trip';
import { createBackupSnapshot } from './storage';
import type { Invoice } from './types';

const EXCEL_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function excelFileName(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `siddhi-vinayak-invoices-${yyyy}-${mm}-${dd}.xlsx`;
}

function routeLabel(invoice: Invoice): string {
  return [invoice.routeFrom, invoice.routeTo && `to ${invoice.routeTo}`, invoice.routeBack && `& Back ${invoice.routeBack}`]
    .filter(Boolean)
    .join(' ');
}

function invoiceRow(invoice: Invoice): (string | number)[] {
  const b = invoiceBreakdown(invoice);
  return [
    invoice.number,
    tripTypeLabel(resolveTripType(invoice)),
    invoice.billDate,
    invoice.customerName,
    invoice.companyName,
    invoice.bookedBy,
    invoice.customerPhone,
    invoice.address,
    invoice.vehicleNo,
    invoice.vehicleType,
    invoice.acType,
    invoice.driverName,
    invoice.departureDate,
    invoice.departureTime,
    invoice.arrivalDate,
    invoice.arrivalTime,
    invoice.startingKm,
    invoice.closingKm,
    invoice.totalKm,
    invoice.noOfDays,
    invoice.noOfNights,
    invoice.totalHours,
    invoice.localMinAmount,
    b.localBeyondKmAmount,
    b.localBeyondHourAmount,
    routeLabel(invoice),
    invoice.outstationTotalKm,
    invoice.outstationPerKmRate,
    b.outstationKmAmount,
    b.overnightAmount,
    b.nightHaltAmount,
    b.packageExtraAmount,
    invoice.tollParking,
    b.grandTotal,
    invoice.advance,
    b.balanceTotal,
    invoice.notes,
  ];
}

const INVOICE_HEADERS = [
  'Bill No.',
  'Trip type',
  'Bill Date',
  'Customer (M/s. / Mr.)',
  'Company Name',
  'Booked By',
  'Phone',
  'Address',
  'Vehicle No.',
  'Vehicle Type',
  'A.C. / Non A.C.',
  'Driver',
  'Departure Date',
  'Departure Time',
  'Arrival Date',
  'Arrival Time',
  'Starting K.M.',
  'Closing K.M.',
  'Total K.M.',
  'No. of Days',
  'No. of Nights',
  'Total Hours',
  'Local Min Amount',
  'Local Beyond Km Amount',
  'Local Beyond Hr Amount',
  'Route',
  'Outstation Total Km',
  'Outstation Rs/Km',
  'Outstation Km Amount',
  'Overnight Amount',
  'Night Halt Amount',
  'Package Extra Amount',
  'Toll / Parking',
  'Grand Total',
  'Advance',
  'Total Due',
  'Notes',
];

function buildWorkbookBytes(invoices: Invoice[], exportedAt: string, businessName: string): Uint8Array {
  const wb = XLSX.utils.book_new();

  const invoiceSheet = XLSX.utils.aoa_to_sheet([
    INVOICE_HEADERS,
    ...invoices.map(invoiceRow),
  ]);
  invoiceSheet['!cols'] = INVOICE_HEADERS.map(() => ({ wch: 16 }));
  XLSX.utils.book_append_sheet(wb, invoiceSheet, 'Invoices');

  const metaSheet = XLSX.utils.aoa_to_sheet([
    ['Exported at', exportedAt],
    ['Business', businessName],
    ['Invoice count', invoices.length],
  ]);
  XLSX.utils.book_append_sheet(wb, metaSheet, 'Info');

  const array = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Uint8Array(array);
}

async function shareExcelBytes(name: string, bytes: Uint8Array): Promise<void> {
  if (Platform.OS === 'web') {
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    const blob = new Blob([buffer], { type: EXCEL_MIME });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
    return;
  }

  const destination = new File(Paths.cache, name);
  if (destination.exists) destination.delete();
  await destination.write(bytes);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(destination.uri, {
    mimeType: EXCEL_MIME,
    UTI: 'com.microsoft.excel.xlsx',
    dialogTitle: 'Export invoices to Excel',
  });
}

/** Spreadsheet export for Excel / Google Sheets (does not replace JSON backup). */
export async function exportInvoicesExcelAndShare(): Promise<{ invoiceCount: number }> {
  const snapshot = await createBackupSnapshot();
  const exportedAt = new Date(snapshot.exportedAt).toLocaleString('en-IN');
  const businessName = snapshot.business.name.trim() || 'Siddhi Vinayak';
  const bytes = buildWorkbookBytes(snapshot.invoices, exportedAt, businessName);
  await shareExcelBytes(excelFileName(new Date(snapshot.exportedAt)), bytes);
  return { invoiceCount: snapshot.invoices.length };
}
