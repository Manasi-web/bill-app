import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getDatabase } from './db/database';
import { amountsFromDraft, parseAmount } from './money';
import { resolveTripType } from './trip';
import {
  blankInvoiceDraft,
  emptyBusiness,
  type AcType,
  type BusinessProfile,
  type Invoice,
  type InvoiceDraft,
  type TripType,
} from './types';

const LEGACY_INVOICES_V2 = 'rental-invoices-v2';
const LEGACY_INVOICES_V1 = 'rental-invoices-v1';
const LEGACY_BUSINESS = 'rental-business-v1';
const LEGACY_COUNTER = 'rental-invoice-counter-v1';

const META_MIGRATED = 'migrated_from_asyncstorage';
const META_COUNTER = 'invoice_counter';

const AMOUNT_KEYS = [
  'localMinAmount',
  'localBeyondKmRate',
  'localBeyondKmQty',
  'localBeyondHourRate',
  'localBeyondHourQty',
  'outstationTotalKm',
  'outstationPerKmRate',
  'overnightRate',
  'overnightNights',
  'nightHaltRate',
  'nightHaltNights',
  'packageExtraKmQty',
  'packageExtraKmRate',
  'tollParking',
  'advance',
] as const;

type InvoiceRow = {
  id: string;
  number: string;
  created_at: string;
  bill_date: string;
  customer_name: string;
  trip_type: string | null;
  payload: string;
};

function asAcType(value: unknown): AcType {
  if (value === 'AC' || value === 'Non AC') return value;
  return '';
}

function asTripType(value: unknown): TripType | undefined {
  if (value === 'local' || value === 'outstation') return value;
  return undefined;
}

function num(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = parseAmount(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

/** Accepts v2 invoices and migrates leftover v1 shapes. */
export function normalizeInvoice(raw: Record<string, unknown>): Invoice {
  const legacy = raw as Record<string, unknown>;
  const tripType = asTripType(legacy.tripType);
  return {
    id: str(legacy.id) || `${Date.now()}`,
    number: str(legacy.number) || '0',
    createdAt: str(legacy.createdAt) || new Date().toISOString(),
    billDate: str(legacy.billDate) || str(legacy.pickupDate) || '',
    ...(tripType ? { tripType } : {}),
    companyName: str(legacy.companyName),
    customerName: str(legacy.customerName),
    bookedBy: str(legacy.bookedBy),
    address: str(legacy.address) || str(legacy.customerAddress),
    customerPhone: str(legacy.customerPhone),
    vehicleNo: str(legacy.vehicleNo) || str(legacy.registrationNumber),
    vehicleType: str(legacy.vehicleType) || str(legacy.carName),
    acType: asAcType(legacy.acType),
    driverName: str(legacy.driverName),
    departureDate: str(legacy.departureDate) || str(legacy.pickupDate),
    departureTime: str(legacy.departureTime),
    startingKm: str(legacy.startingKm),
    arrivalDate: str(legacy.arrivalDate) || str(legacy.returnDate),
    arrivalTime: str(legacy.arrivalTime),
    closingKm: str(legacy.closingKm),
    totalKm: str(legacy.totalKm),
    noOfDays: str(legacy.noOfDays),
    noOfNights: str(legacy.noOfNights),
    totalHours: str(legacy.totalHours),
    localMinHours: str(legacy.localMinHours) || '8',
    localMinKm: str(legacy.localMinKm) || '80',
    localMinAmount: num(legacy.localMinAmount ?? legacy.packageAmount),
    localBeyondKmRate: num(legacy.localBeyondKmRate),
    localBeyondKmQty: num(legacy.localBeyondKmQty),
    localBeyondHourRate: num(legacy.localBeyondHourRate),
    localBeyondHourQty: num(legacy.localBeyondHourQty),
    routeFrom: str(legacy.routeFrom) || str(legacy.pickupLocation),
    routeTo: str(legacy.routeTo),
    routeBack: str(legacy.routeBack),
    perDayAverageKm: str(legacy.perDayAverageKm) || '300',
    outstationDays: str(legacy.outstationDays),
    outstationTotalKm: num(legacy.outstationTotalKm),
    outstationPerKmRate: num(legacy.outstationPerKmRate),
    overnightRate: num(legacy.overnightRate),
    overnightNights: num(legacy.overnightNights),
    nightHaltRate: num(legacy.nightHaltRate),
    nightHaltNights: num(legacy.nightHaltNights),
    packageExtraKmQty: num(legacy.packageExtraKmQty),
    packageExtraKmRate: num(legacy.packageExtraKmRate),
    tollParking: num(legacy.tollParking ?? legacy.extraCharges),
    advance: num(legacy.advance ?? legacy.discount),
    notes: str(legacy.notes),
  };
}

function invoiceFromRow(row: InvoiceRow): Invoice {
  try {
    const parsed = JSON.parse(row.payload) as Record<string, unknown>;
    return normalizeInvoice({
      ...parsed,
      id: row.id,
      number: row.number || str(parsed.number),
      createdAt: row.created_at || str(parsed.createdAt),
      billDate: row.bill_date || str(parsed.billDate),
      customerName: row.customer_name || str(parsed.customerName),
      tripType: row.trip_type || parsed.tripType,
    });
  } catch {
    return normalizeInvoice({
      id: row.id,
      number: row.number,
      createdAt: row.created_at,
      billDate: row.bill_date,
      customerName: row.customer_name,
      tripType: row.trip_type,
    });
  }
}

async function getMeta(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', [key]);
  return row?.value ?? null;
}

async function setMeta(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
}

async function upsertInvoice(db: SQLiteDatabase, invoice: Invoice): Promise<void> {
  const tripType = invoice.tripType ?? null;
  await db.runAsync(
    `INSERT INTO invoices (id, number, created_at, bill_date, customer_name, trip_type, payload)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       number = excluded.number,
       created_at = excluded.created_at,
       bill_date = excluded.bill_date,
       customer_name = excluded.customer_name,
       trip_type = excluded.trip_type,
       payload = excluded.payload`,
    [
      invoice.id,
      invoice.number,
      invoice.createdAt,
      invoice.billDate,
      invoice.customerName,
      tripType,
      JSON.stringify(invoice),
    ],
  );
}

async function replaceAllInvoices(db: SQLiteDatabase, invoices: Invoice[]): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM invoices');
    for (const invoice of invoices) {
      await upsertInvoice(db, invoice);
    }
  });
}

async function readLegacyInvoicesFromAsyncStorage(): Promise<Invoice[]> {
  let raw = await AsyncStorage.getItem(LEGACY_INVOICES_V2);
  if (!raw) {
    const legacy = await AsyncStorage.getItem(LEGACY_INVOICES_V1);
    if (legacy) raw = legacy;
  }
  if (!raw) return [];
  try {
    return (JSON.parse(raw) as Record<string, unknown>[]).map(normalizeInvoice);
  } catch {
    return [];
  }
}

let migrationPromise: Promise<void> | null = null;

async function migrateFromAsyncStorageIfNeeded(db: SQLiteDatabase): Promise<void> {
  if (!migrationPromise) {
    migrationPromise = (async () => {
      const migrated = await getMeta(db, META_MIGRATED);
      if (migrated === '1') return;

      const [legacyInvoices, businessRaw, counterRaw] = await Promise.all([
        readLegacyInvoicesFromAsyncStorage(),
        AsyncStorage.getItem(LEGACY_BUSINESS),
        AsyncStorage.getItem(LEGACY_COUNTER),
      ]);

      await db.withTransactionAsync(async () => {
        if (legacyInvoices.length > 0) {
          const existing = await db.getFirstAsync<{ count: number }>(
            'SELECT COUNT(*) as count FROM invoices',
          );
          if (!existing?.count) {
            for (const invoice of legacyInvoices) {
              await upsertInvoice(db, invoice);
            }
          }
        }

        if (businessRaw) {
          try {
            const profile = { ...emptyBusiness(), ...(JSON.parse(businessRaw) as BusinessProfile) };
            await db.runAsync(
              `INSERT INTO business (id, name, phone, address, gstin, currency, bank_name, bank_branch, account_number, ifsc, upi_id)
               VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(id) DO UPDATE SET
                 name = excluded.name,
                 phone = excluded.phone,
                 address = excluded.address,
                 gstin = excluded.gstin,
                 currency = excluded.currency,
                 bank_name = excluded.bank_name,
                 bank_branch = excluded.bank_branch,
                 account_number = excluded.account_number,
                 ifsc = excluded.ifsc,
                 upi_id = excluded.upi_id`,
              [
                profile.name,
                profile.phone,
                profile.address,
                profile.gstin,
                profile.currency || '₹',
                profile.bankName,
                profile.bankBranch,
                profile.accountNumber,
                profile.ifsc,
                profile.upiId,
              ],
            );
          } catch {
            // Ignore corrupt legacy business JSON.
          }
        }

        if (counterRaw) {
          const counter = Number(counterRaw);
          if (Number.isFinite(counter) && counter >= 0) {
            await setMeta(db, META_COUNTER, String(Math.floor(counter)));
          }
        }

        await setMeta(db, META_MIGRATED, '1');
      });

      await AsyncStorage.multiRemove([
        LEGACY_INVOICES_V2,
        LEGACY_INVOICES_V1,
        LEGACY_BUSINESS,
        LEGACY_COUNTER,
      ]).catch(() => {
        // Migration already succeeded in SQLite; leftover keys are harmless.
      });
    })().catch((error) => {
      migrationPromise = null;
      throw error;
    });
  }
  await migrationPromise;
}

async function readyDb(): Promise<SQLiteDatabase> {
  const db = await getDatabase();
  await migrateFromAsyncStorageIfNeeded(db);
  return db;
}

export async function loadInvoices(): Promise<Invoice[]> {
  const db = await readyDb();
  const rows = await db.getAllAsync<InvoiceRow>(
    'SELECT id, number, created_at, bill_date, customer_name, trip_type, payload FROM invoices ORDER BY created_at DESC',
  );
  return rows.map(invoiceFromRow);
}

export async function loadInvoice(id: string): Promise<Invoice | null> {
  const db = await readyDb();
  const row = await db.getFirstAsync<InvoiceRow>(
    'SELECT id, number, created_at, bill_date, customer_name, trip_type, payload FROM invoices WHERE id = ?',
    [id],
  );
  return row ? invoiceFromRow(row) : null;
}

type BusinessRow = {
  name: string;
  phone: string;
  address: string;
  gstin: string;
  currency: string;
  bank_name?: string;
  bank_branch?: string;
  account_number?: string;
  ifsc?: string;
  upi_id?: string;
};

function businessFromRow(row: BusinessRow): BusinessProfile {
  const defaults = emptyBusiness();
  return {
    ...defaults,
    name: row.name ?? '',
    phone: row.phone ?? '',
    address: row.address ?? '',
    gstin: row.gstin ?? '',
    currency: row.currency || '₹',
    bankName: row.bank_name?.trim() ? row.bank_name : defaults.bankName,
    bankBranch: row.bank_branch?.trim() ? row.bank_branch : defaults.bankBranch,
    accountNumber: row.account_number?.trim() ? row.account_number : defaults.accountNumber,
    ifsc: row.ifsc?.trim() ? row.ifsc : defaults.ifsc,
    upiId: row.upi_id?.trim() ? row.upi_id : defaults.upiId,
  };
}

export async function loadBusiness(): Promise<BusinessProfile> {
  const db = await readyDb();
  const row = await db.getFirstAsync<BusinessRow>(
    `SELECT name, phone, address, gstin, currency, bank_name, bank_branch, account_number, ifsc, upi_id
     FROM business WHERE id = 'default'`,
  );
  if (!row) return emptyBusiness();
  return businessFromRow(row);
}

export async function saveBusiness(profile: BusinessProfile): Promise<void> {
  const db = await readyDb();
  const next = { ...emptyBusiness(), ...profile };
  await db.runAsync(
    `INSERT INTO business (id, name, phone, address, gstin, currency, bank_name, bank_branch, account_number, ifsc, upi_id)
     VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       phone = excluded.phone,
       address = excluded.address,
       gstin = excluded.gstin,
       currency = excluded.currency,
       bank_name = excluded.bank_name,
       bank_branch = excluded.bank_branch,
       account_number = excluded.account_number,
       ifsc = excluded.ifsc,
       upi_id = excluded.upi_id`,
    [
      next.name,
      next.phone,
      next.address,
      next.gstin,
      next.currency || '₹',
      next.bankName.trim(),
      next.bankBranch.trim(),
      next.accountNumber.trim(),
      next.ifsc.trim().toUpperCase(),
      next.upiId.trim().toLowerCase(),
    ],
  );
}

async function nextInvoiceNumber(db: SQLiteDatabase): Promise<string> {
  const raw = await getMeta(db, META_COUNTER);
  const next = (raw ? Number(raw) : 0) + 1;
  const safe = Number.isFinite(next) && next > 0 ? Math.floor(next) : 1;
  await setMeta(db, META_COUNTER, String(safe));
  return String(safe);
}

export function draftFromInvoice(invoice: Invoice): InvoiceDraft {
  const draft = blankInvoiceDraft(invoice.billDate);
  draft.billDate = invoice.billDate;
  draft.companyName = invoice.companyName;
  draft.customerName = invoice.customerName;
  draft.bookedBy = invoice.bookedBy;
  draft.address = invoice.address;
  draft.customerPhone = invoice.customerPhone;
  draft.vehicleNo = invoice.vehicleNo;
  draft.vehicleType = invoice.vehicleType;
  draft.acType = invoice.acType;
  draft.driverName = invoice.driverName;
  draft.departureDate = invoice.departureDate;
  draft.departureTime = invoice.departureTime;
  draft.startingKm = invoice.startingKm;
  draft.arrivalDate = invoice.arrivalDate;
  draft.arrivalTime = invoice.arrivalTime;
  draft.closingKm = invoice.closingKm;
  draft.totalKm = invoice.totalKm;
  draft.noOfDays = invoice.noOfDays;
  draft.noOfNights = invoice.noOfNights;
  draft.totalHours = invoice.totalHours;
  draft.localMinHours = invoice.localMinHours || '8';
  draft.localMinKm = invoice.localMinKm || '80';
  draft.localMinAmount = invoice.localMinAmount ? String(invoice.localMinAmount) : '';
  draft.localBeyondKmRate = invoice.localBeyondKmRate ? String(invoice.localBeyondKmRate) : '';
  draft.localBeyondKmQty = invoice.localBeyondKmQty ? String(invoice.localBeyondKmQty) : '';
  draft.localBeyondHourRate = invoice.localBeyondHourRate ? String(invoice.localBeyondHourRate) : '';
  draft.localBeyondHourQty = invoice.localBeyondHourQty ? String(invoice.localBeyondHourQty) : '';
  draft.routeFrom = invoice.routeFrom;
  draft.routeTo = invoice.routeTo;
  draft.routeBack = invoice.routeBack;
  draft.perDayAverageKm = invoice.perDayAverageKm || '300';
  draft.outstationDays = invoice.outstationDays;
  draft.outstationTotalKm = invoice.outstationTotalKm ? String(invoice.outstationTotalKm) : '';
  draft.outstationPerKmRate = invoice.outstationPerKmRate ? String(invoice.outstationPerKmRate) : '';
  draft.overnightRate = invoice.overnightRate ? String(invoice.overnightRate) : '';
  draft.overnightNights = invoice.overnightNights ? String(invoice.overnightNights) : '';
  draft.nightHaltRate = invoice.nightHaltRate ? String(invoice.nightHaltRate) : '';
  draft.nightHaltNights = invoice.nightHaltNights ? String(invoice.nightHaltNights) : '';
  draft.packageExtraKmQty = invoice.packageExtraKmQty ? String(invoice.packageExtraKmQty) : '';
  draft.packageExtraKmRate = invoice.packageExtraKmRate ? String(invoice.packageExtraKmRate) : '';
  draft.tollParking = invoice.tollParking ? String(invoice.tollParking) : '';
  draft.advance = invoice.advance ? String(invoice.advance) : '';
  draft.notes = invoice.notes;
  draft.tripType = resolveTripType(invoice);
  return draft;
}

export async function saveInvoice(draft: InvoiceDraft, existingId?: string): Promise<Invoice> {
  const amounts = amountsFromDraft(draft);
  if (AMOUNT_KEYS.some((key) => Number.isNaN(amounts[key]))) {
    throw new Error('Enter amounts as numbers, for example 4500.');
  }

  const db = await readyDb();
  const fields: Omit<Invoice, 'id' | 'number' | 'createdAt'> = {
    tripType: draft.tripType,
    billDate: draft.billDate.trim(),
    companyName: draft.companyName.trim(),
    customerName: draft.customerName.trim(),
    bookedBy: draft.bookedBy.trim(),
    address: draft.address.trim(),
    customerPhone: draft.customerPhone.trim(),
    vehicleNo: draft.vehicleNo.trim().toUpperCase(),
    vehicleType: draft.vehicleType.trim(),
    acType: draft.acType,
    driverName: draft.driverName.trim(),
    departureDate: draft.departureDate.trim(),
    departureTime: draft.departureTime.trim(),
    startingKm: draft.startingKm.trim(),
    arrivalDate: draft.arrivalDate.trim(),
    arrivalTime: draft.arrivalTime.trim(),
    closingKm: draft.closingKm.trim(),
    totalKm: draft.totalKm.trim(),
    noOfDays: draft.noOfDays.trim(),
    noOfNights: draft.noOfNights.trim(),
    totalHours: draft.totalHours.trim(),
    localMinHours: draft.localMinHours.trim() || '8',
    localMinKm: draft.localMinKm.trim() || '80',
    routeFrom: draft.routeFrom.trim(),
    routeTo: draft.routeTo.trim(),
    routeBack: draft.routeBack.trim(),
    perDayAverageKm: draft.perDayAverageKm.trim() || '300',
    outstationDays: draft.outstationDays.trim(),
    notes: draft.notes.trim(),
    ...amounts,
  };

  if (existingId) {
    const existing = await loadInvoice(existingId);
    if (!existing) throw new Error('This invoice is no longer on the phone.');
    const updated: Invoice = { ...existing, ...fields };
    await upsertInvoice(db, updated);
    return updated;
  }

  const created: Invoice = {
    id: `${Date.now()}`,
    number: await nextInvoiceNumber(db),
    createdAt: new Date().toISOString(),
    ...fields,
  };
  await upsertInvoice(db, created);
  return created;
}

export async function deleteInvoice(id: string): Promise<void> {
  const db = await readyDb();
  await db.runAsync('DELETE FROM invoices WHERE id = ?', [id]);
}

export type BackupSnapshot = {
  version: 1;
  exportedAt: string;
  app: 'siddhi-vinayak-invoice';
  business: BusinessProfile;
  invoiceCounter: number;
  invoices: Invoice[];
};

export async function createBackupSnapshot(): Promise<BackupSnapshot> {
  const db = await readyDb();
  const [invoices, business, counterRaw] = await Promise.all([
    loadInvoices(),
    loadBusiness(),
    getMeta(db, META_COUNTER),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'siddhi-vinayak-invoice',
    business,
    invoiceCounter: counterRaw ? Number(counterRaw) : 0,
    invoices,
  };
}

export async function restoreBackupSnapshot(snapshot: BackupSnapshot): Promise<number> {
  const db = await readyDb();
  const invoices = snapshot.invoices.map((invoice) =>
    normalizeInvoice(invoice as unknown as Record<string, unknown>),
  );

  await replaceAllInvoices(db, invoices);
  await saveBusiness({ ...emptyBusiness(), ...snapshot.business });
  await setMeta(db, META_COUNTER, String(Math.max(0, snapshot.invoiceCounter)));
  await setMeta(db, META_MIGRATED, '1');
  return invoices.length;
}
