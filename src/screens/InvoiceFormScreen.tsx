import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { DateField, TimeField } from '../components/DateTimeFields';
import { Button, ChoiceField, Field, FieldRow, HeaderButton } from '../components/Form';
import { SymbolIcon } from '../components/SymbolIcon';
import {
  compareBillDates,
  hoursBetween,
  inclusiveDays,
  nightsBetween,
  parseBillDate,
} from '../dates';
import {
  amountInWords,
  amountsFromDraft,
  breakdownFromAmounts,
  formatAmountPlain,
  formatMoney,
  parseAmount,
  todayBillDate,
} from '../money';
import { draftFromInvoice, loadBusiness, loadInvoice, saveInvoice } from '../storage';
import { colors, shared } from '../theme';
import { clearLocalTripFields, clearOutstationTripFields, validateTripOnSave } from '../trip';
import { blankInvoiceDraft, type AcType, type InvoiceDraft, type TripType } from '../types';

type InvoiceFormScreenProps = {
  invoiceId?: string;
  onCancel: () => void;
  onSaved: (invoiceId: string) => void;
};

function derivedTripFields(draft: InvoiceDraft): Partial<InvoiceDraft> {
  const next: Partial<InvoiceDraft> = {};

  const startKm = parseAmount(draft.startingKm);
  const endKm = parseAmount(draft.closingKm);
  if (
    draft.startingKm.trim() !== '' &&
    draft.closingKm.trim() !== '' &&
    !Number.isNaN(startKm) &&
    !Number.isNaN(endKm) &&
    endKm >= startKm
  ) {
    const total = Math.round((endKm - startKm) * 100) / 100;
    next.totalKm = String(total);
  }

  const days = inclusiveDays(draft.departureDate, draft.arrivalDate);
  const nights = nightsBetween(draft.departureDate, draft.arrivalDate);
  if (days != null) {
    next.noOfDays = String(days);
    next.outstationDays = String(days);
  }
  if (nights != null) {
    next.noOfNights = String(nights);
  }

  if (draft.departureTime.trim() && draft.arrivalTime.trim()) {
    const hours = hoursBetween(
      draft.departureDate,
      draft.departureTime,
      draft.arrivalDate,
      draft.arrivalTime,
    );
    if (hours != null) next.totalHours = String(hours);
  } else if (days != null) {
    next.totalHours = String(days * 24);
  }

  return next;
}

function withTripDerivations(draft: InvoiceDraft): InvoiceDraft {
  return { ...draft, ...derivedTripFields(draft) };
}

export function InvoiceFormScreen({ invoiceId, onCancel, onSaved }: InvoiceFormScreenProps) {
  const [draft, setDraft] = useState<InvoiceDraft>(() => blankInvoiceDraft(todayBillDate()));
  const [currency, setCurrency] = useState('₹');
  const [ready, setReady] = useState(!invoiceId);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    loadBusiness().then((business) => {
      if (active) setCurrency(business.currency || '₹');
    });
    if (!invoiceId) {
      return () => {
        active = false;
      };
    }
    loadInvoice(invoiceId).then((invoice) => {
      if (!active) return;
      if (!invoice) {
        Alert.alert('Invoice missing', 'This invoice is no longer saved on the phone.');
        onCancel();
        return;
      }
      setDraft(withTripDerivations(draftFromInvoice(invoice)));
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [invoiceId, onCancel]);

  const amounts = useMemo(() => amountsFromDraft(draft), [draft]);
  const amountsAreValid = Object.values(amounts).every((amount) => !Number.isNaN(amount));
  const totals = amountsAreValid ? breakdownFromAmounts(amounts, draft.tripType) : null;

  const dateError = useMemo(() => {
    if (!draft.departureDate || !draft.arrivalDate) return '';
    if (!parseBillDate(draft.departureDate) || !parseBillDate(draft.arrivalDate)) {
      return 'Use a valid date from the calendar.';
    }
    const cmp = compareBillDates(draft.arrivalDate, draft.departureDate);
    if (cmp != null && cmp < 0) {
      return 'Arrival date cannot be before departure date.';
    }
    return '';
  }, [draft.departureDate, draft.arrivalDate]);

  const kmError = useMemo(() => {
    if (!draft.startingKm.trim() || !draft.closingKm.trim()) return '';
    const startKm = parseAmount(draft.startingKm);
    const endKm = parseAmount(draft.closingKm);
    if (Number.isNaN(startKm) || Number.isNaN(endKm)) return 'Enter valid KM numbers.';
    if (endKm < startKm) return 'Closing K.M. cannot be less than Starting K.M.';
    return '';
  }, [draft.startingKm, draft.closingKm]);

  const phoneError = useMemo(() => {
    const phone = draft.customerPhone.trim();
    if (!phone) return '';
    if (!/^\d{10}$/.test(phone)) return 'Mobile number must be exactly 10 digits.';
    return '';
  }, [draft.customerPhone]);

  const departureMinDate = parseBillDate(draft.departureDate) ?? undefined;

  function setTripType(tripType: TripType) {
    setDraft((current) => {
      if (current.tripType === tripType) return current;
      const cleared =
        tripType === 'local'
          ? clearOutstationTripFields({ ...current, tripType })
          : clearLocalTripFields({ ...current, tripType });
      return withTripDerivations(cleared);
    });
  }

  function update(key: keyof InvoiceDraft, value: string) {
    setDraft((current) => {
      const next = { ...current, [key]: value };
      const shouldDerive =
        key === 'startingKm' ||
        key === 'closingKm' ||
        key === 'departureDate' ||
        key === 'arrivalDate' ||
        key === 'departureTime' ||
        key === 'arrivalTime';
      return shouldDerive ? withTripDerivations(next) : next;
    });
  }

  async function onSave() {
    if (!draft.customerName.trim() || !draft.vehicleNo.trim()) {
      Alert.alert('Add the bill details', 'Customer name (M/s. / Mr.) and Vehicle No. are required.');
      return;
    }
    if (phoneError) {
      Alert.alert('Check mobile number', phoneError);
      return;
    }
    if (dateError) {
      Alert.alert('Check trip dates', dateError);
      return;
    }
    if (kmError) {
      Alert.alert('Check kilometres', kmError);
      return;
    }
    if (draft.billDate && !parseBillDate(draft.billDate)) {
      Alert.alert('Check bill date', 'Select a valid bill date from the calendar.');
      return;
    }
    if (!amountsAreValid) {
      Alert.alert('Check the amounts', 'Use numbers only, for example 4500 or 4500.50.');
      return;
    }
    if (totals && totals.balanceTotal < 0) {
      Alert.alert('Check the advance', 'Advance is higher than the grand total.');
      return;
    }
    const tripCheck = validateTripOnSave(draft.tripType, amounts);
    if (!tripCheck.ok) {
      Alert.alert('Check trip type', tripCheck.message);
      return;
    }

    setSaving(true);
    try {
      const saved = await saveInvoice(withTripDerivations(draft), invoiceId);
      onSaved(saved.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The invoice could not be saved.';
      Alert.alert('Could not save', message);
    } finally {
      setSaving(false);
    }
  }

  if (!ready) return null;

  return (
    <KeyboardAvoidingView
      style={shared.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={[shared.body, { paddingTop: 8 }]} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <HeaderButton icon="back" onPress={onCancel} accessibilityLabel="Cancel" />
          <View style={{ flex: 1 }}>
            <Text style={shared.title}>{invoiceId ? 'Edit bill' : 'New bill'}</Text>
            <Text style={shared.subtitle}>Same fields as your paper Tours & Travels bill.</Text>
          </View>
        </View>

        <Section title="Bill header" icon="receipt">
          <FieldRow>
            <DateField label="Date" value={draft.billDate} onChange={(value) => update('billDate', value)} />
            <Field label="Company name" value={draft.companyName} onChangeText={(value) => update('companyName', value)} placeholder="Optional" autoCapitalize="words" />
          </FieldRow>
          <Field label="M/s. / Mr." value={draft.customerName} onChangeText={(value) => update('customerName', value)} placeholder="Customer name" autoCapitalize="words" />
          <FieldRow>
            <Field label="Booked by" value={draft.bookedBy} onChangeText={(value) => update('bookedBy', value)} placeholder="Name" autoCapitalize="words" />
            <Field
              label="Mobile number"
              value={draft.customerPhone}
              onChangeText={(value) => update('customerPhone', value)}
              placeholder="10 digits"
              keyboardType="phone-pad"
              digitsOnly
              maxLength={10}
              error={phoneError}
              hint={draft.customerPhone ? `${draft.customerPhone.length}/10` : 'Exactly 10 digits'}
            />
          </FieldRow>
          <Field label="Address" value={draft.address} onChangeText={(value) => update('address', value)} placeholder="Customer address" multiline />
        </Section>

        <Section title="Vehicle details" icon="car">
          <FieldRow>
            <Field label="Vehicle No." value={draft.vehicleNo} onChangeText={(value) => update('vehicleNo', value)} placeholder="MH-14 GL-6111" autoCapitalize="characters" />
            <Field label="Type of Vehicle" value={draft.vehicleType} onChangeText={(value) => update('vehicleType', value)} placeholder="Crysta" autoCapitalize="words" />
          </FieldRow>
          <ChoiceField
            label="A.C. / Non A.C."
            value={draft.acType || 'AC'}
            options={[
              { value: 'AC' as AcType, label: 'A.C.' },
              { value: 'Non AC' as AcType, label: 'Non A.C.' },
            ]}
            onChange={(value) => setDraft((current) => ({ ...current, acType: value }))}
          />
          <Field label="Driver's Name" value={draft.driverName} onChangeText={(value) => update('driverName', value)} placeholder="Driver Name" autoCapitalize="words" />
          <FieldRow>
            <DateField
              label="Departure Date"
              value={draft.departureDate}
              onChange={(value) => update('departureDate', value)}
            />
            <TimeField
              label="Departure Time"
              value={draft.departureTime}
              onChange={(value) => update('departureTime', value)}
            />
          </FieldRow>
          <Field
            label="Starting K.M."
            value={draft.startingKm}
            onChangeText={(value) => update('startingKm', value)}
            placeholder="0"
            keyboardType="decimal-pad"
            error={kmError}
          />
          <FieldRow>
            <DateField
              label="Arrival Date"
              value={draft.arrivalDate}
              onChange={(value) => update('arrivalDate', value)}
              minimumDate={departureMinDate}
              error={dateError}
            />
            <TimeField
              label="Arrival Time"
              value={draft.arrivalTime}
              onChange={(value) => update('arrivalTime', value)}
            />
          </FieldRow>
          <Field
            label="Closing K.M."
            value={draft.closingKm}
            onChangeText={(value) => update('closingKm', value)}
            placeholder="0"
            keyboardType="decimal-pad"
            error={kmError}
          />
        </Section>

        <Section title="Trip summary" icon="receipt">
          <ChoiceField
            label="Trip type (one bill = one trip)"
            value={draft.tripType}
            options={[
              { value: 'local' as TripType, label: 'Local trip' },
              { value: 'outstation' as TripType, label: 'Outstation trip' },
            ]}
            onChange={setTripType}
          />
          <FieldRow>
            <Field
              label="Total K.M."
              value={draft.totalKm}
              onChangeText={(value) => update('totalKm', value)}
              placeholder="Auto"
              keyboardType="decimal-pad"
              hint="Auto: Closing K.M. − Starting K.M."
            />
            <Field
              label="No. of Days"
              value={draft.noOfDays}
              onChangeText={(value) => update('noOfDays', value)}
              placeholder="Auto"
              hint="Inclusive calendar days"
            />
          </FieldRow>
          <FieldRow>
            <Field
              label="No. of Nights"
              value={draft.noOfNights}
              onChangeText={(value) => update('noOfNights', value)}
              placeholder="Auto"
              hint="Days − 1"
            />
            <Field
              label="Total Hours"
              value={draft.totalHours}
              onChangeText={(value) => update('totalHours', value)}
              placeholder="Auto"
              keyboardType="decimal-pad"
              hint="From departure → arrival"
            />
          </FieldRow>
        </Section>

        {draft.tripType === 'local' ? (
          <Section title="Local charges" icon="receipt">
            <FieldRow>
              <Field label="Min. hours" value={draft.localMinHours} onChangeText={(value) => update('localMinHours', value)} placeholder="8" keyboardType="decimal-pad" />
              <Field label="Min. kms" value={draft.localMinKm} onChangeText={(value) => update('localMinKm', value)} placeholder="80" keyboardType="decimal-pad" />
            </FieldRow>
            <Field
              label={`Minimum charges for ${draft.localMinHours || '8'} hrs & ${draft.localMinKm || '80'} kms (Rs.)`}
              value={draft.localMinAmount}
              onChangeText={(value) => update('localMinAmount', value)}
              placeholder="18000"
              keyboardType="decimal-pad"
            />
            <FieldRow>
              <Field label="Beyond kms @ Rs./km" value={draft.localBeyondKmRate} onChangeText={(value) => update('localBeyondKmRate', value)} placeholder="20" keyboardType="decimal-pad" />
              <Field label="Extra kms" value={draft.localBeyondKmQty} onChangeText={(value) => update('localBeyondKmQty', value)} placeholder="0" keyboardType="decimal-pad" />
            </FieldRow>
            <FieldRow>
              <Field label="Beyond hrs @ Rs./hr" value={draft.localBeyondHourRate} onChangeText={(value) => update('localBeyondHourRate', value)} placeholder="200" keyboardType="decimal-pad" />
              <Field label="Extra hours" value={draft.localBeyondHourQty} onChangeText={(value) => update('localBeyondHourQty', value)} placeholder="0" keyboardType="decimal-pad" />
            </FieldRow>
          </Section>
        ) : (
          <Section title="Outstation charges" icon="car">
            <FieldRow>
              <Field label="From" value={draft.routeFrom} onChangeText={(value) => update('routeFrom', value)} placeholder="Pune" autoCapitalize="words" />
              <Field label="To" value={draft.routeTo} onChangeText={(value) => update('routeTo', value)} placeholder="Mumbai" autoCapitalize="words" />
            </FieldRow>
            <Field label="& Back" value={draft.routeBack} onChangeText={(value) => update('routeBack', value)} placeholder="Pune" autoCapitalize="words" />
            <FieldRow>
              <Field label="Per day Avg. Kms" value={draft.perDayAverageKm} onChangeText={(value) => update('perDayAverageKm', value)} placeholder="300" keyboardType="decimal-pad" />
              <Field label="@ Day" value={draft.outstationDays} onChangeText={(value) => update('outstationDays', value)} placeholder="01" hint="Synced from trip days" />
            </FieldRow>
            <FieldRow>
              <Field label="Total kms" value={draft.outstationTotalKm} onChangeText={(value) => update('outstationTotalKm', value)} placeholder="900" keyboardType="decimal-pad" />
              <Field label="@ Rs. per km" value={draft.outstationPerKmRate} onChangeText={(value) => update('outstationPerKmRate', value)} placeholder="20" keyboardType="decimal-pad" />
            </FieldRow>
            <FieldRow>
              <Field label="Overnight @ Rs./night" value={draft.overnightRate} onChangeText={(value) => update('overnightRate', value)} placeholder="0" keyboardType="decimal-pad" />
              <Field label="Nights" value={draft.overnightNights} onChangeText={(value) => update('overnightNights', value)} placeholder="0" keyboardType="decimal-pad" />
            </FieldRow>
            <FieldRow>
              <Field label="Night Halt @ Rs./night" value={draft.nightHaltRate} onChangeText={(value) => update('nightHaltRate', value)} placeholder="0" keyboardType="decimal-pad" />
              <Field label="Nights" value={draft.nightHaltNights} onChangeText={(value) => update('nightHaltNights', value)} placeholder="0" keyboardType="decimal-pad" />
            </FieldRow>
          </Section>
        )}

        <Section title="Package charges" icon="receipt">
          <FieldRow>
            <Field label="Extra kms" value={draft.packageExtraKmQty} onChangeText={(value) => update('packageExtraKmQty', value)} placeholder="0" keyboardType="decimal-pad" />
            <Field label="@ Rs. per km" value={draft.packageExtraKmRate} onChangeText={(value) => update('packageExtraKmRate', value)} placeholder="0" keyboardType="decimal-pad" />
          </FieldRow>
        </Section>

        <Section title="Totals" icon="receipt">
          <Field label="Toll / Parking Charges" value={draft.tollParking} onChangeText={(value) => update('tollParking', value)} placeholder="1140" keyboardType="decimal-pad" />
          <Field label="Advance" value={draft.advance} onChangeText={(value) => update('advance', value)} placeholder="0" keyboardType="decimal-pad" />
          <Field label="Extra notes" value={draft.notes} onChangeText={(value) => update('notes', value)} placeholder="Optional" multiline />
        </Section>

        <View style={[shared.card, { marginBottom: 16, backgroundColor: colors.orangeSoft, borderColor: '#F0D9A8' }]}>
          <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 15, marginBottom: 10 }}>
            Final amount calculation
          </Text>
          {totals ? (
            <>
              {draft.tripType === 'local' ? (
                <>
                  <CalcLine label="Local minimum" value={amounts.localMinAmount} currency={currency} />
                  <CalcLine
                    label={`Local beyond km (${formatAmountPlain(amounts.localBeyondKmQty) || '0'} × ${formatAmountPlain(amounts.localBeyondKmRate) || '0'})`}
                    value={totals.localBeyondKmAmount}
                    currency={currency}
                  />
                  <CalcLine
                    label={`Local beyond hr (${formatAmountPlain(amounts.localBeyondHourQty) || '0'} × ${formatAmountPlain(amounts.localBeyondHourRate) || '0'})`}
                    value={totals.localBeyondHourAmount}
                    currency={currency}
                  />
                </>
              ) : (
                <>
                  <CalcLine
                    label={`Outstation km (${formatAmountPlain(amounts.outstationTotalKm) || '0'} × ${formatAmountPlain(amounts.outstationPerKmRate) || '0'})`}
                    value={totals.outstationKmAmount}
                    currency={currency}
                  />
                  <CalcLine
                    label={`Overnight (${formatAmountPlain(amounts.overnightNights) || '0'} × ${formatAmountPlain(amounts.overnightRate) || '0'})`}
                    value={totals.overnightAmount}
                    currency={currency}
                  />
                  <CalcLine
                    label={`Night halt (${formatAmountPlain(amounts.nightHaltNights) || '0'} × ${formatAmountPlain(amounts.nightHaltRate) || '0'})`}
                    value={totals.nightHaltAmount}
                    currency={currency}
                  />
                </>
              )}
              <CalcLine
                label={`Package extra km (${formatAmountPlain(amounts.packageExtraKmQty) || '0'} × ${formatAmountPlain(amounts.packageExtraKmRate) || '0'})`}
                value={totals.packageExtraAmount}
                currency={currency}
              />
              <View style={{ height: 1, backgroundColor: '#F0D9A8', marginVertical: 8 }} />
              <CalcLine label="Charges subtotal" value={totals.chargesSubtotal} currency={currency} bold />
              <CalcLine label="+ Toll / Parking" value={amounts.tollParking} currency={currency} />
              <CalcLine label="Grand Total" value={totals.grandTotal} currency={currency} bold />
              <CalcLine label="− Advance" value={amounts.advance} currency={currency} />
              <View style={{ height: 1, backgroundColor: '#F0D9A8', marginVertical: 8 }} />
              <Text style={shared.label}>TOTAL (amount due)</Text>
              <Text style={{ color: colors.orangeDeep, fontSize: 28, fontWeight: '700' }}>
                {formatMoney(totals.balanceTotal, currency)}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 8, lineHeight: 20 }}>
                Rs. {amountInWords(totals.balanceTotal)}
              </Text>
            </>
          ) : (
            <Text style={{ color: colors.muted }}>Enter valid amounts to see the calculation.</Text>
          )}
        </View>

        <Button label={saving ? 'Saving…' : 'Save and preview'} onPress={onSave} disabled={saving} icon="save" />
        <View style={{ height: 10 }} />
        <Button label="Cancel" onPress={onCancel} tone="secondary" icon="back" />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function CalcLine({
  label,
  value,
  currency,
  bold = false,
}: {
  label: string;
  value: number;
  currency: string;
  bold?: boolean;
}) {
  if (!value && !bold) return null;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 4 }}>
      <Text style={{ color: colors.muted, flex: 1, fontWeight: bold ? '700' : '400' }}>{label}</Text>
      <Text style={{ color: colors.navy, fontWeight: bold ? '700' : '600' }}>
        {formatMoney(value, currency)}
      </Text>
    </View>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: 'receipt' | 'car' | 'person';
  children: ReactNode;
}) {
  return (
    <View style={{ marginTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 12 }}>
        <SymbolIcon name={icon} size={16} color={colors.orange} />
        <Text style={[shared.sectionTitle, { marginTop: 0, marginBottom: 0 }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}
