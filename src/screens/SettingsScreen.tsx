import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import {
  APP_BUNDLE_ID,
  APP_DISPLAY_NAME,
  APP_SUPPORT_EMAIL,
  PRIVACY_POLICY_HOSTING_HINT,
  getAndroidVersionCode,
  getAppVersion,
  getIosBuildNumber,
} from '../appInfo';
import { exportBackupAndShare, importBackupFromFile } from '../backup';
import { BrandLogo } from '../components/BrandLogo';
import { Button, Field, HeaderButton } from '../components/Form';
import { SymbolIcon } from '../components/SymbolIcon';
import { exportInvoicesExcelAndShare } from '../exportExcel';
import { PRIVACY_POLICY_SECTIONS, PRIVACY_POLICY_TITLE, PRIVACY_POLICY_UPDATED } from '../privacy';
import { loadBusiness, saveBusiness } from '../storage';
import { colors, shared } from '../theme';
import { emptyBusiness, type BusinessProfile } from '../types';

type SettingsScreenProps = {
  onBack: () => void;
};

export function SettingsScreen({ onBack }: SettingsScreenProps) {
  const [profile, setProfile] = useState<BusinessProfile>(emptyBusiness);
  const [saving, setSaving] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [importing, setImporting] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    let active = true;
    loadBusiness().then((saved) => {
      if (active) setProfile(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  function update(key: keyof BusinessProfile, value: string) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  async function onSave() {
    setSaving(true);
    try {
      const next = {
        ...profile,
        name: profile.name.trim(),
        phone: profile.phone.trim(),
        address: profile.address.trim(),
        gstin: profile.gstin.trim().toUpperCase(),
        currency: profile.currency.trim() || '₹',
        bankName: profile.bankName.trim(),
        bankBranch: profile.bankBranch.trim(),
        accountNumber: profile.accountNumber.trim(),
        ifsc: profile.ifsc.trim().toUpperCase(),
        upiId: profile.upiId.trim().toLowerCase(),
      };
      await saveBusiness(next);
      onBack();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The business details could not be saved.';
      Alert.alert('Could not save', message);
    } finally {
      setSaving(false);
    }
  }

  async function onExportBackupJson() {
    setExportingJson(true);
    try {
      const { invoiceCount } = await exportBackupAndShare();
      Alert.alert(
        'JSON backup ready',
        `Shared a restore file with ${invoiceCount} invoice${invoiceCount === 1 ? '' : 's'}. Use Import backup to load it on another phone.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The backup could not be exported.';
      Alert.alert('Export failed', message);
    } finally {
      setExportingJson(false);
    }
  }

  async function onExportExcel() {
    setExportingExcel(true);
    try {
      const { invoiceCount } = await exportInvoicesExcelAndShare();
      Alert.alert(
        'Excel file ready',
        `Shared ${invoiceCount} invoice${invoiceCount === 1 ? '' : 's'} as a spreadsheet. Open in Excel or Google Sheets.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The Excel file could not be created.';
      Alert.alert('Export failed', message);
    } finally {
      setExportingExcel(false);
    }
  }

  const exportBusy = exportingJson || exportingExcel;

  function onImportBackup() {
    Alert.alert(
      'Import backup?',
      'This replaces all invoices and business details on this phone with the backup file. Export a backup first if you need a copy of what is here now.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Choose file',
          style: 'destructive',
          onPress: () => {
            void runImport();
          },
        },
      ],
    );
  }

  async function runImport() {
    setImporting(true);
    try {
      const { invoiceCount, exportedAt } = await importBackupFromFile();
      const saved = await loadBusiness();
      setProfile(saved);
      const when = exportedAt ? new Date(exportedAt).toLocaleString('en-IN') : 'backup';
      Alert.alert(
        'Backup restored',
        `Loaded ${invoiceCount} invoice${invoiceCount === 1 ? '' : 's'} from ${when}.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The backup could not be imported.';
      if (message !== 'Import canceled.') {
        Alert.alert('Import failed', message);
      }
    } finally {
      setImporting(false);
    }
  }

  async function onContactSupport() {
    if (!APP_SUPPORT_EMAIL.trim()) {
      Alert.alert(
        'Support',
        'Contact the business that provided this app. Set APP_SUPPORT_EMAIL in src/appInfo.ts before store submit if you want a mailto link here.',
      );
      return;
    }
    const url = `mailto:${APP_SUPPORT_EMAIL.trim()}?subject=${encodeURIComponent(`${APP_DISPLAY_NAME} support`)}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      Alert.alert('Support', `Email ${APP_SUPPORT_EMAIL.trim()}`);
      return;
    }
    await Linking.openURL(url);
  }

  const versionLabel = Platform.select({
    ios: `Version ${getAppVersion()} (${getIosBuildNumber()})`,
    android: `Version ${getAppVersion()} (${getAndroidVersionCode()})`,
    default: `Version ${getAppVersion()}`,
  });

  return (
    <KeyboardAvoidingView style={shared.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[shared.body, { paddingTop: 8 }]} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <HeaderButton icon="back" onPress={onBack} accessibilityLabel="Back" />
          <View style={{ flex: 1 }}>
            <Text style={shared.title}>Business details</Text>
            <Text style={shared.subtitle}>Printed on every invoice header with your logo.</Text>
          </View>
        </View>

        <View style={[shared.card, { marginTop: 10, marginBottom: 18, alignItems: 'center', paddingVertical: 20 }]}>
          <BrandLogo variant="full" height={36} style={{ marginBottom: 12 }} />
          <Text style={{ color: colors.navy, fontWeight: '700' }}>Siddhi Vinayak branding</Text>
          <Text style={{ color: colors.muted, marginTop: 4, lineHeight: 19, textAlign: 'center' }}>
            Your logo appears on screen and as a watermark on every shared PDF.
          </Text>
        </View>

        <Field
          label="Business name"
          value={profile.name}
          onChangeText={(value) => update('name', value)}
          placeholder="Siddhi Vinayak"
          autoCapitalize="words"
        />
        <Field label="Phone" value={profile.phone} onChangeText={(value) => update('phone', value)} placeholder="9876543210" keyboardType="phone-pad" />
        <Field label="Address" value={profile.address} onChangeText={(value) => update('address', value)} placeholder="Shop 4, MG Road, Pune" multiline />
        <Field label="GSTIN" value={profile.gstin} onChangeText={(value) => update('gstin', value)} placeholder="Optional" autoCapitalize="characters" />
        <Field label="Currency symbol" value={profile.currency} onChangeText={(value) => update('currency', value)} placeholder="₹" autoCapitalize="none" />

        <View style={[shared.card, { marginBottom: 18 }]}>
          <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 16 }}>Bank &amp; UPI (on PDF)</Text>
          <Text style={{ color: colors.muted, marginTop: 6, lineHeight: 20, marginBottom: 8 }}>
            Printed on every bill. UPI QR uses the amount due (TOTAL) and your UPI ID.
          </Text>
          <Field
            label="Bank name"
            value={profile.bankName}
            onChangeText={(value) => update('bankName', value)}
            placeholder="Axis Bank"
            autoCapitalize="words"
          />
          <Field
            label="Branch"
            value={profile.bankBranch}
            onChangeText={(value) => update('bankBranch', value)}
            placeholder="Sinhgad Road"
            autoCapitalize="words"
          />
          <Field
            label="Account number"
            value={profile.accountNumber}
            onChangeText={(value) => update('accountNumber', value)}
            placeholder="916020051951478"
            keyboardType="phone-pad"
          />
          <Field
            label="IFSC"
            value={profile.ifsc}
            onChangeText={(value) => update('ifsc', value)}
            placeholder="UTIB0000828"
            autoCapitalize="characters"
          />
          <Field
            label="UPI ID"
            value={profile.upiId}
            onChangeText={(value) => update('upiId', value)}
            placeholder="sagarkashid1987@ibl"
            autoCapitalize="none"
          />
        </View>

        <View style={[shared.card, { marginBottom: 18, backgroundColor: colors.navySoft, borderColor: colors.line }]}>
          <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 16 }}>Backup invoices</Text>
          <Text style={{ color: colors.muted, marginTop: 6, lineHeight: 20 }}>
            JSON backup restores all bills on a new phone. Excel is for viewing in spreadsheets — use JSON for Import backup.
            Deleting the app removes local data unless you exported JSON first.
          </Text>
          <View style={{ height: 14 }} />
          <Button
            label={exportingJson ? 'Preparing JSON…' : 'Export backup (JSON)'}
            onPress={onExportBackupJson}
            disabled={exportBusy || importing}
            icon="share"
          />
          <View style={{ height: 10 }} />
          <Button
            label={exportingExcel ? 'Preparing Excel…' : 'Export to Excel'}
            onPress={onExportExcel}
            disabled={exportBusy || importing}
            tone="secondary"
            icon="share"
          />
          <View style={{ height: 10 }} />
          <Button
            label={importing ? 'Importing…' : 'Import backup (JSON)'}
            onPress={onImportBackup}
            disabled={exportBusy || importing}
            tone="secondary"
            icon="save"
          />
        </View>

        <View style={[shared.card, { marginBottom: 18 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <SymbolIcon name="receipt" size={16} color={colors.orange} />
            <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 16 }}>About</Text>
          </View>
          <Text style={{ color: colors.navy, fontWeight: '700' }}>{APP_DISPLAY_NAME}</Text>
          <Text style={{ color: colors.muted, marginTop: 4 }}>{versionLabel}</Text>
          <Text style={{ color: colors.muted, marginTop: 2, fontSize: 12 }}>{APP_BUNDLE_ID}</Text>
          <Text style={{ color: colors.muted, marginTop: 10, lineHeight: 20 }}>
            Offline invoice app for one business. Bills are stored only on this phone (SQLite). Use JSON backup before
            changing phones.
          </Text>
          <View style={{ height: 12 }} />
          <Button label="Privacy policy" onPress={() => setPrivacyOpen(true)} tone="secondary" icon="receipt" />
          <View style={{ height: 10 }} />
          <Button label="Contact support" onPress={onContactSupport} tone="secondary" icon="person" />
          <Text style={{ color: colors.muted, marginTop: 12, fontSize: 12, lineHeight: 18 }}>
            {PRIVACY_POLICY_HOSTING_HINT}
          </Text>
        </View>

        <Button label={saving ? 'Saving…' : 'Save details'} onPress={onSave} disabled={saving} icon="save" />
        <View style={{ height: 10 }} />
        <Button label="Cancel" onPress={onBack} tone="secondary" icon="back" />
        <View style={{ height: 24 }} />
      </ScrollView>

      <Modal visible={privacyOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPrivacyOpen(false)}>
        <SafePrivacySheet onClose={() => setPrivacyOpen(false)} />
      </Modal>
    </KeyboardAvoidingView>
  );
}

function SafePrivacySheet({ onClose }: { onClose: () => void }) {
  return (
    <View style={[shared.screen, { paddingTop: Platform.OS === 'ios' ? 12 : 0 }]}>
      <View style={[shared.body, { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8 }]}>
        <HeaderButton icon="back" onPress={onClose} accessibilityLabel="Close privacy policy" />
        <View style={{ flex: 1 }}>
          <Text style={shared.title}>{PRIVACY_POLICY_TITLE}</Text>
          <Text style={shared.subtitle}>Last updated {PRIVACY_POLICY_UPDATED}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={[shared.body, { paddingTop: 8, paddingBottom: 40 }]}>
        {PRIVACY_POLICY_SECTIONS.map((section) => (
          <View key={section.heading} style={{ marginBottom: 18 }}>
            <Text style={{ color: colors.orangeDeep, fontWeight: '700', marginBottom: 6 }}>{section.heading}</Text>
            <Text style={{ color: colors.navy, lineHeight: 22 }}>{section.body}</Text>
          </View>
        ))}
        <Pressable
          onPress={onClose}
          style={{
            marginTop: 8,
            minHeight: 48,
            borderRadius: 14,
            backgroundColor: colors.navy,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: colors.white, fontWeight: '700' }}>Close</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
