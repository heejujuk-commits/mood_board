import type { PinterestPin } from './types';
import { normalizeImageKey } from './utils';

const STORAGE_KEY = 'moodboard-saved-refs';

export function loadSavedPins(): PinterestPin[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PinterestPin[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedPins(pins: PinterestPin[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pins.slice(0, 80)));
}

export function toggleSavedPin(pins: PinterestPin[], pin: PinterestPin): PinterestPin[] {
  const key = normalizeImageKey(pin.imageUrl);
  const exists = pins.some((p) => normalizeImageKey(p.imageUrl) === key);
  if (exists) {
    return pins.filter((p) => normalizeImageKey(p.imageUrl) !== key);
  }
  return [{ ...pin }, ...pins];
}

export function savedUrlSet(pins: PinterestPin[]): Set<string> {
  return new Set(pins.map((p) => normalizeImageKey(p.imageUrl)));
}
