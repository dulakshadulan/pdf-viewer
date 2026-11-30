import {
  loadHapticStrength,
  loadHapticsEnabled,
  setHapticStrengthCache,
  setHapticsEnabledCache,
  updateHapticStrength,
  updateHapticsEnabled,
} from '@/lib/haptics';
import {
  DEFAULT_HAPTIC_STRENGTH,
  DEFAULT_HAPTICS_ENABLED,
  type HapticStrength,
} from '@/lib/settings';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface HapticsContextValue {
  enabled: boolean;
  setEnabled: (enabled: boolean) => Promise<void>;
  strength: HapticStrength;
  setStrength: (strength: HapticStrength) => Promise<void>;
}

const HapticsContext = createContext<HapticsContextValue | null>(null);

export function HapticsProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(DEFAULT_HAPTICS_ENABLED);
  const [strength, setStrengthState] = useState<HapticStrength>(DEFAULT_HAPTIC_STRENGTH);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([loadHapticsEnabled(), loadHapticStrength()])
      .then(([savedEnabled, savedStrength]) => {
        if (!active) {
          return;
        }

        setEnabledState(savedEnabled);
        setStrengthState(savedStrength);
        setLoaded(true);
      })
      .catch((error) => {
        console.error('[haptics] failed to load preferences', error);

        if (active) {
          setHapticsEnabledCache(DEFAULT_HAPTICS_ENABLED);
          setHapticStrengthCache(DEFAULT_HAPTIC_STRENGTH);
          setEnabledState(DEFAULT_HAPTICS_ENABLED);
          setStrengthState(DEFAULT_HAPTIC_STRENGTH);
          setLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const setEnabled = useCallback(async (nextEnabled: boolean) => {
    setHapticsEnabledCache(nextEnabled);
    setEnabledState(nextEnabled);

    try {
      await updateHapticsEnabled(nextEnabled);
    } catch (error) {
      console.error('[haptics] failed to save preference', error);
    }
  }, []);

  const setStrength = useCallback(async (nextStrength: HapticStrength) => {
    setHapticStrengthCache(nextStrength);
    setStrengthState(nextStrength);

    try {
      await updateHapticStrength(nextStrength);
    } catch (error) {
      console.error('[haptics] failed to save strength', error);
    }
  }, []);

  const value = useMemo(
    () => ({ enabled, setEnabled, strength, setStrength }),
    [enabled, setEnabled, strength, setStrength]
  );

  if (!loaded) {
    return null;
  }

  return <HapticsContext.Provider value={value}>{children}</HapticsContext.Provider>;
}

export function useHaptics(): HapticsContextValue {
  const value = useContext(HapticsContext);

  if (!value) {
    throw new Error('useHaptics must be used within a HapticsProvider');
  }

  return value;
}
