import Constants from 'expo-constants';

/** User-facing app identity for About / store metadata. */
export const APP_DISPLAY_NAME = 'Siddhi Vinayak Invoice';
export const APP_BUNDLE_ID = 'com.siddhivinayak.invoice';

/**
 * Optional support contact shown in About.
 * Replace with a real email before App Store / Unlisted submit.
 */
export const APP_SUPPORT_EMAIL = '';

/** Shown on PDF invoice header (Instagram follow). */
export const BUSINESS_INSTAGRAM_HANDLE = '@siddhivinayak_tourstravels_';

/** Mobile number for GPay / PhonePe / Cred on PDF bank details. */
export const BUSINESS_PAYMENT_PHONE = '7020705066';

/**
 * Public privacy policy (GitHub Pages on Manasi-web/bill-app).
 * Paste this into App Store Connect → App Privacy / Privacy Policy URL.
 * If 404: repo Settings → Pages → enable, or make the repo Public (free Pages).
 */
export const PRIVACY_POLICY_URL =
  'https://manasi-web.github.io/bill-app/privacy-policy.html';

export const PRIVACY_POLICY_HOSTING_HINT =
  'App Store privacy URL: https://manasi-web.github.io/bill-app/privacy-policy.html';

export function getAppVersion(): string {
  return Constants.expoConfig?.version ?? '1.0.0';
}

export function getIosBuildNumber(): string {
  return Constants.expoConfig?.ios?.buildNumber ?? '1';
}

export function getAndroidVersionCode(): string {
  const code = Constants.expoConfig?.android?.versionCode;
  return code != null ? String(code) : '1';
}
