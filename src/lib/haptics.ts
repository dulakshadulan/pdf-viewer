import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import {
  DEFAULT_HAPTIC_STRENGTH,
  getHapticStrength,
  getHapticsEnabled,
  setHapticStrength as saveHapticStrength,
  setHapticsEnabled as saveHapticsEnabled,
  type HapticStrength,
} from './settings';

let enabled = true;
let strength: HapticStrength = DEFAULT_HAPTIC_STRENGTH;

function run(effect: () => Promise<void>): void {
  if (!enabled) {
    return;
  }

  try {
    void effect().catch(() => {});
  } catch {}
}

function android(type: Haptics.AndroidHaptics, fallback: () => Promise<void>): void {
  if (!enabled) {
    return;
  }

  if (Platform.OS !== 'android') {
    run(fallback);
    return;
  }

  void Haptics.performAndroidHapticsAsync(type).catch(() => run(fallback));
}

export function setHapticsEnabledCache(value: boolean): void {
  enabled = value;
}

export async function loadHapticsEnabled(): Promise<boolean> {
  const value = await getHapticsEnabled();
  enabled = value;
  return value;
}

export async function updateHapticsEnabled(value: boolean): Promise<void> {
  enabled = value;
  await saveHapticsEnabled(value);
}

export function setHapticStrengthCache(value: HapticStrength): void {
  strength = value;
}

export async function loadHapticStrength(): Promise<HapticStrength> {
  const value = await getHapticStrength();
  strength = value;
  return value;
}

export async function updateHapticStrength(value: HapticStrength): Promise<void> {
  strength = value;
  await saveHapticStrength(value);
}

export function tap(): void {
  if (strength === 'strong') {
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
    return;
  }

  android(Haptics.AndroidHaptics.Virtual_Key, () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  );
}

export function select(): void {
  if (strength === 'strong') {
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
    return;
  }

  android(Haptics.AndroidHaptics.Segment_Tick, () => Haptics.selectionAsync());
}

export function confirm(): void {
  if (strength === 'strong') {
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
    return;
  }

  android(Haptics.AndroidHaptics.Confirm, () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  );
}

export function warn(): void {
  if (strength === 'strong') {
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
    return;
  }

  android(Haptics.AndroidHaptics.Reject, () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
  );
}

export function heavy(): void {
  if (strength === 'strong') {
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
    return;
  }

  android(Haptics.AndroidHaptics.Long_Press, () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
  );
}
