import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

let cachedMark: string | null = null;
let cachedFull: string | null = null;

async function loadDataUri(moduleId: number): Promise<string> {
  const [asset] = await Asset.loadAsync(moduleId);
  const uri = asset.localUri ?? asset.uri;
  if (!uri) {
    throw new Error('Could not load the Siddhi Vinayak logo.');
  }
  const base64 = await new File(uri).base64();
  return `data:image/png;base64,${base64}`;
}

/** Compact mark — best for PDF watermark. */
export async function getLogoMarkDataUri(): Promise<string> {
  if (!cachedMark) {
    cachedMark = await loadDataUri(require('../assets/logo-mark.png'));
  }
  return cachedMark;
}

/** Full wordmark — invoice header branding. */
export async function getLogoFullDataUri(): Promise<string> {
  if (!cachedFull) {
    cachedFull = await loadDataUri(require('../assets/logo-full.png'));
  }
  return cachedFull;
}
