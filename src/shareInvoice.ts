import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { buildInvoiceHtml } from './invoiceHtml';
import { getLogoFullDataUri, getLogoMarkDataUri } from './logoDataUri';
import { invoiceBreakdown } from './money';
import type { BusinessProfile, Invoice } from './types';
import { generateUpiQrSvg } from './upi';

export async function shareInvoicePdf(invoice: Invoice, business: BusinessProfile): Promise<void> {
  const totals = invoiceBreakdown(invoice);
  const [mark, full, upiQrSvg] = await Promise.all([
    getLogoMarkDataUri(),
    getLogoFullDataUri(),
    generateUpiQrSvg(business, totals.balanceTotal, invoice.number),
  ]);
  const html = buildInvoiceHtml(invoice, business, { mark, full, upiQrSvg });

  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }

  const printed = await Print.printToFileAsync({
    html,
    width: 595,
    margins: { top: 0, right: 0, bottom: 0, left: 0 },
  });

  const destination = new File(Paths.cache, `${invoice.number}.pdf`);
  if (destination.exists) destination.delete();
  await new File(printed.uri).copy(destination);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('This phone cannot open the share sheet.');
  }

  await Sharing.shareAsync(destination.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `Share ${invoice.number}`,
  });
}
