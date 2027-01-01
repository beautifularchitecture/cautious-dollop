import type { Band, Tier } from '@kuya/core';
import { useSyncExternalStore } from 'react';
import { Platform, useColorScheme } from 'react-native';

const light = {
  ink: '#14211F', muted: '#53635F', surface: '#FFFFFF', canvas: '#EEF2F1', line: '#D3DCD9', brand: '#0B5563', onBrand: '#FFFFFF',
  great: '#187547', good: '#576F10', limited: '#A85A00', poor: '#B3261E', alert: '#7A1237', onAlert: '#FFFFFF', track: '#DDE4E2',
};
const dark: typeof light = {
  ink: '#EEF3F2', muted: '#A3B3AF', surface: '#182321', canvas: '#0E1615', line: '#2D3B38', brand: '#7CC7D6', onBrand: '#0E1615',
  great: '#4CC486', good: '#A9C653', limited: '#F0A546', poor: '#FF8A80', alert: '#F7A6C1', onAlert: '#2B0614', track: '#2D3B38',
};
export type Theme = typeof light;

const forced = () => (Platform.OS === 'web' ? document.documentElement.dataset.theme : undefined);
const watch = (changed: () => void) => {
  if (Platform.OS !== 'web') return () => {};
  const o = new MutationObserver(changed);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => o.disconnect();
};
/** The device setting, unless the page around us (the preview) says otherwise. */
export function useDark(): boolean {
  const device = useColorScheme();
  const page = useSyncExternalStore(watch, forced, forced);
  return (page ?? device) === 'dark';
}
export const useTheme = (): Theme => (useDark() ? dark : light);

export const BAND_WORD: Record<Band, string> = { great: 'Great', good: 'Good', limited: 'Limited', poor: 'Poor' };
/** How much of the ring is filled, so that the band can be read without colour. */
export const BAND_FILL: Record<Band, number> = { great: 1, good: 0.75, limited: 0.5, poor: 0.25 };
/** Never "safe" or "risk-free": nobody can promise that. */
export const TIER_WORD: Record<Tier, string> = { 0: 'No known risk', 1: 'Low risk', 2: 'Moderate risk', 3: 'High risk' };
/** Badge colours, the same in light and dark: background, then text. Text contrast is at least 4.5 to 1. */
export const RISK_COLORS: Record<Tier, readonly [string, string]> = { 0: ['#187547', '#FFFFFF'], 1: ['#FFDD57', '#1C1917'], 2: ['#F79033', '#1C1917'], 3: ['#B91C1C', '#FFFFFF'] };
