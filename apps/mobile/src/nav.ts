import type { Kind, ProductView } from '@kuya/core';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

export type Routes = {
  Home: undefined;
  Product: { gtin: string; format?: string };
  Add: { gtin?: string; from?: ProductView; kind?: Kind };
  Method: undefined;
};
export const useNav = () => useNavigation<NativeStackNavigationProp<Routes>>();
