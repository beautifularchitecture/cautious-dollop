export type BarcodeResult =
  | { ok: true; gtin: string }
  | { ok: false; reason: 'invalid_barcode' | 'in_store_code' };

function checkDigitOk(digits: string): boolean {
  let sum = 0;
  for (let i = digits.length - 2, weight = 3; i >= 0; i--, weight = 4 - weight) sum += Number(digits[i]) * weight;
  return (10 - (sum % 10)) % 10 === Number(digits[digits.length - 1]);
}

/** Expand an 8-digit UPC-E code to 12-digit UPC-A. */
export function expandUpcE(code: string): string | null {
  if (!/^[01]\d{7}$/.test(code)) return null;
  const [n, a, b, c, d, e, last, check] = code.split('') as [string, string, string, string, string, string, string, string];
  const body =
    last <= '2' ? `${a}${b}${last}0000${c}${d}${e}`
    : last === '3' ? `${a}${b}${c}00000${d}${e}`
    : last === '4' ? `${a}${b}${c}${d}00000${e}`
    : `${a}${b}${c}${d}${e}0000${last}`;
  return n + body + check;
}

/** Normalise EAN-13, EAN-8, UPC-A, UPC-E or GTIN-14 to 14 digits. `format` is the scanner's label when known. */
export function parseBarcode(input: string, format?: string): BarcodeResult {
  const digits = input.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(digits)) return { ok: false, reason: 'invalid_barcode' };
  let code = digits;
  if (format === 'upc_e' && code.length === 8) {
    const expanded = expandUpcE(code);
    if (!expanded) return { ok: false, reason: 'invalid_barcode' };
    code = expanded;
  }
  if (![8, 12, 13, 14].includes(code.length)) return { ok: false, reason: 'invalid_barcode' };
  if (!checkDigitOk(code)) {
    // Typed by hand, an 8-digit code may be UPC-E rather than EAN-8.
    const expanded = code.length === 8 ? expandUpcE(code) : null;
    if (!expanded || !checkDigitOk(expanded)) return { ok: false, reason: 'invalid_barcode' };
    code = expanded;
  }
  const gtin = code.padStart(14, '0');
  // EAN-13 prefixes 02 and 20-29 are printed by shops and mean different things in each one.
  if (/^000000/.test(gtin) === false && /^0(02|2\d)/.test(gtin)) return { ok: false, reason: 'in_store_code' };
  return { ok: true, gtin };
}

/** The form printed under the bars, and the one Open Food Facts uses. */
export function displayBarcode(gtin: string): string {
  const trimmed = gtin.replace(/^0+/, '');
  if (trimmed.length <= 8) return trimmed.padStart(8, '0');
  return trimmed.padStart(13, '0');
}

/** A date in a 2D code, as YYYY-MM-DD. */
export interface PackDate { kind: 'use_by' | 'best_before'; date: string }
export type ScanResult =
  | { ok: true; gtin: string; packDate?: PackDate }
  | { ok: false; reason: 'invalid_barcode' | 'in_store_code' | 'not_a_product' };

const isSquare = (format?: string) => /^(qr|qr_code|datamatrix|data_matrix)$/.test(format ?? '');

/** GS1 fields by their number. Returns null when the text is not GS1. */
function gs1Fields(text: string): Map<string, string> | null {
  const fields = new Map<string, string>();
  // GS1 Digital Link: a web address holding the number, such as https://example.com/01/09300617053538?17=270114
  const link = /^https?:\/\/[^/?#]+(\/[^?#]*)?(?:\?([^#]*))?/i.exec(text);
  if (link) {
    const number = /\/(?:01|gtin)\/(\d{8}|\d{12,14})(?:\/|$)/.exec(link[1] ?? '');
    if (!number) return null;
    fields.set('01', number[1]!);
    for (const pair of (link[2] ?? '').split(/[&;]/)) { const [k, v] = pair.split('='); if (k && v) fields.set(k, v); }
    return fields;
  }
  if (/^\(\d{2,4}\)/.test(text)) {
    for (const [, k, v] of text.matchAll(/\((\d{2,4})\)([^(]*)/g)) if (!fields.has(k!)) fields.set(k!, v!.trim());
    return fields;
  }
  // Fields run together. Some have a fixed length; the rest end at a separator (character 29).
  let rest = text.replace(/^\][dQ]\d/, '').replace(/^\x1d+/, '');
  while (rest) {
    const ai = /^\d\d/.exec(rest)?.[0];
    if (!ai) return null;
    const size = ai === '00' ? 18 : /^0[1-3]$/.test(ai) ? 14 : ai === '04' ? 16 : /^1[1-9]$/.test(ai) ? 6 : ai === '20' ? 2 : /^3[1-6]$/.test(ai) ? 8 : ai === '41' ? 14 : 0;
    if (size) {
      const value = rest.slice(2, 2 + size);
      if (!/^\d+$/.test(value) || value.length < size) return null;
      if (!fields.has(ai)) fields.set(ai, value);
      rest = rest.slice(2 + size).replace(/^\x1d/, '');
    } else {
      const end = rest.indexOf('\x1d');
      rest = end < 0 ? '' : rest.slice(end + 1);
    }
  }
  return fields;
}

function packDate(fields: Map<string, string>): PackDate | undefined {
  for (const [ai, kind] of [['17', 'use_by'], ['15', 'best_before']] as const) {
    const m = /^(\d\d)(\d\d)(\d\d)$/.exec(fields.get(ai) ?? '');
    if (!m) continue;
    const [year, month] = [2000 + Number(m[1]), Number(m[2])];
    if (month < 1 || month > 12) continue;
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const day = Number(m[3]) || last; // 00 means the end of the month
    if (day <= last) return { kind, date: `${year}-${m[2]}-${String(day).padStart(2, '0')}` };
  }
  return undefined;
}

/** Read what a camera saw: the usual bars, or a GS1 DataMatrix or QR code with the same number inside. */
export function readScan(data: string, format?: string): ScanResult {
  if (!isSquare(format)) return parseBarcode(data, format);
  const text = data.trim();
  // Some packs simply hold the plain number.
  const fields = /^(\d{8}|\d{12,14})$/.test(text) ? new Map([['01', text]]) : gs1Fields(text);
  const number = fields?.get('01');
  if (!fields || !number) return { ok: false, reason: 'not_a_product' };
  const code = parseBarcode(number);
  // A code that fails its check digit is some other kind of square code.
  if (!code.ok) return { ok: false, reason: code.reason === 'in_store_code' ? code.reason : 'not_a_product' };
  const date = packDate(fields);
  return date ? { ...code, packDate: date } : code;
}
