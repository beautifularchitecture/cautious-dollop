import type { Kind } from '@kuya/core';
import { parseBarcode } from '@kuya/core';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Platform, Pressable, TextInput, View } from 'react-native';
import { api, IS_DEMO, type SearchResult } from '../api';
import { useNav } from '../nav';
import { setState, useStore } from '../store';
import { useTheme } from '../theme';
import { Brand, Card, Chips, Icon, Page, ProductRow, Text, styles, webOnly } from '../ui';

const SUGGESTIONS = 8;

export function SearchScreen() {
  const t = useTheme();
  const nav = useNav();
  const { country, history } = useStore();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'all' | Kind>('all');
  const [full, setFull] = useState(false);
  const [result, setResult] = useState<(SearchResult & { q: string }) | null>(null);
  const [failed, setFailed] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const text = q.trim();
  const ready = text.length >= 2;

  useEffect(() => {
    if (!ready) { setResult(null); setFailed(false); return; }
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const r = await api.search(text, { kind: kind === 'all' ? undefined : kind, country, limit: full ? 50 : SUGGESTIONS });
        if (!stale) { setResult({ ...r, q: text }); setFailed(false); }
      } catch { if (!stale) setFailed(true); }
    }, 180);
    return () => { stale = true; clearTimeout(timer); };
  }, [text, ready, kind, country, full]);

  const submit = () => {
    const code = parseBarcode(text);
    if (code.ok && /^\d+$/.test(text)) nav.navigate('Product', { gtin: text });
    else setFull(true);
  };
  const busy = ready && !failed && result?.q !== text;
  const items = ready ? result?.items ?? [] : [];

  return (
    <Page>
      <Brand />
      <Text size="large" bold accessibilityRole="header">Find a product</Text>
      <View>
        <View style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.surface, borderColor: t.brand, paddingRight: 4 }]}>
          <Icon name="search" color={t.muted} size={22} />
          <TextInput ref={input} value={q} onChangeText={(v) => { setQ(v); setFull(false); }} onSubmitEditing={submit} placeholder="Name, brand or barcode" placeholderTextColor={t.muted}
            accessibilityLabel="Search by name, brand or barcode" autoCorrect={false} autoCapitalize="none" returnKeyType="search" autoFocus={Platform.OS === 'web'}
            style={[{ flex: 1, minWidth: 0, fontSize: 17, color: t.ink, height: 48 }, webOnly({ outlineStyle: 'none' })]} />
          {busy ? <ActivityIndicator color={t.brand} style={{ marginRight: 10 }} /> : q ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => { setQ(''); input.current?.focus(); }} style={[styles.center, { width: 44, height: 44 }]}><Icon name="clear" color={t.muted} /></Pressable>
          ) : null}
        </View>
      </View>
      <Chips label="Type" options={[['all', 'Everything'], ['food', 'Food'], ['cosmetic', 'Cosmetics']]} value={kind} onChange={setKind} />
      <Chips label="Sold in" options={[['all', 'Any country'], ['australia', 'Australia'], ['india', 'India']]} value={country} onChange={(c) => setState({ country: c })} />

      {failed ? <Card><Text bold>Search isn’t available right now.</Text><Text color={t.muted}>Check your connection. Products you’ve opened before are in History.</Text></Card> : null}
      {items.length ? (
        <Card>
          {result?.corrected ? <Text color={t.muted} style={{ paddingVertical: 8 }}>No exact match for “{text}”. Did you mean one of these?</Text> : null}
          {items.map((i, n) => <ProductRow key={i.gtin} item={i} first={n === 0} onPress={() => nav.navigate('Product', { gtin: i.gtin })} />)}
          {!full && items.length >= SUGGESTIONS ? (
            <Pressable accessibilityRole="button" onPress={() => setFull(true)} style={[styles.row, { borderTopWidth: 1, borderTopColor: t.line, justifyContent: 'center', minHeight: 52 }]}><Text bold color={t.brand}>See all results for “{text}”</Text></Pressable>
          ) : null}
        </Card>
      ) : null}
      {ready && !busy && !failed && !items.length ? (
        <Card><Text bold>Nothing found for “{text}”.</Text><Text color={t.muted}>Try fewer letters, or only the brand. {IS_DEMO ? 'This preview holds a sample of products, not all of them.' : 'If you have the pack, scan its barcode.'}</Text></Card>
      ) : null}
      {!ready ? (
        history.length ? (
          <Card>
            <Text bold style={{ paddingVertical: 6 }}>Recently viewed</Text>
            {history.slice(0, 5).map(({ view: v }) => <ProductRow key={v.gtin} item={{ ...v, score: v.score.value, band: v.score.band }} onPress={() => nav.navigate('Product', { gtin: v.gtin })} />)}
          </Card>
        ) : <Text color={t.muted}>Type the first letters of a product, such as “vege”, “tim tam” or “maggi”. Matches appear as you type.</Text>
      ) : null}
    </Page>
  );
}
