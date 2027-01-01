import { Platform } from 'react-native';

export const FORMATS = ['ean13', 'ean8', 'upc_a', 'upc_e'] as const;

/** iPhone browsers have no barcode reader of their own, so one is served with the site. */
export async function prepareScanner() {
  if (Platform.OS !== 'web') return;
  const { prepareZXingModule } = await import('barcode-detector/ponyfill');
  prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? new URL('zxing_reader.wasm', document.baseURI).href : prefix + path) } });
}

/** Web only: read a barcode from a photo. */
export async function readPhoto(file: Blob): Promise<{ data: string; format: string } | null> {
  await prepareScanner();
  const { BarcodeDetector } = await import('barcode-detector/ponyfill');
  const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
  const [hit] = await detector.detect(file);
  return hit ? { data: hit.rawValue, format: hit.format } : null;
}
