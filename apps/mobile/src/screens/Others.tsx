import { ALLERGENS, METHOD_VERSION, displayBarcode } from '@kuya/core';
import { useState } from 'react';
import { Pressable, Switch, TextInput, View } from 'react-native';
import { api, IS_DEMO } from '../api';
import { useNav } from '../nav';
import { setState, useStore } from '../store';
import { useTheme } from '../theme';
import { Brand, Button, Card, Chips, Credit, Line, Page, ProductRow, Text, styles } from '../ui';

export function HistoryScreen() {
  const t = useTheme();
  const nav = useNav();
  const { history, favourites, pending } = useStore();
  const [tab, setTab] = useState<'history' | 'favourites'>('history');
  const [sure, setSure] = useState(false);
  const items = tab === 'history' ? history : favourites;
  const day = (at: number) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return (
    <Page>
      <Text size="large" bold accessibilityRole="header">History</Text>
      <Chips label="Show" options={[['history', 'Viewed'], ['favourites', 'Favourites']]} value={tab} onChange={(v) => { setTab(v); setSure(false); }} />
      {tab === 'history' && pending.length ? (
        <Card><Text bold style={{ paddingVertical: 4 }}>Waiting to be looked up</Text>
          {pending.map((g, i) => <Pressable key={g} accessibilityRole="button" onPress={() => nav.navigate('Product', { gtin: g })}><Line first={i === 0}><Text>{displayBarcode(g)}</Text><Text bold color={t.brand}>Look up</Text></Line></Pressable>)}
        </Card>
      ) : null}
      {items.length ? (
        <Card>{items.map(({ view: v, at }, i) => <ProductRow key={v.gtin} first={i === 0} note={day(at)} item={{ ...v, score: v.score.value, band: v.score.band }} onPress={() => nav.navigate('Product', { gtin: v.gtin })} />)}</Card>
      ) : <Text color={t.muted}>{tab === 'history' ? 'Products you scan or open appear here, even offline.' : 'Tap the star on a product to keep it here.'}</Text>}
      {tab === 'history' && history.length ? <Button quiet label={sure ? 'Tap again to clear everything viewed' : 'Clear history'} onPress={() => { if (sure) setState({ history: [], pending: [] }); setSure(!sure); }} /> : null}
    </Page>
  );
}

export function YouScreen() {
  const t = useTheme();
  const nav = useNav();
  const { allergens, code } = useStore();
  const toggle = (id: string) => setState({ allergens: allergens.includes(id) ? allergens.filter((a) => a !== id) : [...allergens, id] });
  return (
    <Page>
      <Text size="large" bold accessibilityRole="header">Your allergens</Text>
      <Text color={t.muted}>Kuya warns you first when a product lists one of these. Your choices stay on this device and are never sent anywhere.</Text>
      <Card>
        {ALLERGENS.map((a, i) => (
          <Line key={a.id} first={i === 0}>
            <Pressable accessible={false} onPress={() => toggle(a.id)} style={{ flex: 1, justifyContent: 'center', minHeight: 32 }}><Text>{a.label}</Text></Pressable>
            <Switch accessibilityLabel={a.label} value={allergens.includes(a.id)} onValueChange={() => toggle(a.id)} trackColor={{ true: t.brand, false: t.track }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />
          </Line>
        ))}
      </Card>
      <Button quiet label="How scoring works" onPress={() => nav.navigate('Method')} />
      {!IS_DEMO && code ? <Button quiet label="Sign out of this device" onPress={() => setState({ code: '' })} /> : null}
      <Credit />
    </Page>
  );
}

export function MethodScreen() {
  const t = useTheme();
  const P = ({ title, children }: { title: string; children: string }) => <Card><Text bold size="lead">{title}</Text><Text color={t.muted} style={{ marginTop: 6 }}>{children}</Text></Card>;
  return (
    <Page>
      <Brand full />
      <Text size="title" bold accessibilityRole="header">How scoring works</Text>
      <P title="Food">We start with a nutrition score from 0 to 100. Energy, sugars, saturated fat and salt lower it. Fibre, protein, fruit, vegetables and legumes raise it. Then each additive with a known risk takes points off: 2 for low risk, 8 for moderate, 20 for high. A high-risk additive also limits the score to 49.</P>
      <P title="Risk colours">Green means no known risk, yellow low, orange moderate and red high. Grey means we haven’t rated it, which is not the same as fine. Each rating says why.</P>
      <P title="Cosmetics">The ingredient with the highest risk decides the starting score. Others take a little more off. Packs don’t say how much of each ingredient is used, so a score reflects what is in the product, not how much.</P>
      <P title="Bands">75 to 100 is Great, 50 to 74 is Good, 25 to 49 is Limited, and 0 to 24 is Poor.</P>
      <P title="What the score can’t tell you">It isn’t medical advice and doesn’t know your diet, portion size or health. Our ratings are a draft based on published opinions from food and cosmetic authorities, and no expert has reviewed them. If you have an allergy, always check the pack.</P>
      <P title="Where the data comes from">Product details come from Open Food Facts and Open Beauty Facts, which are written by volunteers and shared under the Open Database License. Photos are shared under Creative Commons Attribution ShareAlike. Mistakes happen.</P>
      <Text size="small" color={t.muted}>Method {METHOD_VERSION}</Text>
    </Page>
  );
}

export function InviteScreen() {
  const t = useTheme();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true);
    const r = await api.signIn(code.trim());
    setBusy(false);
    if (r === 'ok') setState({ code: code.trim() });
    else setError(r === 'denied' ? 'That code isn’t right. Check it with the person who invited you.' : 'Kuya can’t be reached. Check your connection and try again.');
  };
  return (
    <Page>
      <View style={{ paddingTop: 60, gap: 14 }}>
        <Brand full />
        <Text size="large" bold accessibilityRole="header">Welcome to Kuya</Text>
        <Text color={t.muted}>Scan or search for food and cosmetics, and see what’s in them. Kuya is private, so you need an invite code.</Text>
        <TextInput value={code} onChangeText={setCode} onSubmitEditing={go} accessibilityLabel="Invite code" placeholder="Invite code" placeholderTextColor={t.muted} autoCapitalize="none" autoCorrect={false} style={[styles.input, { borderColor: t.line, backgroundColor: t.surface, color: t.ink }]} />
        {error ? <Text color={t.poor} accessibilityRole="alert">{error}</Text> : null}
        <Button label="Continue" onPress={go} busy={busy} disabled={!code.trim()} />
      </View>
    </Page>
  );
}
