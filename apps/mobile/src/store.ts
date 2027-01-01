import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ProductView } from '@kuya/core';
import { useSyncExternalStore } from 'react';

/** Everything personal lives here, on this device only. */
export interface HistoryItem { view: ProductView; at: number }
export interface State {
  ready: boolean;
  code: string;
  allergens: string[];
  country: 'all' | 'australia' | 'india';
  history: HistoryItem[];
  favourites: HistoryItem[];
  pending: string[];
  /** The camera was turned on before, so Scan may start it straight away. */
  camera: boolean;
}

const KEY = 'kuya:v1';
const LIMIT = 200;
let state: State = { ready: false, code: '', allergens: [], country: 'all', history: [], favourites: [], pending: [], camera: false };
const listeners = new Set<() => void>();

export const getState = () => state;
export function setState(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
  const { ready, ...saved } = state;
  if (ready) AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
}
export async function load() {
  let saved: Partial<State> = {};
  try { saved = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}'); } catch { /* start empty */ }
  state = { ...state, ...saved, ready: true };
  listeners.forEach((l) => l());
}
export const useStore = (): State => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, getState, getState);

export function remember(view: ProductView) {
  const item = { view, at: Date.now() };
  setState({
    history: [item, ...state.history.filter((h) => h.view.gtin !== view.gtin)].slice(0, LIMIT),
    favourites: state.favourites.map((f) => (f.view.gtin === view.gtin ? { ...f, view } : f)),
    pending: state.pending.filter((g) => g !== view.gtin),
  });
}
export function toggleFavourite(view: ProductView) {
  const on = state.favourites.some((f) => f.view.gtin === view.gtin);
  setState({ favourites: on ? state.favourites.filter((f) => f.view.gtin !== view.gtin) : [{ view, at: Date.now() }, ...state.favourites] });
}
export const saved = (gtin: string): HistoryItem | undefined =>
  state.history.find((h) => h.view.gtin === gtin) ?? state.favourites.find((f) => f.view.gtin === gtin);
