import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import {
  getHapticsEnabled,
  setHapticsEnabled as saveHapticsEnabled,
} from './settings';

let enabled = true;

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

export function tap(): void {
  android(Haptics.AndroidHaptics.Virtual_Key, () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  );
}

export function select(): void {
  android(Haptics.AndroidHaptics.Segment_Tick, () => Haptics.selectionAsync());
}

export function confirm(): void {
  android(Haptics.AndroidHaptics.Confirm, () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  );
}

export function warn(): void {
  android(Haptics.AndroidHaptics.Reject, () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
  );
}

export function heavy(): void {
  android(Haptics.AndroidHaptics.Long_Press, () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
  );
}
