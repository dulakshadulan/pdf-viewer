import {
  loadHapticsEnabled,
  setHapticsEnabledCache,
  updateHapticsEnabled,
} from '@/lib/haptics';
import { DEFAULT_HAPTICS_ENABLED } from '@/lib/settings';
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
}

const HapticsContext = createContext<HapticsContextValue | null>(null);

export function HapticsProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(DEFAULT_HAPTICS_ENABLED);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    loadHapticsEnabled()
      .then((savedEnabled) => {
        if (!active) {
          return;
        }

        setEnabledState(savedEnabled);
        setLoaded(true);
      })
      .catch((error) => {
        console.error('[haptics] failed to load preference', error);

        if (active) {
          setHapticsEnabledCache(DEFAULT_HAPTICS_ENABLED);
          setEnabledState(DEFAULT_HAPTICS_ENABLED);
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

  const value = useMemo(() => ({ enabled, setEnabled }), [enabled, setEnabled]);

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
