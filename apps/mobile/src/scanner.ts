import { readScan } from '@kuya/core';
import { Platform } from 'react-native';

export const FORMATS = ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr', 'datamatrix'] as const;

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
  const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'qr_code', 'data_matrix'] });
  const hits = await detector.detect(file);
  // A pack may also carry a shop's own code or an advertising QR code. Prefer one that is a product, and one with a date.
  const ranked = hits.map((h) => ({ h, r: readScan(h.rawValue, h.format) }));
  const hit = (ranked.find((x) => x.r.ok && x.r.packDate) ?? ranked.find((x) => x.r.ok) ?? ranked[0])?.h;
  return hit ? { data: hit.rawValue, format: hit.format } : null;
}

/** Web only: browsers may start at 640x480, too coarse for a barcode at arm's length. Ask for a sharper, self-focusing picture. */
export function sharpenCamera() {
  if (Platform.OS !== 'web') return;
  const stream = document.querySelector('video')?.srcObject;
  const track = stream instanceof MediaStream ? stream.getVideoTracks()[0] : undefined;
  if (!track) return;
  const wanted = { width: { ideal: 1920 }, height: { ideal: 1080 } };
  // Focus mode is a newer option that some browsers refuse, so try it second.
  track.applyConstraints(wanted).then(() => track.applyConstraints({ ...wanted, advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] })).catch(() => {});
}
