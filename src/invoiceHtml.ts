import {
  amountInWords,
  formatAmountPlain,
  invoiceBreakdown,
} from './money';
import { BUSINESS_INSTAGRAM_HANDLE, BUSINESS_PAYMENT_PHONE } from './appInfo';
import {
  CRED_ICON_SVG,
  GPAY_ICON_SVG,
  INSTAGRAM_ICON_SVG,
  PHONEPE_ICON_SVG,
} from './invoiceIcons';
import { INVOICE_TERMS } from './invoiceTerms';
import { resolveTripType } from './trip';
import type { BusinessProfile, Invoice } from './types';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cell(value: string): string {
  return escapeHtml(value || '');
}

function amt(value: number): string {
  return value ? escapeHtml(formatAmountPlain(value)) : '';
}

export function buildInvoiceHtml(
  invoice: Invoice,
  business: BusinessProfile,
  logos?: { mark?: string; full?: string; upiQrSvg?: string | null },
): string {
  const businessName = business.name.trim() || 'Shri Siddhivinayak Tours & Travels';
  const tripType = resolveTripType(invoice);
  const totals = invoiceBreakdown(invoice);
  const accountHolder = businessName;
  const bankName = business.bankName.trim() || 'Axis Bank';
  const bankBranch = business.bankBranch.trim() || 'Sinhgad Road';
  const accountNumber = business.accountNumber.trim() || '916020051951478';
  const ifsc = business.ifsc.trim().toUpperCase() || 'UTIB0000828';
  const paymentPhone = BUSINESS_PAYMENT_PHONE;
  const payAmountLabel =
    totals.balanceTotal > 0 ? formatAmountPlain(totals.balanceTotal) : formatAmountPlain(0);

  const watermark = logos?.mark
    ? `<div class="watermark" aria-hidden="true"><img src="${logos.mark}" alt="" /></div>`
    : '';

  const headerLogo = logos?.full
    ? `<img class="brand-logo" src="${logos.full}" alt="${escapeHtml(businessName)}" />`
    : `<div class="biz-title">${escapeHtml(businessName)}</div>`;

  const routeLine = [
    invoice.routeFrom ? `${invoice.routeFrom} to` : '_______ to',
    invoice.routeTo || '_______',
    '& Back',
    invoice.routeBack || '_______',
  ].join(' ');

  const localChargeRows =
    tripType === 'local'
      ? `
      <tr><td class="section" colspan="2">LOCAL CHARGES</td></tr>
      <tr>
        <td>Minimum charges for ${cell(invoice.localMinHours || '8')} hrs. &amp; ${cell(invoice.localMinKm || '80')} kms.</td>
        <td class="right">${amt(invoice.localMinAmount)}</td>
      </tr>
      <tr>
        <td>Beyond ${cell(invoice.localMinKm || '80')} kms. @ Rs. ${amt(invoice.localBeyondKmRate) || '____'} per Km.${invoice.localBeyondKmQty ? ` × ${formatAmountPlain(invoice.localBeyondKmQty)} km` : ''}</td>
        <td class="right">${amt(totals.localBeyondKmAmount)}</td>
      </tr>
      <tr>
        <td>Beyond ${cell(invoice.localMinHours || '8')} hrs. @ Rs. ${amt(invoice.localBeyondHourRate) || '____'} per hr.${invoice.localBeyondHourQty ? ` × ${formatAmountPlain(invoice.localBeyondHourQty)} hr` : ''}</td>
        <td class="right">${amt(totals.localBeyondHourAmount)}</td>
      </tr>`
      : '';

  const outstationChargeRows =
    tripType === 'outstation'
      ? `
      <tr><td class="section" colspan="2">OUTSTATION CHARGES</td></tr>
      <tr>
        <td>Route: ${escapeHtml(routeLine)}</td>
        <td class="right"></td>
      </tr>
      <tr>
        <td>Per day Average Kms: ${cell(invoice.perDayAverageKm) || '____'} &nbsp; @ Day: ${cell(invoice.outstationDays) || '____'}</td>
        <td class="right"></td>
      </tr>
      <tr>
        <td>Total kms: ${invoice.outstationTotalKm ? formatAmountPlain(invoice.outstationTotalKm) : '____'} &nbsp; @ Rs. ${invoice.outstationPerKmRate ? formatAmountPlain(invoice.outstationPerKmRate) : '____'}</td>
        <td class="right">${amt(totals.outstationKmAmount)}</td>
      </tr>
      <tr>
        <td>Overnight Charges @ Rs. ${invoice.overnightRate ? formatAmountPlain(invoice.overnightRate) : '____'} &nbsp; @ per night ${invoice.overnightNights ? formatAmountPlain(invoice.overnightNights) : '____'}</td>
        <td class="right">${amt(totals.overnightAmount)}</td>
      </tr>
      <tr>
        <td>Nights Halt @ Rs. ${invoice.nightHaltRate ? formatAmountPlain(invoice.nightHaltRate) : '____'} &nbsp; @ per Nights ${invoice.nightHaltNights ? formatAmountPlain(invoice.nightHaltNights) : '____'}</td>
        <td class="right">${amt(totals.nightHaltAmount)}</td>
      </tr>`
      : '';

  const termsListHtml = INVOICE_TERMS.map((line) => `<li>${escapeHtml(line)}</li>`).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body {
      color: #002f6c;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 10.5px;
      line-height: 1.24;
      background: #ffffff;
    }
    @page { size: A4 portrait; margin: 7mm; }
    html, body { margin: 0; padding: 0; height: auto; }
    .sheet { position: relative; }
    .watermark {
      position: absolute;
      top: 0; left: 0; right: 0; bottom: 0;
      display: flex; align-items: center; justify-content: center;
      pointer-events: none; z-index: 0;
      overflow: hidden;
    }
    .watermark img { width: 70%; max-width: 400px; opacity: 0.07; transform: rotate(-16deg); }
    .content { position: relative; z-index: 1; }
    .banner {
      height: 6px;
      background: linear-gradient(90deg, #002f6c 0%, #002f6c 55%, #dc9200 55%, #dc9200 100%);
      margin: 0 0 7px;
    }
    .brand-logo { display: block; height: 30px; width: auto; max-width: 240px; }
    .biz-title { font-size: 15px; font-weight: 700; color: #002f6c; }
    .biz-meta { color: #5a6b82; margin-top: 2px; font-size: 9.5px; line-height: 1.28; }
    .biz-instagram {
      display: flex;
      align-items: center;
      gap: 5px;
      color: #b87800;
      font-weight: 600;
      margin-top: 3px;
    }
    .ig-icon { display: block; flex-shrink: 0; }
    .top { display: flex; justify-content: space-between; gap: 10px; align-items: flex-start; margin-bottom: 7px; }
    .bill-box { text-align: right; min-width: 128px; }
    .bill-box .label { color: #dc9200; font-weight: 700; letter-spacing: 1px; font-size: 9px; }
    .bill-box .value { font-size: 16px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; }
    .grid td, .grid th, .charges td, .charges th, .totals td {
      border: 1px solid #002f6c;
      padding: 3px 5px;
      vertical-align: top;
    }
    .head { background: #e8eef7; font-weight: 700; color: #002f6c; }
    .section { background: #fff6e5; font-weight: 700; color: #b87800; text-align: center; letter-spacing: 0.4px; }
    .muted { color: #5a6b82; }
    .right { text-align: right; white-space: nowrap; width: 90px; }
    .w20 { width: 20%; }
    .w25 { width: 25%; }
    .w33 { width: 33.33%; }
    .w50 { width: 50%; }
    .mt { margin-top: 5px; }
    .words {
      margin-top: 5px; border: 1px solid #002f6c; padding: 4px 7px;
      font-weight: 600;
    }
    .footer-pay {
      margin-top: 5px;
      display: flex;
      justify-content: space-between;
      gap: 10px;
      align-items: stretch;
      font-size: 9.5px;
    }
    .pay-block {
      flex: 1;
      border: 1px solid #002f6c;
      border-radius: 6px;
      padding: 5px 7px;
      background: #f8fafc;
    }
    .pay-block .title { color: #b87800; font-weight: 700; letter-spacing: 0.3px; margin-bottom: 3px; font-size: 10px; }
    .pay-grid {
      display: table;
      width: 100%;
      border-collapse: collapse;
    }
    .pay-grid .row { display: table-row; }
    .pay-grid .label,
    .pay-grid .value {
      display: table-cell;
      padding: 2px 0;
      vertical-align: top;
      color: #002f6c;
    }
    .pay-grid .label { width: 72px; color: #5a6b82; padding-right: 8px; white-space: nowrap; }
    .pay-apps {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .pay-icon { display: block; flex-shrink: 0; vertical-align: middle; }
    .pay-phone { font-weight: 700; color: #002f6c; letter-spacing: 0.2px; }
    .upi-wrap {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-top: 4px;
      padding-top: 4px;
      border-top: 1px dashed #d9e2ef;
    }
    .upi-qr {
      width: 70px; height: 70px; flex-shrink: 0;
      border: 1px solid #d9e2ef; background: #fff; padding: 2px;
    }
    .upi-qr svg { width: 100%; height: 100%; display: block; }
    .upi-meta { font-size: 9px; color: #002f6c; line-height: 1.32; }
    .sign-col {
      width: 148px;
      flex-shrink: 0;
      text-align: center;
      border: 1px solid #002f6c;
      border-radius: 6px;
      padding: 5px 7px;
      background: #ffffff;
    }
    .sign-col .for {
      color: #002f6c;
      font-weight: 600;
      text-align: right;
      font-size: 9px;
      margin-bottom: 6px;
    }
    .sign-space {
      margin-top: 2px;
      height: 48px;
    }
    .sign-col .line {
      margin-top: 4px;
      font-weight: 600;
      color: #5a6b82;
      text-align: right;
      font-size: 9px;
    }
    .terms {
      margin-top: 5px;
      border-top: 1px solid #d9e2ef;
      padding-top: 4px;
      color: #5a6b82;
    }
    .terms-title {
      font-size: 9.5px;
      font-weight: 700;
      color: #002f6c;
      margin-bottom: 3px;
    }
    .terms-list {
      margin: 0;
      padding-left: 14px;
      font-size: 8.75px;
      line-height: 1.3;
      columns: 2;
      column-gap: 14px;
    }
    .terms-list li {
      margin-bottom: 2px;
      break-inside: avoid;
      padding-right: 4px;
    }
  </style>
</head>
<body>
  <div class="sheet">
  ${watermark}
  <div class="content">
    <div class="banner"></div>
    <div class="top">
      <div>
        ${headerLogo}
        <div class="biz-meta">${escapeHtml(business.address)}</div>
        <div class="biz-meta">${escapeHtml(business.phone)}${business.gstin ? ` · GSTIN ${escapeHtml(business.gstin)}` : ''}</div>
        <div class="biz-meta biz-instagram">${INSTAGRAM_ICON_SVG}<span>${escapeHtml(BUSINESS_INSTAGRAM_HANDLE)}</span></div>
      </div>
      <div class="bill-box">
        <div class="label">BILL NO.</div>
        <div class="value">${escapeHtml(invoice.number)}</div>
        <div class="muted" style="margin-top:4px;">Date: ${cell(invoice.billDate)}</div>
      </div>
    </div>

    <table class="grid">
      <tr>
        <td class="w50"><span class="muted">Company Name</span><br/><strong>${cell(invoice.companyName)}</strong></td>
        <td class="w50"><span class="muted">M/s. / Mr.</span><br/><strong>${cell(invoice.customerName)}</strong></td>
      </tr>
      <tr>
        <td><span class="muted">Booked by</span><br/><strong>${cell(invoice.bookedBy)}</strong></td>
        <td><span class="muted">Address</span><br/><strong>${cell(invoice.address)}</strong>${invoice.customerPhone ? `<div class="muted">${escapeHtml(invoice.customerPhone)}</div>` : ''}</td>
      </tr>
    </table>

    <table class="grid mt">
      <tr class="head">
        <td class="w25">Vehicle No.</td>
        <td class="w25">Type of Vehicle</td>
        <td class="w25">A.C. / Non A.C.</td>
        <td class="w25">Driver's Name</td>
      </tr>
      <tr>
        <td><strong>${cell(invoice.vehicleNo)}</strong></td>
        <td>${cell(invoice.vehicleType)}</td>
        <td>${cell(invoice.acType)}</td>
        <td>${cell(invoice.driverName)}</td>
      </tr>
      <tr class="head">
        <td>Date</td>
        <td>Departure Time</td>
        <td colspan="2">Starting K.M.</td>
      </tr>
      <tr>
        <td>${cell(invoice.departureDate)}</td>
        <td>${cell(invoice.departureTime)}</td>
        <td colspan="2">${cell(invoice.startingKm)}</td>
      </tr>
      <tr class="head">
        <td>Date</td>
        <td>Arrival Time</td>
        <td colspan="2">Closing K.M.</td>
      </tr>
      <tr>
        <td>${cell(invoice.arrivalDate)}</td>
        <td>${cell(invoice.arrivalTime)}</td>
        <td colspan="2">${cell(invoice.closingKm)}</td>
      </tr>
      <tr>
        <td><span class="muted">Total K.M.</span><br/><strong>${cell(invoice.totalKm)}</strong></td>
        <td><span class="muted">No. of Days</span><br/><strong>${cell(invoice.noOfDays)}</strong></td>
        <td><span class="muted">No. of Nights</span><br/><strong>${cell(invoice.noOfNights)}</strong></td>
        <td><span class="muted">Total Hours</span><br/><strong>${cell(invoice.totalHours)}</strong></td>
      </tr>
    </table>

    <table class="charges mt">
      <tr class="head">
        <th style="text-align:left;">Particulars</th>
        <th class="right">Rs.</th>
      </tr>

      ${localChargeRows}
      ${outstationChargeRows}

      <tr><td class="section" colspan="2">PACKAGE CHARGES</td></tr>
      <tr>
        <td>Extra kms. ${invoice.packageExtraKmQty ? formatAmountPlain(invoice.packageExtraKmQty) : '____'} &nbsp; @ Rs. ${invoice.packageExtraKmRate ? formatAmountPlain(invoice.packageExtraKmRate) : '____'}</td>
        <td class="right">${amt(totals.packageExtraAmount)}</td>
      </tr>
    </table>

    <table class="totals mt">
      <tr>
        <td>Toll / Parking Charges</td>
        <td class="right">${amt(invoice.tollParking)}</td>
      </tr>
      <tr class="head">
        <td>Grand Total</td>
        <td class="right">${escapeHtml(formatAmountPlain(totals.grandTotal) || '0')}</td>
      </tr>
      <tr>
        <td>Advance</td>
        <td class="right">${amt(invoice.advance)}</td>
      </tr>
      <tr class="head">
        <td>TOTAL</td>
        <td class="right">${escapeHtml(formatAmountPlain(totals.balanceTotal) || '0')}</td>
      </tr>
    </table>

    <div class="words">Rs. ${escapeHtml(amountInWords(totals.balanceTotal))}</div>
    ${invoice.notes ? `<div class="mt muted"><strong>Notes:</strong> ${escapeHtml(invoice.notes)}</div>` : ''}

    <div class="footer-pay">
      <div class="pay-block">
        <div class="title">BANK / UPI DETAILS</div>
        <div class="pay-grid">
          <div class="row"><div class="label">A/c holder</div><div class="value">${escapeHtml(accountHolder)}</div></div>
          <div class="row"><div class="label">Bank</div><div class="value">${escapeHtml(bankName)}${bankBranch ? `, ${escapeHtml(bankBranch)}` : ''}</div></div>
          <div class="row"><div class="label">A/c No.</div><div class="value">${escapeHtml(accountNumber)}</div></div>
          <div class="row"><div class="label">IFSC</div><div class="value">${escapeHtml(ifsc)}</div></div>
          <div class="row"><div class="label">Pay on</div><div class="value"><div class="pay-apps">${GPAY_ICON_SVG}${PHONEPE_ICON_SVG}${CRED_ICON_SVG}<span class="pay-phone">${escapeHtml(paymentPhone)}</span></div></div></div>
        </div>
        ${
          logos?.upiQrSvg
            ? `<div class="upi-wrap">
          <div class="upi-qr">${logos.upiQrSvg}</div>
          <div class="upi-meta">
            <strong>Scan to pay</strong><br/>
            Amount due: ₹${escapeHtml(payAmountLabel)}<br/>
            GPay / PhonePe / BHIM<br/>
            Bill No. ${escapeHtml(invoice.number)}
          </div>
        </div>`
            : ''
        }
      </div>
      <div class="sign-col">
        <div class="for">For ${escapeHtml(businessName)}</div>
        <div class="sign-space"></div>
        <div class="line">Authorised Signature</div>
      </div>
    </div>

    <div class="terms">
      <div class="terms-title">Terms &amp; Conditions</div>
      <ol class="terms-list">${termsListHtml}</ol>
    </div>
  </div>
  </div>
</body>
</html>`;
}
