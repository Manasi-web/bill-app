import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { createBackupSnapshot, restoreBackupSnapshot, type BackupSnapshot } from './storage';
import { emptyBusiness, type BusinessProfile, type Invoice } from './types';

function backupFileName(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `siddhi-vinayak-backup-${yyyy}-${mm}-${dd}.json`;
}

function isBusinessProfile(value: unknown): value is BusinessProfile {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.name === 'string' &&
    typeof row.phone === 'string' &&
    typeof row.address === 'string' &&
    typeof row.gstin === 'string' &&
    typeof row.currency === 'string'
  );
}

function parseBackup(raw: unknown): BackupSnapshot {
  if (!raw || typeof raw !== 'object') {
    throw new Error('This file is not a valid Siddhi Vinayak backup.');
  }
  const data = raw as Record<string, unknown>;
  if (data.version !== 1 || data.app !== 'siddhi-vinayak-invoice') {
    throw new Error('This backup file version is not supported.');
  }
  if (!Array.isArray(data.invoices)) {
    throw new Error('The backup file is missing invoice records.');
  }
  if (!isBusinessProfile(data.business)) {
    throw new Error('The backup file is missing business details.');
  }
  const invoiceCounter =
    typeof data.invoiceCounter === 'number' && Number.isFinite(data.invoiceCounter)
      ? data.invoiceCounter
      : 0;
  const exportedAt =
    typeof data.exportedAt === 'string' ? data.exportedAt : new Date().toISOString();

  return {
    version: 1,
    exportedAt,
    app: 'siddhi-vinayak-invoice',
    business: { ...emptyBusiness(), ...data.business },
    invoiceCounter,
    invoices: data.invoices as Invoice[],
  };
}

async function readBackupFromUri(uri: string): Promise<BackupSnapshot> {
  const file = new File(uri);
  const text = await file.text();
  return parseBackup(JSON.parse(text));
}

/** Build JSON backup and open the share sheet (Drive, WhatsApp, Files, etc.). */
export async function exportBackupAndShare(): Promise<{ invoiceCount: number }> {
  const snapshot = await createBackupSnapshot();
  const json = JSON.stringify(snapshot, null, 2);
  const name = backupFileName(new Date(snapshot.exportedAt));

  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
    return { invoiceCount: snapshot.invoices.length };
  }

  const destination = new File(Paths.cache, name);
  if (destination.exists) destination.delete();
  await destination.write(json);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(destination.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Export invoice backup',
  });

  return { invoiceCount: snapshot.invoices.length };
}

/** Pick a backup JSON file and restore invoices + business + bill counter. */
export async function importBackupFromFile(): Promise<{ invoiceCount: number; exportedAt: string }> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/json', 'public.json', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (picked.canceled || !picked.assets?.[0]?.uri) {
    throw new Error('Import canceled.');
  }

  const snapshot = await readBackupFromUri(picked.assets[0].uri);
  const invoiceCount = await restoreBackupSnapshot(snapshot);
  return { invoiceCount, exportedAt: snapshot.exportedAt };
}
