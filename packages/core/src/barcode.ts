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
