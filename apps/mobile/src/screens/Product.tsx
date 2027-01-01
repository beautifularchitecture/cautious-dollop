import { allergenLabel, displayBarcode, matchProfile, type AdditiveResult, type CosmeticIngredientResult, type PackDate, type ProductSummary, type ProductView } from '@kuya/core';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useLayoutEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import { api, type LookupResult } from '../api';
import { useNav, type Routes } from '../nav';
import { getState, remember, saved, setState, toggleFavourite, useStore } from '../store';
import { BAND_WORD, RISK_COLORS, TIER_WORD, useTheme } from '../theme';
import { Button, Card, Icon, Line, Page, ProductRow, Ring, Text, ZoomPicture, styles } from '../ui';

const list = (ids: string[]) => ids.map(allergenLabel).join(', ');
const round = (v: number) => (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10 || Math.round(v * 100) / 100);

/** The date inside a 2D code belongs to this one pack, so it is shown once and never saved or sent. */
function PackDateCard({ kind, date }: PackDate) {
  const t = useTheme();
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const now = new Date();
  const past = new Date(y, m - 1, d) < new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const label = kind === 'use_by' ? 'use-by' : 'best-before';
  const words = `${d} ${MONTHS[m - 1]} ${y}`;
  return (
    <Card style={past ? { borderWidth: 1.5, borderColor: t.poor } : undefined}>
      <Text bold>{past ? `Past its ${label} date: ${words}` : `${kind === 'use_by' ? 'Use by' : 'Best before'} ${words}`}</Text>
      <Text color={t.muted}>From the code on this pack. Check it against the printed date.</Text>
    </Card>
  );
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function ProductScreen({ route, navigation }: NativeStackScreenProps<Routes, 'Product'>) {
  const t = useTheme();
  const nav = useNav();
  const { gtin, format, packDate } = route.params;
  const { favourites, country } = useStore();
  const [view, setView] = useState<ProductView | null>(() => saved(gtin.padStart(14, '0'))?.view ?? null);
  const [problem, setProblem] = useState<Exclude<LookupResult['kind'], 'found'> | null>(null);
  const [better, setBetter] = useState<ProductSummary[]>([]);
  const [attempt, setAttempt] = useState(0);
  const starred = view ? favourites.some((f) => f.view.gtin === view.gtin) : false;

  useEffect(() => {
    let stale = false;
    (async () => {
      setProblem(null);
      for (let i = 0; i < 4 && !stale; i++) {
        const r = await api.lookup(gtin, format);
        if (stale) return;
        if (r.kind === 'found') {
          setView(r.view);
          remember(r.view);
          if (r.view.score.value !== null) api.alternatives(r.view.gtin, country).then((b) => { if (!stale) setBetter(b); }).catch(() => {});
          return;
        }
        if (r.kind === 'looking' && i < 3) { await new Promise((ok) => setTimeout(ok, 5000)); continue; }
        setProblem(r.kind);
        if (r.kind === 'denied') setState({ code: '' });
        if (r.kind === 'offline' && !saved(gtin) && !getState().pending.includes(gtin)) setState({ pending: [gtin, ...getState().pending].slice(0, 50) });
        return;
      }
    })();
    return () => { stale = true; };
  }, [gtin, format, country, attempt]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => view ? (
        <Pressable accessibilityRole="button" accessibilityLabel={starred ? 'Remove from favourites' : 'Add to favourites'} onPress={() => toggleFavourite(view)} style={[styles.center, { width: 48, height: 44 }]}>
          <Icon name="star" color={t.brand} fill={starred} />
        </Pressable>
      ) : null,
    });
  }, [navigation, view, starred, t]);

  if (!view) return <Page>{packDate ? <PackDateCard {...packDate} /> : null}{problem ? <Problem kind={problem} gtin={gtin} retry={() => setAttempt(attempt + 1)} /> : <View style={{ paddingVertical: 80, gap: 14 }}><ActivityIndicator size="large" color={t.brand} /><Text style={{ textAlign: 'center' }} color={t.muted}>Looking it up…</Text></View>}</Page>;

  const incomplete = ['nutrition_only', 'ingredients_only', 'no_data'].includes(view.score.state);
  return (
    <Page>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <ZoomPicture url={view.imageUrl} name={view.name} size={84} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text size="title" bold accessibilityRole="header">{view.name}</Text>
          <Text color={t.muted}>{[view.brand, view.quantity].filter(Boolean).join(' · ') || displayBarcode(view.gtin)}</Text>
        </View>
      </View>
      {problem === 'offline' ? <Text color={t.muted}>You’re offline. This is the copy saved on your device; recipes can change, so check the pack.</Text> : null}
      {view.source === 'manual' ? <Card style={{ borderWidth: 1.5, borderColor: t.limited }}><Text bold>Added by a user, not checked</Text><Text color={t.muted}>Compare it with the pack, above all for allergens.</Text></Card> : null}
      <Alerts view={view} />
      {packDate ? <PackDateCard {...packDate} /> : null}
      <ScoreCard view={view} />
      {incomplete ? <Button label="Add the missing details" quiet onPress={() => nav.navigate('Add', { gtin: view.gtin, from: view })} /> : null}
      {view.score.state === 'scored' && view.kind === 'food' ? <Why view={view} /> : null}
      {view.kind === 'food' ? <Nutrients view={view} /> : null}
      {view.kind === 'food' && view.ingredientsText ? <Additives items={view.additiveDetails} /> : null}
      {view.kind === 'food' && !view.ingredientsText && view.score.state !== 'not_rated' ? <Card><Text bold size="lead">Additives unknown</Text><Text color={t.muted}>There is no ingredient list yet, so we can’t say whether any are risky.</Text></Card> : null}
      {view.kind === 'cosmetic' && view.cosmeticIngredients.length ? <Cosmetics items={view.cosmeticIngredients} /> : null}
      {better.length ? <Card><Text bold size="lead" style={{ paddingVertical: 6 }}>Better scores in the same category</Text>{better.map((b) => <ProductRow key={b.gtin} item={b} onPress={() => nav.push('Product', { gtin: b.gtin })} />)}</Card> : null}
      {view.kind === 'food' ? <Allergens view={view} /> : null}
      {view.ingredientsText ? <Card><Text bold size="lead">Ingredients as printed</Text><Text color={t.muted} style={{ marginTop: 6 }} selectable>{view.ingredientsText.replace(/_/g, '')}</Text></Card> : null}
      <Text size="small" color={t.muted}>
        Barcode {displayBarcode(view.gtin)}. {view.source === 'manual' ? 'Some details were added by a Kuya user and have not been checked.' : `Data from ${view.source === 'off' ? 'Open Food Facts' : 'Open Beauty Facts'} contributors, under the Open Database License${view.updatedAt ? `, last changed ${view.updatedAt}` : ''}.`} General information, not medical advice. Ratings are a draft and have not been checked by an expert.
      </Text>
    </Page>
  );
}

function Problem({ kind, gtin, retry }: { kind: Exclude<LookupResult['kind'], 'found'>; gtin: string; retry: () => void }) {
  const t = useTheme();
  const nav = useNav();
  const say = (title: string, body: string, action?: [string, () => void]) => (
    <View style={{ gap: 14, paddingTop: 24 }}><Text size="title" bold accessibilityRole="header">{title}</Text><Text color={t.muted}>{body}</Text>{action ? <Button label={action[0]} onPress={action[1]} /> : null}</View>
  );
  if (kind === 'not_found') return say('We don’t have this product yet', `Nobody has added barcode ${displayBarcode(gtin)}. Take photos of the label, or type the details, and everyone who uses Kuya will see them.`, ['Add this product', () => nav.replace('Add', { gtin })]);
  if (kind === 'looking') return say('Still looking', 'The product database is busy. This doesn’t mean the product is missing.', ['Try again', retry]);
  if (kind === 'in_store') return say('This code is from the shop', 'Shops print their own codes on things like deli and bakery items, so they can’t be looked up. Try searching by name.');
  if (kind === 'invalid') return say('That barcode isn’t complete', 'Check the numbers under the bars and try again.');
  return say('You’re offline', 'We kept the barcode in History so you can look it up later.', ['Try again', retry]);
}

function Alerts({ view }: { view: ProductView }) {
  const t = useTheme();
  const { allergens } = useStore();
  if (view.kind !== 'food') return null;
  return <>{matchProfile(view.allergenInfo, allergens).map((a) => {
    if (a.kind === 'contains' || a.kind === 'may_contain') {
      const strong = a.kind === 'contains';
      return (
        <View key={a.kind} accessibilityRole="alert" style={[styles.card, { borderWidth: 2, borderColor: t.alert, backgroundColor: strong ? t.alert : t.surface }]}>
          <Text size="lead" bold color={strong ? t.onAlert : t.alert}>{strong ? 'Contains' : 'May contain'} {list(a.allergens).toLowerCase()}</Text>
          <Text color={strong ? t.onAlert : t.alert}>On your list. Always check the pack.</Text>
        </View>
      );
    }
    return <Card key={a.kind} style={{ borderWidth: 1.5, borderColor: t.line }}><Text bold>{a.kind === 'no_data' ? 'We have no ingredient list for this product.' : 'None of your allergens are listed in our data.'}</Text><Text color={t.muted}>{a.kind === 'no_data' ? 'Check the pack for your allergens.' : 'That isn’t a guarantee. Always check the pack.'}</Text></Card>;
  })}</>;
}

function ScoreCard({ view: { score } }: { view: ProductView }) {
  const t = useTheme();
  if (score.value !== null && score.band) return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View accessible accessibilityLabel={`Score ${score.value} out of 100. ${BAND_WORD[score.band]}.`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Ring band={score.band} /><Text size="score" bold>{score.value}</Text>
        <View><Text size="title" bold color={t[score.band]}>{BAND_WORD[score.band]}</Text><Text color={t.muted}>out of 100</Text></View>
      </View>
    </Card>
  );
  const nutrition = score.state === 'nutrition_only';
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Ring band={null} hollow />
      <View style={{ flex: 1 }}>
        <Text size="lead" bold>{score.state === 'not_rated' ? 'Not scored' : nutrition ? `Nutrition only: ${score.nutritionValue} out of 100` : 'No score'}</Text>
        {score.notes.slice(0, nutrition ? 1 : 2).map((n) => <Text key={n} color={t.muted}>{n}</Text>)}
      </View>
    </Card>
  );
}

function Why({ view: { score, additiveDetails } }: { view: ProductView }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const moved = score.contributions.filter((c) => c.points > 0);
  return (
    <Card>
      <Text bold size="lead" style={{ paddingVertical: 4 }}>Why this score</Text>
      <Line first><Text>Nutrition</Text><Text bold>{score.nutritionValue}</Text></Line>
      {additiveDetails.filter((a) => a.deduction > 0).map((a) => <Line key={a.id}><Text style={{ flex: 1 }}>{a.name}</Text><Text bold>−{a.deduction}</Text></Line>)}
      {score.capped ? <Line><Text style={{ flex: 1 }}>A high-risk additive limits the score to 49</Text></Line> : null}
      <View style={[styles.line, { borderTopWidth: 2, borderTopColor: t.ink }]}><Text bold>Score</Text><Text bold>{score.value}</Text></View>
      <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center' }}><Text bold color={t.brand}>{open ? 'Hide' : 'Show'} how nutrition was worked out</Text></Pressable>
      {open ? (
        <View>
          <Text color={t.muted} style={{ marginBottom: 4 }}>Points against lower the nutrition score. Points in favour raise it.</Text>
          {moved.map((c) => <Line key={c.id}><Text style={{ flex: 1 }}>{c.label}{c.value !== undefined ? ` (${round(c.value)} ${c.unit})` : ''}</Text><Text color={c.direction === 'favourable' ? t.great : t.poor}>{c.points} {c.direction === 'favourable' ? 'in favour' : 'against'}</Text></Line>)}
          {score.notes.map((n) => <Text key={n} size="small" color={t.muted} style={{ marginTop: 6 }}>{n}</Text>)}
        </View>
      ) : null}
    </Card>
  );
}

const ROWS = [['sugars', 'Sugars'], ['salt', 'Salt'], ['saturates', 'Saturated fat'], ['fat', 'Fat'], ['fibre', 'Fibre'], ['protein', 'Protein'], ['carbohydrate', 'Carbohydrate']] as const;
const LEVEL_WORD = { low: 'Low', medium: 'Medium', high: 'High' } as const;
function Nutrients({ view }: { view: ProductView }) {
  const t = useTheme();
  const n = view.nutrition;
  if (!n) return null;
  const color = { low: t.great, medium: t.limited, high: t.poor };
  return (
    <Card>
      <Text bold size="lead" style={{ paddingVertical: 4 }}>Per {view.basis}</Text>
      {n.energyKj !== undefined ? <Line first><Text>Energy</Text><Text bold>{Math.round(n.energyKj)} kJ ({Math.round(n.energyKj / 4.184)} kcal)</Text></Line> : null}
      {ROWS.filter(([k]) => n[k] !== undefined).map(([k, label]) => {
        const level = view.levels[k as keyof typeof view.levels];
        return <Line key={k}><Text>{label}</Text><View style={{ flexDirection: 'row', gap: 12 }}><Text bold>{round(n[k]!)} g</Text>{level ? <Text bold color={color[level]} style={{ width: 62, textAlign: 'right' }}>{LEVEL_WORD[level]}</Text> : <View style={{ width: 62 }} />}</View></Line>;
      })}
      {view.nova ? <Line><Text>Processing level</Text><Text bold>{view.nova} of 4{view.nova === 4 ? ', ultra-processed' : ''}</Text></Line> : null}
    </Card>
  );
}

type Tier = AdditiveResult['tier'];
const riskWord = (tier: Tier) => (tier === null ? 'Not rated' : TIER_WORD[tier]);
/** Worst first, unrated after the rated ones of concern, harmless last. */
const byRisk = (a: { tier: Tier }, b: { tier: Tier }) => (b.tier ?? 0.5) - (a.tier ?? 0.5);

/** Always colour and words together, so it also works for people who don't see the colours apart. */
function Badge({ tier, text }: { tier: Tier; text?: string }) {
  const t = useTheme();
  const [back, ink] = tier === null ? [t.track, t.ink] : RISK_COLORS[tier];
  return (
    <View style={{ backgroundColor: back, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, flexShrink: 0 }}>
      <Text size="small" bold color={ink}>{text ?? riskWord(tier)}</Text>
    </View>
  );
}

/** How many at each level, e.g. "1 High risk  3 No known risk". */
function RiskSummary({ items }: { items: { tier: Tier }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 12 }}>
      {([3, 2, 1, null, 0] as const).map((tier) => {
        const n = items.filter((i) => i.tier === tier).length;
        return n ? <Badge key={String(tier)} tier={tier} text={`${n} ${riskWord(tier).toLowerCase()}`} /> : null;
      })}
    </View>
  );
}

function Expandable({ title, sub, tier, children }: { title: string; sub?: string; tier: Tier; children: React.ReactNode }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: t.line }}>
      <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={[styles.line, { minHeight: 52 }]}>
        <View style={{ flex: 1, minWidth: 0 }}><Text bold>{title}</Text>{sub ? <Text size="small" color={t.muted}>{sub}</Text> : null}</View>
        <Badge tier={tier} />
      </Pressable>
      {open ? <View style={{ paddingBottom: 12, gap: 6 }}>{children}</View> : null}
    </View>
  );
}

const DRAFT = 'Tap one to see why. Risk depends on how much you have and how often, and packs don’t say how much is used.';

function Additives({ items }: { items: AdditiveResult[] }) {
  const t = useTheme();
  return (
    <Card>
      <Text bold size="lead" style={{ paddingVertical: 8 }}>{items.length ? `${items.length} additive${items.length === 1 ? '' : 's'}` : 'No additives found'}</Text>
      {items.length ? <RiskSummary items={items} /> : <Text color={t.muted}>None were recognised in the ingredient list.</Text>}
      {[...items].sort(byRisk).map((a) => (
        <Expandable key={a.id} title={a.name} sub={[a.code, a.purpose.slice(0, 2).join(', ')].filter(Boolean).join(' · ')} tier={a.tier}>
          <Text>{a.reason}</Text>
          {a.source ? <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(a.source!.url); }} style={{ minHeight: 44, justifyContent: 'center' }}><Text size="small" color={t.brand} style={{ textDecorationLine: 'underline' }}>{a.source.title}</Text></Pressable> : null}
        </Expandable>
      ))}
      {items.length ? <Text size="small" color={t.muted} style={{ paddingVertical: 8 }}>{DRAFT}</Text> : null}
    </Card>
  );
}

function Cosmetics({ items }: { items: CosmeticIngredientResult[] }) {
  const t = useTheme();
  const [all, setAll] = useState(false);
  const flagged = items.filter((i) => (i.tier ?? 0) > 0).sort(byRisk);
  const shown = all ? items : flagged;
  return (
    <Card>
      <Text bold size="lead" style={{ paddingVertical: 8 }}>{items.length} ingredients</Text>
      <RiskSummary items={items} />
      {shown.map((i, n) => (
        <Expandable key={`${n}-${i.name}`} title={i.name} sub={[i.purpose, i.concern].filter(Boolean).join(' · ') || undefined} tier={i.tier}>
          <Text>{i.reason ?? (i.tier === null ? 'We don’t recognise this name, so it wasn’t assessed.' : 'A common ingredient that is not on our watch list.')}</Text>
        </Expandable>
      ))}
      <Pressable accessibilityRole="button" onPress={() => setAll(!all)} style={{ minHeight: 48, justifyContent: 'center', borderTopWidth: 1, borderTopColor: t.line }}><Text bold color={t.brand}>{all ? 'Show only those with a risk' : `Show all ${items.length}, in pack order`}</Text></Pressable>
      <Text size="small" color={t.muted} style={{ paddingBottom: 8 }}>{DRAFT}</Text>
    </Card>
  );
}

function Allergens({ view: { allergenInfo: a } }: { view: ProductView }) {
  const t = useTheme();
  return (
    <Card>
      <Text bold size="lead">Allergens</Text>
      {a.contains.length ? <Text style={{ marginTop: 6 }}><Text bold>Contains: </Text>{list(a.contains)}</Text> : null}
      {a.mayContain.length ? <Text style={{ marginTop: 6 }}><Text bold>May contain: </Text>{list(a.mayContain)}</Text> : null}
      <Text color={t.muted} style={{ marginTop: 6 }}>{a.dataAvailable ? (a.contains.length || a.mayContain.length ? 'Always check the pack.' : 'None listed in our data. That isn’t a guarantee, so always check the pack.') : 'We have no ingredient list, so this may be incomplete. Check the pack.'}</Text>
    </Card>
  );
}
