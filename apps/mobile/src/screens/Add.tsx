import { displayBarcode, type Kind, type Nutrition } from '@kuya/core';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { api } from '../api';
import { canReadLabels, readIngredients, readNutritionPanel } from '../label';
import type { Routes } from '../nav';
import { remember } from '../store';
import { useTheme } from '../theme';
import { Button, Card, Chips, Page, PhotoButton, Text, styles } from '../ui';

const FIELDS: [keyof Nutrition, string, string][] = [
  ['energyKj', 'Energy', 'kJ'], ['fat', 'Fat', 'g'], ['saturates', 'Saturated fat', 'g'], ['carbohydrate', 'Carbohydrate', 'g'],
  ['sugars', 'Sugars', 'g'], ['fibre', 'Fibre', 'g'], ['protein', 'Protein', 'g'], ['sodium' as keyof Nutrition, 'Sodium', 'mg'],
];

type Part = 'ingredients' | 'nutrition';

function Field({ half, label, value, onChange, ...rest }: { half?: boolean; label: string; value: string; onChange: (v: string) => void } & Omit<Partial<React.ComponentProps<typeof TextInput>>, 'onChange'>) {
  const t = useTheme();
  return (
    <View style={{ gap: 6, minWidth: 0, ...(half ? { flexGrow: 1, flexBasis: 140 } : {}) }}>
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

  const [reading, setReading] = useState<Part | null>(null);
  const [note, setNote] = useState<{ part: Part; text: string; filled: boolean } | null>(null);
  // Anything read from a photo must be confirmed by a person before it can be saved.
  const [unchecked, setUnchecked] = useState(false);

  const fromPhoto = async (part: Part, file: File) => {
    const say = (text: string, filled = false) => setNote({ part, text, filled });
    setNote(null);
    setReading(part);
    try {
      if (part === 'ingredients') {
        const { ingredients: read, cutOff } = await readIngredients(file);
        if (read) {
          setIngredients(read.text);
          setUnchecked(true);
          say(`${cutOff ? 'Part of the list may be outside your photo. If it is, take another with all of it in. ' : ''}Filled in from your photo. Compare every word with the pack, above all the allergens.${read.unclear ? ` ${read.unclear} unclear ${read.unclear === 1 ? 'word is' : 'words are'} marked [?]: replace ${read.unclear === 1 ? 'it' : 'them'} with what the pack says.` : ''}`, true);
        } else say('We couldn’t read an English ingredient list in that photo. Fill the picture with the list, avoid glare, and try again.');
      } else {
        const { nutrition, problem, warning } = await readNutritionPanel(file);
        const found: Record<string, string> = {};
        for (const [k] of FIELDS) { const v = (k as string) === 'sodium' ? (nutrition.salt === undefined ? undefined : Math.round(nutrition.salt * 400)) : nutrition[k]; if (v !== undefined) found[k] = String(v); }
        const count = Object.keys(found).length;
        if (count) {
          setFigures((old) => ({ ...old, ...found }));
          setUnchecked(true);
          say(`Filled in ${count} of ${FIELDS.length} from your photo. Compare each with the 100 g column${count < FIELDS.length ? ', and type any the pack shows that are missing' : ''}.${warning ? ` Look closely: something may be misread. ${warning}` : ''}`, true);
        } else say(problem === 'no_100g' ? 'We couldn’t be sure which figures are per 100 g. Include the headings at the top of the table and try again, or type the figures.' : 'We couldn’t read a nutrition table in that photo. Fill the picture with it, keep it flat and sharp, and try again.');
      }
    } catch (e) {
      say(e instanceof Error && /[a-z] /.test(e.message) && !(e instanceof DOMException) ? e.message : 'That photo couldn’t be opened. Try another, or type the details.');
    }
    setReading(null);
  };
  const photo = (part: Part, label: string) => canReadLabels ? (
    <View style={{ gap: 8 }}>
      <PhotoButton id={`${part}-photo`} label={label} busy={reading ? (reading === part ? 'Reading photo… this can take 20 seconds' : 'Please wait…') : undefined} onPhoto={(f) => { void fromPhoto(part, f); }} />
      {note?.part === part ? <View style={{ borderLeftWidth: 4, borderLeftColor: note.filled ? t.limited : t.poor, paddingLeft: 10 }}><Text accessibilityLiveRegion="polite">{note.text}</Text></View> : null}
    </View>
  ) : null;

  const save = async () => {
    const nutrition: Nutrition = {};
    for (const [k, label] of FIELDS) {
      const raw = (figures[k] ?? '').trim().replace(',', '.').replace(/^</, '');
      if (!raw) continue;
      const v = Number(raw);
      if (!Number.isFinite(v)) { setError(`${label} should be a number.`); return; }
      if ((k as string) === 'sodium') nutrition.salt = Math.round(v * 2.5) / 1000; else nutrition[k] = v;
    }
    if (ingredients.includes('[?]')) { setError('Replace each [?] in the ingredients with what the pack says.'); return; }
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
      <Text color={t.muted}>Barcode {displayBarcode(gtin)}. {canReadLabels ? 'Take a photo of each part of the label, or type it. Photos are sent to be read and are not kept.' : 'Copy what you can from the pack; leave the rest empty.'}</Text>
      <Chips label="Type" options={[['food', 'Food or drink'], ['cosmetic', 'Cosmetic']]} value={kind} onChange={setKind} />
      <Field label="Name" value={name} onChange={setName} maxLength={200} />
      <Field label="Brand" value={brand} onChange={setBrand} maxLength={100} />
      {photo('ingredients', 'Photo of the ingredients')}
      <Field label="Ingredients, exactly as printed" value={ingredients} onChange={setIngredients} multiline maxLength={8000} placeholder="Include any “may contain” line" placeholderTextColor={t.muted} />
      {kind === 'food' ? (
        <Card>
          <Text bold size="lead">Nutrition per 100 g or 100 ml</Text>
          <Text color={t.muted} style={{ marginBottom: 10 }}>Use the 100 g column, not the serving column.</Text>
          {canReadLabels ? <View style={{ marginBottom: 14 }}>{photo('nutrition', 'Photo of the nutrition table')}</View> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {FIELDS.map(([k, label, unit]) => <Field key={k} half label={`${label} (${unit})`} value={figures[k] ?? ''} onChange={(v) => setFigures({ ...figures, [k]: v })} inputMode="decimal" />)}
          </View>
        </Card>
      ) : null}
      {error ? <Card style={{ borderWidth: 1.5, borderColor: t.poor }}><Text accessibilityRole="alert">{error}</Text></Card> : null}
      {unchecked ? <Button label="I’ve checked it against the pack" quiet onPress={() => setUnchecked(false)} /> : null}
      <Button label="Save and see the score" onPress={save} busy={busy} disabled={unchecked || Boolean(reading)} />
    </Page>
  );
}
