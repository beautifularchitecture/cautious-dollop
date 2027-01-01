import { parseBarcode, readScan, type PackDate, type ScanResult } from '@kuya/core';
import { useIsFocused } from '@react-navigation/native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, TextInput, View } from 'react-native';
import { IS_DEMO } from '../api';
import { useNav } from '../nav';
import { FORMATS, prepareScanner, readPhoto, sharpenCamera } from '../scanner';
import { setState, useStore } from '../store';
import { useTheme } from '../theme';
import { Brand, Button, Card, Credit, Page, PhotoButton, Text, styles } from '../ui';

const MESSAGES = {
  invalid_barcode: 'That number isn’t a complete barcode. Check the digits under the bars.',
  not_a_product: 'That square code isn’t a product code. Scan the bars instead, or search by name.',
  in_store_code: 'This code was printed by the shop, so it can’t be looked up. Try searching by name.',
};

// Browsers give the camera only to secure pages (https, or this same computer).
const insecure = Platform.OS === 'web' && !window.isSecureContext;

function Frame({ found }: { found: boolean }) {
  const color = found ? '#4ADE80' : '#FFFFFF';
  const corner = { position: 'absolute', width: 44, height: 44, borderColor: color } as const;
  const w = found ? 7 : 5;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 28, right: 28, top: 80, height: 170 }}>
      <View style={[corner, { left: 0, top: 0, borderLeftWidth: w, borderTopWidth: w, borderTopLeftRadius: 14 }]} />
      <View style={[corner, { right: 0, top: 0, borderRightWidth: w, borderTopWidth: w, borderTopRightRadius: 14 }]} />
      <View style={[corner, { left: 0, bottom: 0, borderLeftWidth: w, borderBottomWidth: w, borderBottomLeftRadius: 14 }]} />
      <View style={[corner, { right: 0, bottom: 0, borderRightWidth: w, borderBottomWidth: w, borderBottomRightRadius: 14 }]} />
    </View>
  );
}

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
  const lastBad = useRef({ key: '', times: 0 });
  const packDates = useRef(new Map<string, PackDate>());
  const done = useRef(false);
  const [found, setFound] = useState(false);
  const { camera } = useStore();

  useEffect(() => { prepareScanner().finally(() => setPrepared(true)); }, []);
  useEffect(() => { if (focused) { done.current = false; last.current = ''; lastBad.current = { key: '', times: 0 }; packDates.current.clear(); setFound(false); } }, [focused]);
  // After the first time, the camera starts by itself. The browser or phone may still ask.
  const asked = useRef(false);
  useEffect(() => {
    if (!focused || !camera || asked.current || insecure || IS_DEMO || !permission || permission.granted || !permission.canAskAgain) return;
    asked.current = true;
    request().catch(() => setCameraError(true));
  }, [focused, camera, permission, request]);

  const open = (result: ScanResult) => {
    if (!result.ok) { setMessage(MESSAGES[result.reason]); return false; }
    setMessage('');
    nav.navigate('Product', { gtin: result.gtin, packDate: result.packDate });
    return true;
  };

  // Accept a product only after reading it twice in a row: a single misread could show the wrong one.
  // One picture can hold several codes, so compare product numbers, and do not let other codes interrupt.
  const onScan = ({ data, type }: BarcodeScanningResult) => {
    if (done.current) return;
    const result = readScan(data, type);
    if (!result.ok) {
      const key = `${type}:${data}`;
      const bad = lastBad.current;
      lastBad.current = bad.key === key ? { key, times: bad.times + 1 } : { key, times: 1 };
      // Wait a moment first: the code we want may be right beside it.
      if (lastBad.current.times === 20) setMessage(MESSAGES[result.reason]);
      return;
    }
    if (result.packDate) packDates.current.set(result.gtin, result.packDate);
    if (last.current !== result.gtin) { last.current = result.gtin; return; }
    done.current = true;
    setFound(true);
    if (Platform.OS === 'web') navigator.vibrate?.(60);
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setTimeout(() => open({ ...result, packDate: packDates.current.get(result.gtin) }), 250); // long enough to see the frame turn green
  };

  const fromPhoto = async (file: File) => {
    setReading(true);
    setMessage('');
    try {
      const hit = await readPhoto(file);
      if (hit) open(readScan(hit.data, hit.format));
      else setMessage('We couldn’t find a barcode in that photo. Fill the picture with the bars, keep it sharp, and try again.');
    } catch { setMessage('That photo couldn’t be read. Type the number instead.'); }
    setReading(false);
  };

  const live = !IS_DEMO && !insecure && permission?.granted && !cameraError;
  return (
    <Page>
      <Brand />
      <Text size="large" bold accessibilityRole="header">Scan a barcode</Text>
      {live ? (
        <View style={{ height: 320, borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' }}>
          {focused && prepared ? <CameraView style={{ flex: 1 }} facing="back" enableTorch={torch} barcodeScannerSettings={{ barcodeTypes: [...FORMATS] }} onBarcodeScanned={onScan} onCameraReady={sharpenCamera} onMountError={() => setCameraError(true)} /> : null}
          <Frame found={found} />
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
            ) : <><Text bold>Point your camera at a barcode.</Text><Text color={t.muted} style={{ marginBottom: 12 }}>Kuya reads the barcode on your phone. The picture is never saved or sent.</Text><Button label="Turn on camera" onPress={() => { asked.current = true; request().then((r) => { if (r.granted) setState({ camera: true }); }).catch(() => setCameraError(true)); }} /></>}
        </Card>
      )}
      {live ? <Text color={t.muted} accessibilityLiveRegion="polite">{found ? 'Found it.' : 'Point the frame at the barcode, or the square code on newer packs. Kuya reads it by itself.'}</Text> : null}
      {message ? <Card style={{ borderWidth: 1.5, borderColor: t.limited }}><Text accessibilityLiveRegion="polite">{message}</Text></Card> : null}
      {Platform.OS === 'web' ? (
        <PhotoButton id="barcode-photo" label="Use a photo of a barcode" busy={reading ? 'Reading photo…' : undefined} onPhoto={(f) => { void fromPhoto(f); }} />
      ) : null}
      <Card>
        <Text bold style={{ marginBottom: 8 }}>Type the number under the bars</Text>
        <View style={{ gap: 10 }}>
          <TextInput value={typed} onChangeText={setTyped} onSubmitEditing={() => open(parseBarcode(typed))} inputMode="numeric" maxLength={18} placeholder="9300650658516" placeholderTextColor={t.muted} accessibilityLabel="Barcode number" style={[styles.input, { borderColor: t.line, color: t.ink, letterSpacing: 1 }]} />
          <Button label="Look it up" onPress={() => open(parseBarcode(typed))} disabled={!typed.trim()} />
        </View>
      </Card>
      <Credit />
    </Page>
  );
}
