import type { Band, ProductSummary } from '@kuya/core';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Text as RNText, View, type TextProps, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { IS_DEMO } from './api';
import { BAND_FILL, BAND_WORD, useTheme } from './theme';

const SIZES = { small: 13, body: 15, lead: 17, title: 22, large: 28, score: 56 } as const;
export function Text({ size = 'body', bold, color, style, ...rest }: TextProps & { size?: keyof typeof SIZES; bold?: boolean; color?: string }) {
  const t = useTheme();
  const px = SIZES[size];
  return <RNText {...rest} style={[{ color: color ?? t.ink, fontSize: px, lineHeight: Math.round(px * (px > 30 ? 1.05 : px > 20 ? 1.2 : 1.42)), fontWeight: bold ? '600' : '400' }, style]} />;
}

export function Page({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.canvas }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>{children}</ScrollView>
      {footer}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.surface }, style]}>{children}</View>;
}

export function Line({ children, first }: { children: ReactNode; first?: boolean }) {
  const t = useTheme();
  return <View style={[styles.line, !first && { borderTopWidth: 1, borderTopColor: t.line }]}>{children}</View>;
}

export function Button({ label, onPress, quiet, busy, disabled }: { label: string; onPress: () => void; quiet?: boolean; busy?: boolean; disabled?: boolean }) {
  const t = useTheme();
  const off = busy || disabled;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: off, busy }} disabled={off} onPress={onPress}
      style={({ pressed }) => [styles.button, quiet ? { borderWidth: 1.5, borderColor: t.brand } : { backgroundColor: t.brand }, { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }]}>
      {busy ? <ActivityIndicator color={quiet ? t.brand : t.onBrand} /> : <Text bold color={quiet ? t.brand : t.onBrand}>{label}</Text>}
    </Pressable>
  );
}

export function Chips<T extends string>({ options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
      {options.map(([id, text]) => {
        const on = id === value;
        return (
          <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(id)}
            style={[styles.chip, { borderColor: on ? t.brand : t.line, backgroundColor: on ? t.brand : t.surface }]}>
            <Text bold={on} color={on ? t.onBrand : t.ink}>{text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Ring({ band, size = 72, hollow }: { band: Band | null; size?: number; hollow?: boolean }) {
  const t = useTheme();
  const w = size / 6;
  const r = (size - w) / 2;
  const length = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.track} strokeWidth={w} fill="none" />
      {band && !hollow ? (
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t[band]} strokeWidth={w} fill="none" strokeDasharray={`${length * BAND_FILL[band]} ${length}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      ) : null}
      {hollow ? <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.muted} strokeWidth={2} fill="none" strokeDasharray="4 5" /> : null}
    </Svg>
  );
}

export function Picture({ url, name, size = 52 }: { url?: string; name: string; size?: number }) {
  const t = useTheme();
  const [bad, setBad] = useState(false);
  const box = { width: size, height: size, borderRadius: 10, flexShrink: 0 };
  if (url && !bad && !IS_DEMO) return <Image source={{ uri: url }} accessibilityIgnoresInvertColors alt="" resizeMode="contain" onError={() => setBad(true)} style={[box, { backgroundColor: '#FFFFFF' }]} />;
  return <View style={[box, styles.center, { backgroundColor: t.track }]}><Text bold size="lead" color={t.muted}>{(name.match(/\p{L}/u)?.[0] ?? '?').toUpperCase()}</Text></View>;
}

export function ProductRow({ item, onPress, first, note }: { item: ProductSummary; onPress: () => void; first?: boolean; note?: string }) {
  const t = useTheme();
  const scored = item.score !== null && item.band;
  const label = `${item.brand ? `${item.brand}, ` : ''}${item.name}. ${scored ? `Score ${item.score} of 100, ${BAND_WORD[item.band!]}` : 'No score'}`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.row, !first && { borderTopWidth: 1, borderTopColor: t.line }, pressed && { opacity: 0.6 }]}>
      <Picture url={item.imageUrl} name={item.name} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text bold numberOfLines={2}>{item.name}</Text>
        <Text size="small" color={t.muted} numberOfLines={1}>{[item.brand, item.quantity, note].filter(Boolean).join(' · ') || (item.kind === 'cosmetic' ? 'Cosmetic' : 'Food')}</Text>
      </View>
      {scored ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Text size="title" bold>{item.score}</Text>
          <Text size="small" bold color={t[item.band!]}>{BAND_WORD[item.band!]}</Text>
        </View>
      ) : <Text size="small" color={t.muted}>No score</Text>}
    </Pressable>
  );
}

const ICONS = {
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M12 8v8M16 8v8',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16.2 16.2 20 20',
  history: 'M12 5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM12 8.5v4.2l2.8 1.8',
  you: 'M12 4a3.7 3.7 0 1 0 0 7.4A3.7 3.7 0 0 0 12 4ZM5 20c.6-3.6 3.4-5.6 7-5.6s6.400 2 7 5.6',
  star: 'm12 4 2.400 5.100 5.600.700-4.100 3.800 1.100 5.500L12 16.400l-5 2.700 1.100-5.500L4 9.800l5.600-.700Z',
  back: 'M20 12H5M11 5.500 4.500 12l6.500 6.500',
  clear: 'M7 7l10 10M17 7 7 17',
} as const;
export function Icon({ name, color, size = 24, fill }: { name: keyof typeof ICONS; color: string; size?: number; fill?: boolean }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICONS[name]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill={fill ? color : 'none'} /></Svg>;
}

export const webOnly = (style: object) => (Platform.OS === 'web' ? (style as ViewStyle) : undefined);
export const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 40, gap: 12, width: '100%', maxWidth: 680, alignSelf: 'center' },
  card: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 10 },
  button: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: 22, borderWidth: 1.5, paddingHorizontal: 16, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, minHeight: 72 },
  center: { alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 50, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 17 },
});
