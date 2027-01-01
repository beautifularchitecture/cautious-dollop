import { parseBarcode } from '@kuya/core';
import { useIsFocused } from '@react-navigation/native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { createElement, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, TextInput, View } from 'react-native';
import { IS_DEMO } from '../api';
import { useNav } from '../nav';
import { FORMATS, prepareScanner, readPhoto } from '../scanner';
import { useTheme } from '../theme';
import { Button, Card, Page, Text, styles } from '../ui';

const MESSAGES = {
  invalid_barcode: 'That number isn’t a complete barcode. Check the digits under the bars.',
  in_store_code: 'This code was printed by the shop, so it can’t be looked up. Try searching by name.',
};

// Browsers give the camera only to secure pages (https, or this same computer).
const insecure = Platform.OS === 'web' && !window.isSecureContext;

export function ScanScreen() {
  const t = useTheme();
  const nav = useNav();
  const focused = useIsFocused();
  const [permission, request] = useCameraPermissions();
  const [prepared, setPrepared] = useState(Platform.OS !== 'web');
  const [torch, setTorch] = useState(false);
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState('');
  const [cameraError, setCameraError] = useState(false);
  const [reading, setReading] = useState(false);
  const last = useRef('');
  const done = useRef(false);

  useEffect(() => { prepareScanner().finally(() => setPrepared(true)); }, []);
  useEffect(() => { if (focused) { done.current = false; last.current = ''; } }, [focused]);

  const open = (code: string, format?: string) => {
    const result = parseBarcode(code, format);
    if (!result.ok) { setMessage(MESSAGES[result.reason]); return false; }
    setMessage('');
    nav.navigate('Product', { gtin: result.gtin });
    return true;
  };

  // Accept a code only after reading it twice in a row: a single misread could show the wrong product.
  const onScan = ({ data, type }: BarcodeScanningResult) => {
    if (done.current) return;
    const key = `${type}:${data}`;
    if (last.current !== key) { last.current = key; return; }
    if (open(data, type)) {
      done.current = true;
      if (Platform.OS === 'web') navigator.vibrate?.(60);
      else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  };

  const fromPhoto = async (file?: File) => {
    if (!file) return;
    setReading(true);
    setMessage('');
    try {
      const hit = await readPhoto(file);
      if (hit) open(hit.data, hit.format);
      else setMessage('We couldn’t find a barcode in that photo. Fill the picture with the bars, keep it sharp, and try again.');
    } catch { setMessage('That photo couldn’t be read. Type the number instead.'); }
    setReading(false);
  };

  const live = !IS_DEMO && !insecure && permission?.granted && !cameraError;
  return (
    <Page>
      <Text size="large" bold accessibilityRole="header">Scan a barcode</Text>
      {live ? (
        <View style={{ height: 320, borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' }}>
          {focused && prepared ? <CameraView style={{ flex: 1 }} facing="back" enableTorch={torch} barcodeScannerSettings={{ barcodeTypes: [...FORMATS] }} onBarcodeScanned={onScan} onMountError={() => setCameraError(true)} /> : null}
          <View pointerEvents="none" style={{ position: 'absolute', left: 32, right: 32, top: 85, height: 150, borderWidth: 3, borderColor: '#fff', borderRadius: 16 }} />
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: torch }} onPress={() => setTorch(!torch)} style={{ position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(0,0,0,.6)', borderRadius: 22, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' }}>
            <Text bold color="#fff">{torch ? 'Torch on' : 'Torch off'}</Text>
          </Pressable>
        </View>
      ) : (
        <Card>
          {IS_DEMO ? <><Text bold>Live scanning starts once Kuya is online.</Text><Text color={t.muted}>In this preview, take or choose a photo of a barcode, or type the number.</Text></>
            : insecure ? <><Text bold>The live camera isn’t available at this address.</Text><Text color={t.muted}>Phones allow it only on secure (https) sites, so it will work once Kuya is online. For now, take a photo of the barcode or type the number.</Text></>
            : cameraError ? <><Text bold>The camera didn’t start.</Text><Text color={t.muted}>Close other apps that use it and reload. You can also use a photo or type the number.</Text></>
            : permission && !permission.canAskAgain && !permission.granted ? (
              <><Text bold>Kuya can’t use the camera.</Text><Text color={t.muted}>Allow the camera for Kuya in your {Platform.OS === 'web' ? 'browser’s site settings' : 'phone’s settings'}, then come back. You can still use a photo or type the number.</Text>
                {Platform.OS !== 'web' ? <View style={{ marginTop: 12 }}><Button label="Open settings" quiet onPress={() => Linking.openSettings()} /></View> : null}</>
            ) : <><Text bold>Point your camera at a barcode.</Text><Text color={t.muted} style={{ marginBottom: 12 }}>Kuya reads the barcode on your phone. The picture is never saved or sent.</Text><Button label="Turn on camera" onPress={() => { request().catch(() => setCameraError(true)); }} /></>}
        </Card>
      )}
      {live ? <Text color={t.muted}>Hold the barcode inside the frame, about a hand’s width away.</Text> : null}
      {message ? <Card style={{ borderWidth: 1.5, borderColor: t.limited }}><Text accessibilityLiveRegion="polite">{message}</Text></Card> : null}
      {Platform.OS === 'web' ? (
        createElement('label', { style: { ...{ display: 'flex', minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif', fontSize: 15, fontWeight: 600, cursor: 'pointer', position: 'relative' }, border: `1.5px solid ${t.brand}`, color: t.brand } },
          reading ? 'Reading photo…' : 'Use a photo of a barcode',
          createElement('input', { id: 'barcode-photo', type: 'file', accept: 'image/*', disabled: reading, 'aria-label': 'Photo of a barcode', style: { position: 'absolute', inset: 0, opacity: 0, width: '100%', cursor: 'pointer' }, onChange: (e: { target: HTMLInputElement }) => { void fromPhoto(e.target.files?.[0]); e.target.value = ''; } }))
      ) : null}
      <Card>
        <Text bold style={{ marginBottom: 8 }}>Type the number under the bars</Text>
        <View style={{ gap: 10 }}>
          <TextInput value={typed} onChangeText={setTyped} onSubmitEditing={() => open(typed)} inputMode="numeric" maxLength={18} placeholder="9300650658516" placeholderTextColor={t.muted} accessibilityLabel="Barcode number" style={[styles.input, { borderColor: t.line, color: t.ink, letterSpacing: 1 }]} />
          <Button label="Look it up" onPress={() => open(typed)} disabled={!typed.trim()} />
        </View>
      </Card>
    </Page>
  );
}
