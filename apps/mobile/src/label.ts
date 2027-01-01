import { Platform } from 'react-native';
import type { LabelNutrition } from '@kuya/core';
import { api, IS_DEMO } from './api';

export const canReadLabels = Platform.OS === 'web' && !IS_DEMO;

/** Turn the photo upright and make it small enough to send quickly, but still sharp enough to read. */
async function shrink(file: Blob): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const g = canvas.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.85); // also drops the location and other details stored in the photo
}

export type IngredientsRead = { ingredients: { text: string; unclear: number } | null; cutOff: boolean };
export const readIngredients = async (file: Blob) => api.readLabel<IngredientsRead>('ingredients', await shrink(file));
export const readNutritionPanel = async (file: Blob) => api.readLabel<LabelNutrition>('nutrition', await shrink(file));
