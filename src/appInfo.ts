import Constants from 'expo-constants';

/** User-facing app identity for About / store metadata. */
export const APP_DISPLAY_NAME = 'Siddhi Vinayak Invoice';
export const APP_BUNDLE_ID = 'com.siddhivinayak.invoice';

/**
 * Optional support contact shown in About.
 * Replace with a real email before App Store / Unlisted submit.
 */
export const APP_SUPPORT_EMAIL = '';

/**
 * Host docs/privacy-policy.html on any public HTTPS URL
 * (GitHub Pages, Google Drive public link is weaker — prefer a real page),
 * then paste that URL into App Store Connect → App Privacy.
 */
export const PRIVACY_POLICY_HOSTING_HINT =
  'Host docs/privacy-policy.html online, then paste the URL into App Store Connect.';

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
