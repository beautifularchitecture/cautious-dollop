import { describe, expect, it } from 'vitest';
import { readScan } from '../src';

const gtin = '09300617053538';
const useBy = { kind: 'use_by', date: '2027-01-14' };

describe('2D codes', () => {
  it('finds the product number and date in a GS1 DataMatrix', () => {
    for (const text of [
      `01${gtin}17270114`,
      `\x1d01${gtin}1727011410ABC123`,
      `]d201${gtin}10ABC123\x1d17270114`,
      `10ABC123\x1d01${gtin}17270114`,
      `01${gtin}3103001250392210999\x1d17270114`,
      `(01)${gtin}(17)270114(10)ABC123`,
    ]) expect(readScan(text, 'datamatrix'), text).toEqual({ ok: true, gtin, packDate: useBy });
  });
  it('reads GS1 web addresses in QR codes', () => {
    expect(readScan(`https://id.gs1.org/01/${gtin}/10/ABC?17=270114`, 'qr')).toEqual({ ok: true, gtin, packDate: useBy });
    expect(readScan('https://brand.example/gtin/9300617053538', 'qr_code')).toEqual({ ok: true, gtin });
  });
  it('understands best-before, month-end and impossible dates', () => {
    expect(readScan(`01${gtin}15270200`, 'qr')).toMatchObject({ packDate: { kind: 'best_before', date: '2027-02-28' } });
    for (const d of ['271301', '270230']) expect(readScan(`01${gtin}17${d}`, 'qr')).toEqual({ ok: true, gtin });
  });
  it('ignores other square codes', () => {
    for (const text of ['https://www.cadbury.com.au/win', 'https://shop.example/01/12345', 'WIFI:S:home;;', 'hello', `01${gtin.slice(0, 13)}917270114`, '0112345', '']) {
      expect(readScan(text, 'qr'), text).toEqual({ ok: false, reason: 'not_a_product' });
    }
  });
  it('still treats bars and shop codes as before', () => {
    expect(readScan('9300617053538', 'ean13')).toEqual({ ok: true, gtin });
    expect(readScan('2000000000008', 'ean13')).toEqual({ ok: false, reason: 'in_store_code' });
    expect(readScan('9300617053538', 'datamatrix')).toEqual({ ok: true, gtin });
  });
});
