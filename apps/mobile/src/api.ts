import type { Kind, Nutrition, ProductSummary, ProductView } from '@kuya/core';
import { Platform } from 'react-native';
import { demo } from './demo';
import { getState } from './store';

export type LookupResult =
  | { kind: 'found'; view: ProductView }
  | { kind: 'not_found' | 'looking' | 'in_store' | 'invalid' | 'offline' | 'denied' };
export interface NewProduct { gtin: string; kind: Kind; name: string; brand?: string; quantity?: string; ingredientsText?: string; nutrition?: Nutrition }
export interface SearchResult { items: ProductSummary[]; corrected: boolean }
export interface Api {
  signIn(code: string): Promise<'ok' | 'denied' | 'offline'>;
  lookup(gtin: string, format?: string): Promise<LookupResult>;
  search(q: string, o: { kind?: Kind; country?: string; limit?: number }): Promise<SearchResult>;
  alternatives(gtin: string, country?: string): Promise<ProductSummary[]>;
  /** Throws an Error whose message can be shown. */
  readLabel<T>(part: 'ingredients' | 'nutrition', image: string): Promise<T>;
  add(p: NewProduct): Promise<{ view: ProductView } | { error: string }>;
}

export const IS_DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
// On the web the API is at the same address as the page. The phone apps need the full address.
const BASE = process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === 'web' ? '' : 'http://localhost:8787');

const call = (path: string, init: RequestInit = {}, code = getState().code) =>
  fetch(`${BASE}/v1${path}`, { ...init, headers: { Authorization: `Bearer ${code}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}) } });
const country = (c?: string) => (c && c !== 'all' ? `&country=${c}` : '');

const http: Api = {
  async signIn(code) {
    try {
      const r = await call('/session', {}, code);
      return r.ok ? 'ok' : r.status === 401 ? 'denied' : 'offline';
    } catch { return 'offline'; }
  },
  async lookup(gtin, format) {
    try {
      const r = await call(`/products/${encodeURIComponent(gtin)}${format ? `?format=${format}` : ''}`);
      if (r.status === 200) return { kind: 'found', view: await r.json() };
      const kinds = { 202: 'looking', 400: 'invalid', 401: 'denied', 404: 'not_found', 422: 'in_store' } as const;
      return { kind: kinds[r.status as keyof typeof kinds] ?? 'offline' };
    } catch { return { kind: 'offline' }; }
  },
  async search(q, o) {
    const r = await call(`/search?q=${encodeURIComponent(q)}&limit=${o.limit ?? 20}${o.kind ? `&kind=${o.kind}` : ''}${country(o.country)}`);
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  },
  async alternatives(gtin, c) {
    const r = await call(`/products/${gtin}/alternatives?${country(c).slice(1)}`);
    return r.ok ? (await r.json()).items : [];
  },
  async readLabel(part, image) {
    const r = await call('/labels', { method: 'POST', body: JSON.stringify({ part, image }) }).catch(() => null);
    if (!r) throw new Error('You’re offline. Try again when you’re connected, or type the details.');
    const body = await r.json().catch(() => null);
    if (!r.ok || !body) throw new Error(r.status === 503 || !body ? 'The photo reader is busy. Try again in a moment, or type the details.' : body.title);
    return body;
  },
  async add(p) {
    try {
      const r = await call('/products', { method: 'POST', body: JSON.stringify(p) });
      const body = await r.json();
      return r.ok ? { view: body } : { error: body.title ?? 'That could not be saved.' };
    } catch { return { error: 'You’re offline. Try again when you’re connected.' }; }
  },
};

export const api: Api = IS_DEMO ? demo : http;
