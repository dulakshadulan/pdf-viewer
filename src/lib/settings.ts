import Storage from 'expo-sqlite/kv-store';

export type ReadingMode = 'scroll' | 'paged';

export const DEFAULT_READING_MODE: ReadingMode = 'scroll';

const READING_MODE_KEY = 'readingMode';

export async function getReadingMode(): Promise<ReadingMode> {
  const value = await Storage.getItem(READING_MODE_KEY);
  return value === 'paged' ? 'paged' : DEFAULT_READING_MODE;
}

export async function setReadingMode(mode: ReadingMode): Promise<void> {
  await Storage.setItem(READING_MODE_KEY, mode);
}

export type ThemePreference = 'system' | 'light' | 'dark';

export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';

const THEME_PREFERENCE_KEY = 'themePreference';

export async function getThemePreference(): Promise<ThemePreference> {
  const value = await Storage.getItem(THEME_PREFERENCE_KEY);
  return value === 'light' || value === 'dark' ? value : DEFAULT_THEME_PREFERENCE;
}

export async function setThemePreference(preference: ThemePreference): Promise<void> {
  await Storage.setItem(THEME_PREFERENCE_KEY, preference);
}

export type PageTheme = 'auto' | 'white' | 'sepia' | 'night';

export const DEFAULT_PAGE_THEME: PageTheme = 'auto';

const PAGE_THEME_KEY = 'pageTheme';

export async function getPageTheme(): Promise<PageTheme> {
  const value = await Storage.getItem(PAGE_THEME_KEY);
  return value === 'white' || value === 'sepia' || value === 'night'
    ? value
    : DEFAULT_PAGE_THEME;
}

export async function setPageTheme(theme: PageTheme): Promise<void> {
  await Storage.setItem(PAGE_THEME_KEY, theme);
}

export const DEFAULT_HAPTICS_ENABLED = true;

const HAPTICS_ENABLED_KEY = 'hapticsEnabled';

export async function getHapticsEnabled(): Promise<boolean> {
  const value = await Storage.getItem(HAPTICS_ENABLED_KEY);
  return value === 'false' ? false : DEFAULT_HAPTICS_ENABLED;
}

export async function setHapticsEnabled(enabled: boolean): Promise<void> {
  await Storage.setItem(HAPTICS_ENABLED_KEY, String(enabled));
}

export type HapticStrength = 'soft' | 'normal' | 'strong';

export const DEFAULT_HAPTIC_STRENGTH: HapticStrength = 'normal';

const HAPTIC_STRENGTH_KEY = 'hapticStrength';

export async function getHapticStrength(): Promise<HapticStrength> {
  const value = await Storage.getItem(HAPTIC_STRENGTH_KEY);
  return value === 'soft' || value === 'strong' ? value : DEFAULT_HAPTIC_STRENGTH;
}

export async function setHapticStrength(strength: HapticStrength): Promise<void> {
  await Storage.setItem(HAPTIC_STRENGTH_KEY, strength);
}
