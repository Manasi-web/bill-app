import * as SQLite from 'expo-sqlite';

const DB_NAME = 'siddhi-vinayak-invoice.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY NOT NULL,
  number TEXT NOT NULL,
  created_at TEXT NOT NULL,
  bill_date TEXT NOT NULL DEFAULT '',
  customer_name TEXT NOT NULL DEFAULT '',
  trip_type TEXT,
  payload TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices (created_at);
CREATE INDEX IF NOT EXISTS idx_invoices_bill_date ON invoices (bill_date);
CREATE INDEX IF NOT EXISTS idx_invoices_customer_name ON invoices (customer_name);

CREATE TABLE IF NOT EXISTS business (
  id TEXT PRIMARY KEY NOT NULL CHECK (id = 'default'),
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT '₹',
  bank_name TEXT NOT NULL DEFAULT '',
  bank_branch TEXT NOT NULL DEFAULT '',
  account_number TEXT NOT NULL DEFAULT '',
  ifsc TEXT NOT NULL DEFAULT '',
  upi_id TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

const BUSINESS_COLUMN_MIGRATIONS: { name: string; sqlType: string }[] = [
  { name: 'bank_name', sqlType: "TEXT NOT NULL DEFAULT ''" },
  { name: 'bank_branch', sqlType: "TEXT NOT NULL DEFAULT ''" },
  { name: 'account_number', sqlType: "TEXT NOT NULL DEFAULT ''" },
  { name: 'ifsc', sqlType: "TEXT NOT NULL DEFAULT ''" },
  { name: 'upi_id', sqlType: "TEXT NOT NULL DEFAULT ''" },
];

async function ensureBusinessPaymentColumns(db: SQLite.SQLiteDatabase): Promise<void> {
  const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(business)');
  const existing = new Set(cols.map((col) => col.name));
  for (const column of BUSINESS_COLUMN_MIGRATIONS) {
    if (existing.has(column.name)) continue;
    await db.execAsync(`ALTER TABLE business ADD COLUMN ${column.name} ${column.sqlType}`);
  }
}

/** Open (or reuse) the on-device SQLite database and ensure tables exist. */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(SCHEMA_SQL);
      await ensureBusinessPaymentColumns(db);
      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}
