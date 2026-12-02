/**
 * In-app privacy policy for Siddhi Vinayak Invoice.
 * Keep this aligned with docs/privacy-policy.html for App Store Connect.
 */
export const PRIVACY_POLICY_TITLE = 'Privacy Policy';

export const PRIVACY_POLICY_UPDATED = '1 December 2026';

export const PRIVACY_POLICY_SECTIONS: { heading: string; body: string }[] = [
  {
    heading: 'Who we are',
    body:
      'Siddhi Vinayak Invoice is a mobile app for creating car rental / tour invoices for a single business. It is intended for business use on the device where it is installed.',
  },
  {
    heading: 'What data the app stores',
    body:
      'The app stores business profile details (name, phone, address, GSTIN) and invoice records you enter (customer names, phone numbers, trip details, amounts, notes). This information is saved only on your phone using on-device storage (SQLite).',
  },
  {
    heading: 'What we do not do',
    body:
      'The app does not create user accounts, does not require login, and does not upload invoices to our servers. We do not sell data, show ads, or use analytics SDKs that track you across other apps or websites.',
  },
  {
    heading: 'Sharing from your phone',
    body:
      'When you share a PDF, Excel file, or JSON backup, the file is created on your device and shared through the system share sheet (WhatsApp, Mail, Files, Drive, etc.). Those services are controlled by you and their own privacy policies.',
  },
  {
    heading: 'Backups and recovery',
    body:
      'Deleting the app removes local invoice data. To keep a copy, use Settings → Export backup (JSON) and save the file somewhere safe. Import backup restores that file onto the phone.',
  },
  {
    heading: 'Your choices',
    body:
      'You can edit or delete invoices in the app, clear data by deleting the app, or restore from a JSON backup you control. For questions about this policy, contact the business that provided the app.',
  },
  {
    heading: 'Children',
    body:
      'This app is designed for business invoicing and is not directed at children under 13.',
  },
  {
    heading: 'Changes',
    body:
      'If this policy changes, we will update the in-app Privacy section and the hosted privacy page used for App Store Connect.',
  },
];

export function privacyPolicyPlainText(): string {
  return [
    `${PRIVACY_POLICY_TITLE}`,
    `Last updated: ${PRIVACY_POLICY_UPDATED}`,
    '',
    ...PRIVACY_POLICY_SECTIONS.flatMap((section) => [section.heading, section.body, '']),
  ].join('\n');
}
