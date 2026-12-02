import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import { BrandLogo } from '../components/BrandLogo';
import { HeaderButton, IconButton } from '../components/Form';
import { SymbolIcon } from '../components/SymbolIcon';
import { formatMoney, invoiceTotal, todayLabel } from '../money';
import { loadBusiness, loadInvoices } from '../storage';
import { colors, shared } from '../theme';
import type { Invoice } from '../types';

type InvoiceListScreenProps = {
  onCreate: () => void;
  onOpen: (invoiceId: string) => void;
  onSettings: () => void;
};

export function InvoiceListScreen({ onCreate, onOpen, onSettings }: InvoiceListScreenProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [currency, setCurrency] = useState('₹');
  const [needsBusiness, setNeedsBusiness] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([loadInvoices(), loadBusiness()])
      .then(([savedInvoices, business]) => {
        if (!active) return;
        setInvoices(savedInvoices);
        setCurrency(business.currency || '₹');
        setNeedsBusiness(!business.name.trim());
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={shared.screen}>
      <View style={[shared.body, { paddingTop: 4, flex: 1 }]}>
        <View style={shared.hero}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <BrandLogo variant="full" height={34} style={{ marginBottom: 14 }} />
              <Text style={shared.title}>Rental Invoice</Text>
              <Text style={shared.subtitle}>Create, preview, and share PDFs with your brand on every bill.</Text>
            </View>
            <HeaderButton icon="settings" onPress={onSettings} accessibilityLabel="Business details" />
          </View>

          <View style={{ flexDirection: 'row', gap: 18, marginTop: 20 }}>
            <IconButton icon="add" label="New bill" onPress={onCreate} solid />
            <IconButton icon="business" label="Business" onPress={onSettings} />
          </View>
        </View>

        {needsBusiness ? (
          <Pressable
            onPress={onSettings}
            style={[
              shared.card,
              {
                marginTop: 18,
                marginBottom: 4,
                flexDirection: 'row',
                gap: 12,
                alignItems: 'center',
                backgroundColor: colors.orangeSoft,
                borderColor: '#F0D9A8',
              },
            ]}
          >
            <View style={shared.iconChip}>
              <SymbolIcon name="warning" size={18} color={colors.orangeDeep} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.navy, fontWeight: '700' }}>Add business details</Text>
              <Text style={{ color: colors.muted, marginTop: 3, lineHeight: 19 }}>
                Name, phone, and address print at the top of every bill.
              </Text>
            </View>
          </Pressable>
        ) : null}

        <Text style={[shared.sectionTitle, { marginTop: 22 }]}>Recent invoices</Text>

        {loading ? (
          <ActivityIndicator color={colors.orange} style={{ marginTop: 24 }} />
        ) : (
          <FlatList
            data={invoices}
            keyExtractor={(invoice) => invoice.id}
            contentContainerStyle={invoices.length === 0 ? { flexGrow: 1 } : { paddingBottom: 24 }}
            ListEmptyComponent={
              <View style={[shared.card, { alignItems: 'center', paddingVertical: 28 }]}>
                <BrandLogo variant="mark" height={48} style={{ marginBottom: 14, opacity: 0.9 }} />
                <Text style={{ color: colors.navy, fontSize: 16, fontWeight: '700' }}>No invoices yet</Text>
                <Text style={{ color: colors.muted, marginTop: 6, lineHeight: 21, textAlign: 'center' }}>
                  Tap New bill to create the first rental invoice on this phone.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.number}, ${item.customerName}`}
                onPress={() => onOpen(item.id)}
                style={({ pressed }) => [
                  shared.card,
                  {
                    marginBottom: 12,
                    opacity: pressed ? 0.88 : 1,
                    flexDirection: 'row',
                    gap: 12,
                    alignItems: 'center',
                    overflow: 'hidden',
                  },
                ]}
              >
                <View
                  style={{
                    width: 4,
                    alignSelf: 'stretch',
                    backgroundColor: colors.orange,
                    borderRadius: 4,
                    marginLeft: -4,
                  }}
                />
                <View style={[shared.iconChip, { width: 40, height: 40 }]}>
                  <SymbolIcon name="receipt" size={18} color={colors.navy} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                    <Text style={{ color: colors.navy, fontSize: 16, fontWeight: '700', flex: 1 }}>
                      {item.customerName}
                    </Text>
                    <Text style={{ color: colors.orangeDeep, fontSize: 16, fontWeight: '700' }}>
                      {formatMoney(invoiceTotal(item), currency)}
                    </Text>
                  </View>
                  <Text style={{ color: colors.muted, marginTop: 4 }}>
                    Bill {item.number} · {item.vehicleNo || item.vehicleType}
                  </Text>
                  <Text style={{ color: colors.muted, marginTop: 2 }}>{todayLabel(new Date(item.createdAt))}</Text>
                </View>
              </Pressable>
            )}
          />
        )}
      </View>
    </View>
  );
}
