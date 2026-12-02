import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';

import { BrandLogo } from '../components/BrandLogo';
import { Button, HeaderButton } from '../components/Form';
import { amountInWords, formatMoney, invoiceBreakdown, todayLabel } from '../money';
import { shareInvoicePdf } from '../shareInvoice';
import { deleteInvoice, loadBusiness, loadInvoice } from '../storage';
import { colors, shared } from '../theme';
import { resolveTripType, tripTypeLabel } from '../trip';
import type { BusinessProfile, Invoice } from '../types';

type InvoicePreviewScreenProps = {
  invoiceId: string;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => void;
};

export function InvoicePreviewScreen({ invoiceId, onBack, onEdit, onDeleted }: InvoicePreviewScreenProps) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([loadInvoice(invoiceId), loadBusiness()]).then(([savedInvoice, savedBusiness]) => {
      if (!active) return;
      setInvoice(savedInvoice);
      setBusiness(savedBusiness);
    });
    return () => {
      active = false;
    };
  }, [invoiceId]);

  async function onShare() {
    if (!invoice || !business) return;
    setSharing(true);
    try {
      await shareInvoicePdf(invoice, business);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The PDF could not be created.';
      Alert.alert('Could not share', message);
    } finally {
      setSharing(false);
    }
  }

  function onDelete() {
    Alert.alert('Delete this invoice?', 'The PDF you already sent stays with the customer. This copy will be removed from the phone.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteInvoice(invoiceId).then(onDeleted);
        },
      },
    ]);
  }

  if (!invoice || !business) {
    return (
      <View style={[shared.screen, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.orange} />
      </View>
    );
  }

  const currency = business.currency || '₹';
  const tripType = resolveTripType(invoice);
  const totals = invoiceBreakdown(invoice);

  return (
    <ScrollView style={shared.screen} contentContainerStyle={[shared.body, { paddingTop: 8 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <HeaderButton icon="back" onPress={onBack} accessibilityLabel="Back to invoices" />
        <View style={{ flex: 1 }}>
          <Text style={shared.title}>Bill No. {invoice.number}</Text>
          <Text style={shared.subtitle}>
            {invoice.billDate || todayLabel(new Date(invoice.createdAt))}
          </Text>
        </View>
        <HeaderButton icon="edit" onPress={onEdit} accessibilityLabel="Edit invoice" />
      </View>

      <View style={[shared.card, { marginTop: 18, overflow: 'hidden', paddingTop: 0 }]}>
        <View style={{ height: 6, marginHorizontal: -16, marginBottom: 16, flexDirection: 'row' }}>
          <View style={{ flex: 1.2, backgroundColor: colors.navy }} />
          <View style={{ flex: 1, backgroundColor: colors.orange }} />
        </View>
        <BrandLogo variant="full" height={28} style={{ marginBottom: 12 }} />

        <Group title="Customer">
          <Line label="Company" value={invoice.companyName} />
          <Line label="M/s. / Mr." value={invoice.customerName} />
          <Line label="Booked by" value={invoice.bookedBy} />
          <Line label="Address" value={invoice.address} />
          <Line label="Phone" value={invoice.customerPhone} />
        </Group>

        <Group title="Vehicle">
          <Line label="Vehicle No." value={invoice.vehicleNo} />
          <Line label="Type" value={invoice.vehicleType} />
          <Line label="A.C. / Non A.C." value={invoice.acType} />
          <Line label="Driver" value={invoice.driverName} />
          <Line label="Departure" value={[invoice.departureDate, invoice.departureTime].filter(Boolean).join(' · ')} />
          <Line label="Starting K.M." value={invoice.startingKm} />
          <Line label="Arrival" value={[invoice.arrivalDate, invoice.arrivalTime].filter(Boolean).join(' · ')} />
          <Line label="Closing K.M." value={invoice.closingKm} />
        </Group>

        <Group title="Trip summary">
          <Line label="Trip type" value={tripTypeLabel(tripType)} />
          <Line label="Total K.M." value={invoice.totalKm} />
          <Line label="Days" value={invoice.noOfDays} />
          <Line label="Nights" value={invoice.noOfNights} />
          <Line label="Hours" value={invoice.totalHours} />
        </Group>

        {tripType === 'local' ? (
          <Group title="Local charges">
            <Line
              label={`Min ${invoice.localMinHours || '8'} hrs / ${invoice.localMinKm || '80'} km`}
              value={moneyOrBlank(invoice.localMinAmount, currency)}
            />
            <Line label="Beyond kms" value={moneyOrBlank(totals.localBeyondKmAmount, currency)} />
            <Line label="Beyond hours" value={moneyOrBlank(totals.localBeyondHourAmount, currency)} />
          </Group>
        ) : (
          <Group title="Outstation">
            <Line
              label="Route"
              value={[invoice.routeFrom, invoice.routeTo && `to ${invoice.routeTo}`, invoice.routeBack && `& Back ${invoice.routeBack}`]
                .filter(Boolean)
                .join(' ')}
            />
            <Line label="Avg km / days" value={[invoice.perDayAverageKm && `${invoice.perDayAverageKm} km`, invoice.outstationDays && `${invoice.outstationDays} day(s)`].filter(Boolean).join(' · ')} />
            <Line label="Total km @ rate" value={moneyOrBlank(totals.outstationKmAmount, currency)} />
            <Line label="Overnight" value={moneyOrBlank(totals.overnightAmount, currency)} />
            <Line label="Night halt" value={moneyOrBlank(totals.nightHaltAmount, currency)} />
          </Group>
        )}

        <Group title="Package">
          <Line label="Extra kms" value={moneyOrBlank(totals.packageExtraAmount, currency)} />
        </Group>

        <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 12 }} />
        <Line label="Toll / Parking" value={moneyOrBlank(invoice.tollParking, currency)} />
        <Line label="Grand Total" value={formatMoney(totals.grandTotal, currency)} />
        <Line label="Advance" value={moneyOrBlank(invoice.advance, currency)} />

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            backgroundColor: colors.orangeSoft,
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 12,
            marginTop: 12,
          }}
        >
          <Text style={{ color: colors.navy, fontSize: 18, fontWeight: '700' }}>TOTAL</Text>
          <Text style={{ color: colors.orangeDeep, fontSize: 18, fontWeight: '700' }}>
            {formatMoney(totals.balanceTotal, currency)}
          </Text>
        </View>
        <Text style={{ color: colors.muted, marginTop: 10, lineHeight: 20 }}>
          Rs. {amountInWords(totals.balanceTotal)}
        </Text>
        {invoice.notes ? <Text style={{ color: colors.muted, marginTop: 12 }}>{invoice.notes}</Text> : null}

        <Group title="Bank / UPI (on PDF)">
          <Line label="A/c holder" value={business.name.trim() || 'Siddhi Vinayak'} />
          <Line
            label="Bank"
            value={[business.bankName, business.bankBranch].filter(Boolean).join(', ')}
          />
          <Line label="A/c No." value={business.accountNumber} />
          <Line label="IFSC" value={business.ifsc} />
          <Line label="UPI" value={business.upiId} />
          <Line
            label="QR amount"
            value={totals.balanceTotal > 0 ? formatMoney(totals.balanceTotal, currency) : '—'}
          />
        </Group>
      </View>

      <View style={{ height: 18 }} />
      <Button label={sharing ? 'Preparing PDF…' : 'Share PDF'} onPress={onShare} disabled={sharing} icon="share" />
      <View style={{ height: 10 }} />
      <Button label="Edit details" onPress={onEdit} tone="secondary" icon="edit" />
      <View style={{ height: 10 }} />
      <Button label="Back to invoices" onPress={onBack} tone="secondary" icon="back" />
      <View style={{ height: 10 }} />
      <Button label="Delete invoice" onPress={onDelete} tone="danger" icon="delete" />
    </ScrollView>
  );
}

function moneyOrBlank(amount: number, currency: string): string {
  if (!amount) return '';
  return formatMoney(amount, currency);
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={{ color: colors.orangeDeep, fontWeight: '700', marginTop: 8, marginBottom: 2 }}>{title}</Text>
      {children}
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 6 }}>
      <Text style={{ color: colors.muted, flex: 1 }}>{label}</Text>
      <Text style={{ color: colors.navy, fontWeight: '600', flex: 1.2, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}
