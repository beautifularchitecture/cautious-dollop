import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { api, IS_DEMO } from './api';
import type { Routes } from './nav';
import { AddScreen } from './screens/Add';
import { HistoryScreen, InviteScreen, MethodScreen, YouScreen } from './screens/Others';
import { ProductScreen } from './screens/Product';
import { ScanScreen } from './screens/Scan';
import { SearchScreen } from './screens/Search';
import { load, useStore } from './store';
import { useDark, useTheme } from './theme';
import { Icon, styles } from './ui';

const Stack = createNativeStackNavigator<Routes>();
const Tab = createBottomTabNavigator();

function Tabs() {
  const t = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.canvas }}>
      <Tab.Navigator initialRouteName={IS_DEMO ? 'Search' : 'Scan'} screenOptions={{ headerShown: false, tabBarActiveTintColor: t.brand, tabBarInactiveTintColor: t.muted, tabBarLabelPosition: 'below-icon', tabBarLabelStyle: { fontSize: 13 }, tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line, minHeight: 64 } }}>
        <Tab.Screen name="Scan" component={ScanScreen} options={{ tabBarIcon: ({ color }) => <Icon name="scan" color={color as string} /> }} />
        <Tab.Screen name="Search" component={SearchScreen} options={{ tabBarIcon: ({ color }) => <Icon name="search" color={color as string} /> }} />
        <Tab.Screen name="History" component={HistoryScreen} options={{ tabBarIcon: ({ color }) => <Icon name="history" color={color as string} /> }} />
        <Tab.Screen name="You" component={YouScreen} options={{ tabBarIcon: ({ color }) => <Icon name="you" color={color as string} /> }} />
      </Tab.Navigator>
    </SafeAreaView>
  );
}

export default function App() {
  const t = useTheme();
  const dark = useDark();
  const { ready, code } = useStore();
  const [gate, setGate] = useState<'checking' | 'open' | 'code'>(IS_DEMO ? 'open' : 'checking');
  useEffect(() => { void load(); }, []);
  // Ask for a code only when the server wants one. Offline still opens, for History.
  useEffect(() => { if (ready && !code && !IS_DEMO) void api.signIn('').then((r) => setGate(r === 'denied' ? 'code' : 'open')); }, [ready, code]);
  if (!ready || (!code && gate === 'checking')) return <View style={{ flex: 1, backgroundColor: t.canvas }} />;
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    <SafeAreaProvider>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {!code && gate === 'code' ? <SafeAreaView style={{ flex: 1, backgroundColor: t.canvas }}><InviteScreen /></SafeAreaView> : (
        <NavigationContainer documentTitle={{ formatter: () => 'Kuya' }} theme={{ ...base, colors: { ...base.colors, primary: t.brand, background: t.canvas, card: t.surface, text: t.ink, border: t.line } }}>
          <Stack.Navigator screenOptions={({ navigation }) => ({
            ...(Platform.OS === 'web' ? { headerLeft: () => <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => navigation.goBack()} style={[styles.center, { width: 48, height: 44 }]}><Icon name="back" color={t.brand} /></Pressable> } : {}),
            headerTintColor: t.brand, headerTitleStyle: { color: t.ink }, headerShadowVisible: false, headerStyle: { backgroundColor: t.canvas },
          })}>
            <Stack.Screen name="Home" component={Tabs} options={{ headerShown: false, title: 'Back' }} />
            <Stack.Screen name="Product" component={ProductScreen} options={{ title: '' }} />
            <Stack.Screen name="Add" component={AddScreen} options={{ title: '' }} />
            <Stack.Screen name="Method" component={MethodScreen} options={{ title: '' }} />
          </Stack.Navigator>
        </NavigationContainer>
      )}
    </SafeAreaProvider>
  );
}
