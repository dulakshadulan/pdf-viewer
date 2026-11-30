import { listBooks } from '@/db';
import { runDatabaseSmokeTest } from '@/db/devCheck';
import { errorMessage } from '@/lib/errors';
import { runFileSystemSmokeTest } from '@/lib/devCheck';
import { select, tap } from '@/lib/haptics';
import { useHaptics } from '@/lib/HapticsProvider';
import { useTheme } from '@/lib/ThemeProvider';
import {
  DEFAULT_PAGE_THEME,
  getPageTheme,
  setPageTheme as savePageTheme,
  type HapticStrength,
  type PageTheme,
  type ThemePreference,
} from '@/lib/settings';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

const THEME_OPTIONS: { label: string; value: ThemePreference }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

const PAGE_THEME_OPTIONS: { label: string; value: PageTheme }[] = [
  { label: 'Auto', value: 'auto' },
  { label: 'White', value: 'white' },
  { label: 'Sepia', value: 'sepia' },
  { label: 'Night', value: 'night' },
];

const HAPTIC_STRENGTH_OPTIONS: { label: string; value: HapticStrength }[] = [
  { label: 'Soft', value: 'soft' },
  { label: 'Normal', value: 'normal' },
  { label: 'Strong', value: 'strong' },
];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const { colors, preference, setPreference } = useTheme();
  const {
    enabled: hapticsEnabled,
    setEnabled: setHapticsEnabled,
    strength: hapticStrength,
    setStrength: setHapticStrength,
  } = useHaptics();
  const [pageTheme, setPageTheme] = useState<PageTheme>(DEFAULT_PAGE_THEME);
  const [bookCount, setBookCount] = useState<number | null>(null);
  const [fileTestResult, setFileTestResult] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      getPageTheme()
        .then((savedPageTheme) => {
          if (active) {
            setPageTheme(savedPageTheme);
          }
        })
        .catch((error) => {
          console.error('[settings] failed to load page theme', error);
        });

      return () => {
        active = false;
      };
    }, [])
  );

  const handlePageThemeChange = (nextPageTheme: PageTheme) => {
    select();
    setPageTheme(nextPageTheme);
    void savePageTheme(nextPageTheme).catch((error) => {
      console.error('[settings] failed to save page theme', error);
    });
  };

  const handleHapticsChange = (nextEnabled: boolean) => {
    void setHapticsEnabled(nextEnabled);

    if (nextEnabled) {
      tap();
    }
  };

  const handleHapticStrengthChange = (nextStrength: HapticStrength) => {
    if (!hapticsEnabled || nextStrength === hapticStrength) {
      return;
    }

    void setHapticStrength(nextStrength);
    tap();
  };

  const handleDatabaseSmokeTest = async () => {
    try {
      await runDatabaseSmokeTest(db);
    } catch (error) {
      console.error('[db smoke] failed', error);
    }
  };

  const handleLogBookCount = async () => {
    try {
      const books = await listBooks(db);
      setBookCount(books.length);
      console.log('[db] book count', books.length, books);
    } catch (error) {
      console.error('[db] book count failed', error);
    }
  };

  const handleFileSystemSmokeTest = async () => {
    try {
      const copiedUri = await runFileSystemSmokeTest();
      setFileTestResult(`File copy OK: ${copiedUri}`);
      console.log('[file smoke] ok', copiedUri);
    } catch (error) {
      setFileTestResult(`File copy failed: ${errorMessage(error)}`);
      console.error('[file smoke] failed', error);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      style={{ backgroundColor: colors.background }}
    >
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        A simple, free, offline PDF reader. Your PDFs stay on this device.
      </Text>

      <View
        style={[
          styles.appearanceCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
          Choose how the app looks.
        </Text>
        <View
          style={[
            styles.appearanceOptions,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {THEME_OPTIONS.map((option) => {
            const selected = preference === option.value;

            return (
              <Pressable
                key={option.value}
                accessibilityLabel={`${option.label} appearance`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  select();
                  void setPreference(option.value);
                }}
                style={({ pressed }) => [
                  styles.appearanceOption,
                  selected && { backgroundColor: colors.primary },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.appearanceOptionText,
                    { color: selected ? colors.background : colors.textSecondary },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.appearanceCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Page color</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
          Choose the page background in the reader.
        </Text>
        <View
          style={[
            styles.appearanceOptions,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {PAGE_THEME_OPTIONS.map((option) => {
            const selected = pageTheme === option.value;

            return (
              <Pressable
                key={option.value}
                accessibilityLabel={`${option.label} page color`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => handlePageThemeChange(option.value)}
                style={({ pressed }) => [
                  styles.appearanceOption,
                  selected && { backgroundColor: colors.primary },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.appearanceOptionText,
                    { color: selected ? colors.background : colors.textSecondary },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.appearanceCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Feedback</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
          Choose whether actions use small vibrations.
        </Text>
        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Haptic feedback</Text>
            <Text style={[styles.settingHint, { color: colors.textSecondary }]}>
              Vibrate on taps, selections, and errors.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Haptic feedback"
            ios_backgroundColor={colors.border}
            onValueChange={handleHapticsChange}
            trackColor={{ false: colors.border, true: colors.primary }}
            value={hapticsEnabled}
          />
        </View>
        <View
          style={[
            styles.appearanceOptions,
            { backgroundColor: colors.surface, borderColor: colors.border },
            !hapticsEnabled && styles.optionsDisabled,
          ]}
        >
          {HAPTIC_STRENGTH_OPTIONS.map((option) => {
            const selected = hapticStrength === option.value;

            return (
              <Pressable
                key={option.value}
                accessibilityLabel={`${option.label} haptic strength`}
                accessibilityRole="button"
                accessibilityState={{ disabled: !hapticsEnabled, selected }}
                disabled={!hapticsEnabled}
                onPress={() => handleHapticStrengthChange(option.value)}
                style={({ pressed }) => [
                  styles.appearanceOption,
                  selected && { backgroundColor: colors.primary },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.appearanceOptionText,
                    { color: selected ? colors.background : colors.textSecondary },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {__DEV__ ? (
        <>
          <Text style={[styles.debug, { color: colors.textSecondary }]}>
            Books in DB: {bookCount ?? '—'}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={handleLogBookCount}
            style={({ pressed }) => [
              styles.debugButton,
              { backgroundColor: colors.primary },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.debugButtonText, { color: colors.background }]}>
              Log book count
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={handleDatabaseSmokeTest}
            style={({ pressed }) => [
              styles.debugButton,
              { backgroundColor: colors.primary },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.debugButtonText, { color: colors.background }]}>
              Run DB smoke test
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={handleFileSystemSmokeTest}
            style={({ pressed }) => [
              styles.debugButton,
              { backgroundColor: colors.primary },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.debugButtonText, { color: colors.background }]}>
              Test file copy
            </Text>
          </Pressable>
          {fileTestResult ? (
            <Text style={[styles.debug, { color: colors.textSecondary }]}>{fileTestResult}</Text>
          ) : null}
        </>
      ) : (
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Your PDFs are stored on this device only.
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexGrow: 1,
    gap: 8,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  appearanceCard: {
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    marginTop: 8,
    maxWidth: 420,
    padding: 16,
    width: '100%',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 14,
  },
  appearanceOptions: {
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    padding: 4,
  },
  appearanceOption: {
    alignItems: 'center',
    borderRadius: 9,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
  },
  appearanceOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  optionsDisabled: {
    opacity: 0.5,
  },
  settingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 44,
  },
  settingText: {
    flex: 1,
    gap: 2,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  settingHint: {
    fontSize: 13,
  },
  debug: {
    fontSize: 14,
    textAlign: 'center',
  },
  debugButton: {
    alignItems: 'center',
    borderRadius: 10,
    maxWidth: 320,
    paddingHorizontal: 18,
    paddingVertical: 11,
    width: '100%',
  },
  debugButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.85,
  },
});
