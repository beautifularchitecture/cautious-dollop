import { displayBarcode, type Kind, type Nutrition } from '@kuya/core';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { api } from '../api';
import type { Routes } from '../nav';
import { remember } from '../store';
import { useTheme } from '../theme';
import { Button, Card, Chips, Page, Text, styles } from '../ui';

const FIELDS: [keyof Nutrition, string, string][] = [
  ['energyKj', 'Energy', 'kJ'], ['fat', 'Fat', 'g'], ['saturates', 'Saturated fat', 'g'], ['carbohydrate', 'Carbohydrate', 'g'],
  ['sugars', 'Sugars', 'g'], ['fibre', 'Fibre', 'g'], ['protein', 'Protein', 'g'], ['sodium' as keyof Nutrition, 'Sodium', 'mg'],
];

function Field({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void } & Omit<Partial<React.ComponentProps<typeof TextInput>>, 'onChange'>) {
  const t = useTheme();
  return (
    <View style={{ gap: 6, flexGrow: 1, flexBasis: 140, minWidth: 0 }}>
      <Text bold>{label}</Text>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} {...rest} style={[styles.input, { borderColor: t.line, backgroundColor: t.surface, color: t.ink }, rest.multiline && { minHeight: 130, paddingTop: 12, textAlignVertical: 'top' }]} />
    </View>
  );
}

export function AddScreen({ route, navigation }: NativeStackScreenProps<Routes, 'Add'>) {
  const t = useTheme();
  const { gtin = '', from } = route.params ?? {};
  const [kind, setKind] = useState<Kind>(from?.kind ?? 'food');
  const [name, setName] = useState(from?.name ?? '');
  const [brand, setBrand] = useState(from?.brand ?? '');
  const [ingredients, setIngredients] = useState(from?.ingredientsText ?? '');
  const [figures, setFigures] = useState<Record<string, string>>(() => {
    const n = from?.nutrition ?? {};
    const out: Record<string, string> = {};
    for (const [k] of FIELDS) { const v = (k as string) === 'sodium' ? (n.salt === undefined ? undefined : Math.round(n.salt * 400)) : n[k]; if (v !== undefined) out[k] = String(v); }
    return out;
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const nutrition: Nutrition = {};
    for (const [k, label] of FIELDS) {
      const raw = (figures[k] ?? '').trim().replace(',', '.').replace(/^</, '');
      if (!raw) continue;
      const v = Number(raw);
      if (!Number.isFinite(v)) { setError(`${label} should be a number.`); return; }
      if ((k as string) === 'sodium') nutrition.salt = Math.round(v * 2.5) / 1000; else nutrition[k] = v;
    }
    if (!name.trim()) { setError('Give the product a name.'); return; }
    setError('');
    setBusy(true);
    const r = await api.add({ gtin, kind, name: name.trim(), brand: brand.trim() || undefined, ingredientsText: ingredients.trim() || undefined, nutrition: kind === 'food' && Object.keys(nutrition).length ? nutrition : undefined });
    setBusy(false);
    if ('error' in r) { setError(r.error); return; }
    remember(r.view);
    navigation.popTo('Product', { gtin: r.view.gtin });
  };

  return (
    <Page>
      <Text size="title" bold accessibilityRole="header">{from ? 'Add missing details' : 'Add a product'}</Text>
      <Text color={t.muted}>Barcode {displayBarcode(gtin)}. Copy what you can from the pack; leave the rest empty.</Text>
      <Chips label="Type" options={[['food', 'Food or drink'], ['cosmetic', 'Cosmetic']]} value={kind} onChange={setKind} />
      <Field label="Name" value={name} onChange={setName} maxLength={200} />
      <Field label="Brand" value={brand} onChange={setBrand} maxLength={100} />
      <Field label="Ingredients, exactly as printed" value={ingredients} onChange={setIngredients} multiline maxLength={8000} placeholder="Include any “may contain” line" placeholderTextColor={t.muted} />
      {kind === 'food' ? (
        <Card>
          <Text bold size="lead">Nutrition per 100 g or 100 ml</Text>
          <Text color={t.muted} style={{ marginBottom: 10 }}>Use the 100 g column, not the serving column.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {FIELDS.map(([k, label, unit]) => <Field key={k} label={`${label} (${unit})`} value={figures[k] ?? ''} onChange={(v) => setFigures({ ...figures, [k]: v })} inputMode="decimal" />)}
          </View>
        </Card>
      ) : null}
      {error ? <Card style={{ borderWidth: 1.5, borderColor: t.poor }}><Text accessibilityRole="alert">{error}</Text></Card> : null}
      <Button label="Save and see the score" onPress={save} busy={busy} />
    </Page>
  );
}
