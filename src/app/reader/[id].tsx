import {
  PAGE_THEME_BACKGROUNDS,
  PageColorOverlay,
  resolvePageTheme,
} from '@/features/reader/PageColorOverlay';
import { PdfViewer } from '@/features/reader/PdfViewer';
import { useReader } from '@/features/reader/useReader';
import { confirm, select, tap, warn } from '@/lib/haptics';
import { useTheme } from '@/lib/ThemeProvider';
import type { PageTheme } from '@/lib/settings';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useCanGoBack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PdfError, PdfRef } from 'react-native-pdf';

const CONTROLS_HIDE_DELAY_MS = 3000;
const PAGE_THEME_ORDER: PageTheme[] = ['auto', 'white', 'sepia', 'night'];

export default function ReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const canGoBack = useCanGoBack();
  const {
    book,
    loading,
    notFound,
    currentPage,
    totalPages,
    readingMode,
    pageTheme,
    handleLoadComplete,
    handlePageChanged,
    toggleReadingMode,
    setPageTheme,
  } = useReader(id);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [jumpVisible, setJumpVisible] = useState(false);
  const [jumpInput, setJumpInput] = useState('');
  const [jumpError, setJumpError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const pdfRef = useRef<PdfRef>(null);
  const pageRef = useRef(currentPage);
  const pageRestoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const resolvedPageTheme = resolvePageTheme(pageTheme, isDark);
  const pageBackgroundColor = PAGE_THEME_BACKGROUNDS[resolvedPageTheme];
  const nextPageTheme =
    PAGE_THEME_ORDER[(PAGE_THEME_ORDER.indexOf(pageTheme) + 1) % PAGE_THEME_ORDER.length];

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => {
      hideTimerRef.current = null;
      setControlsVisible(false);
    }, CONTROLS_HIDE_DELAY_MS);
  }, [clearHideTimer]);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    if (!book || jumpVisible) {
      clearHideTimer();
      return;
    }

    scheduleHide();

    return clearHideTimer;
  }, [book, jumpVisible, clearHideTimer, scheduleHide]);

  useEffect(() => {
    pageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    if (notFound) {
      warn();
    }
  }, [notFound]);

  useEffect(() => {
    if (!isFullscreen || Platform.OS !== 'android') {
      return;
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setIsFullscreen(false);
      showControls();
      return true;
    });

    return () => subscription.remove();
  }, [isFullscreen, showControls]);

  useEffect(() => {
    return () => {
      if (pageRestoreTimerRef.current) {
        clearTimeout(pageRestoreTimerRef.current);
        pageRestoreTimerRef.current = null;
      }
    };
  }, []);

  const handleViewerPageChanged = useCallback(
    (page: number) => {
      pageRef.current = page;
      handlePageChanged(page);
    },
    [handlePageChanged]
  );

  const handlePdfError = useCallback((error: PdfError) => {
    console.error('[reader] pdf error', error);
    warn();
    setPdfError(error.message || 'Could not open this PDF.');
  }, []);

  const handleToggleReadingMode = useCallback(() => {
    select();
    toggleReadingMode();
    showControls();
  }, [showControls, toggleReadingMode]);

  const handleCyclePageTheme = useCallback(() => {
    select();
    setPageTheme(nextPageTheme);
    showControls();
  }, [nextPageTheme, setPageTheme, showControls]);

  const handleToggleFullscreen = useCallback(() => {
    select();

    const lastKnownPage = pageRef.current;

    if (pageRestoreTimerRef.current) {
      clearTimeout(pageRestoreTimerRef.current);
    }

    pageRestoreTimerRef.current = setTimeout(() => {
      pageRestoreTimerRef.current = null;

      if (pageRef.current !== lastKnownPage) {
        pdfRef.current?.setPage(lastKnownPage);
      }
    }, 150);

    setIsFullscreen((value) => !value);
    showControls();
  }, [showControls]);

  const handlePageTap = useCallback(() => {
    showControls();
  }, [showControls]);

  const openJumpModal = useCallback(() => {
    if (totalPages <= 0) {
      return;
    }

    clearHideTimer();
    setControlsVisible(true);
    setJumpInput(String(currentPage));
    setJumpError(null);
    setJumpVisible(true);
  }, [clearHideTimer, currentPage, totalPages]);

  const closeJumpModal = useCallback(() => {
    setJumpVisible(false);
    setControlsVisible(true);
    setJumpInput('');
    setJumpError(null);
  }, []);

  const handleJump = useCallback(() => {
    const value = jumpInput.trim();

    if (!/^\d+$/.test(value)) {
      warn();
      setJumpError('Enter a page number.');
      return;
    }

    const page = Number(value);

    if (page < 1 || page > totalPages) {
      warn();
      setJumpError(`Enter a page between 1 and ${totalPages}.`);
      return;
    }

    pdfRef.current?.setPage(page);
    confirm();
    closeJumpModal();
  }, [closeJumpModal, jumpInput, totalPages]);

  return (
    <>
      <Stack.Screen
        options={{
          title: book?.title ?? 'Reader',
          headerShown: !isFullscreen,
          contentStyle: { backgroundColor: pageBackgroundColor },
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerLeft: canGoBack
            ? () => (
                <Pressable
                  accessibilityLabel="Back"
                  accessibilityRole="button"
                  hitSlop={12}
                  onPress={() => {
                    tap();
                    router.back();
                  }}
                  style={styles.headerBackButton}
                >
                  <Ionicons color={colors.text} name="chevron-back" size={24} />
                </Pressable>
              )
            : undefined,
          headerRight: book
            ? () => (
                <View style={styles.headerActions}>
                  <Pressable
                    accessibilityHint="Changes the reader page color."
                    accessibilityLabel={`Page color: ${pageTheme}${
                      pageTheme === 'auto' ? ` (${resolvedPageTheme})` : ''
                    }. Switch to ${nextPageTheme}.`}
                    accessibilityRole="button"
                    hitSlop={12}
                    onPress={handleCyclePageTheme}
                    style={styles.headerButton}
                  >
                    <Ionicons color={colors.primary} name="color-palette-outline" size={22} />
                  </Pressable>
                  <Pressable
                    accessibilityHint="Changes the page layout."
                    accessibilityLabel={
                      readingMode === 'scroll' ? 'Switch to paged mode' : 'Switch to scroll mode'
                    }
                    accessibilityRole="button"
                    hitSlop={12}
                    onPress={handleToggleReadingMode}
                    style={styles.headerButton}
                  >
                    <Ionicons
                      color={colors.primary}
                      name={readingMode === 'scroll' ? 'swap-vertical' : 'swap-horizontal'}
                      size={22}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityHint="Toggles full screen reading."
                    accessibilityLabel={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                    accessibilityRole="button"
                    hitSlop={12}
                    onPress={handleToggleFullscreen}
                    style={styles.headerButton}
                  >
                    <Ionicons
                      color={colors.primary}
                      name={isFullscreen ? 'contract-outline' : 'expand-outline'}
                      size={22}
                    />
                  </Pressable>
                </View>
              )
            : undefined,
        }}
      />
      <StatusBar hidden={isFullscreen} />
      {loading ? (
        <View style={[styles.centered, { backgroundColor: pageBackgroundColor }]}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : notFound || book === null ? (
        <View style={[styles.centered, { backgroundColor: pageBackgroundColor }]}>
          <Text style={[styles.notFound, { color: colors.text }]}>Book not found</Text>
        </View>
      ) : (
        <View style={[styles.container, { backgroundColor: pageBackgroundColor }]}>
          {pdfError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: colors.surface, borderBottomColor: colors.danger },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{pdfError}</Text>
            </View>
          ) : null}
          <View style={styles.pdfContainer}>
            <PdfViewer
              key={readingMode}
              ref={pdfRef}
              fileUri={book.fileUri}
              initialPage={currentPage}
              readingMode={readingMode}
              onPageChanged={handleViewerPageChanged}
              onLoadComplete={handleLoadComplete}
              onError={handlePdfError}
              onPageTap={handlePageTap}
            />
            <PageColorOverlay mode={resolvedPageTheme} />
          </View>
          {isFullscreen && controlsVisible ? (
            <Pressable
              accessibilityHint="Returns to normal reading mode."
              accessibilityLabel="Exit full screen"
              accessibilityRole="button"
              hitSlop={8}
              onPress={handleToggleFullscreen}
              style={({ pressed }) => [
                styles.fullscreenExit,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  right: Math.max(insets.right, 8) + 8,
                  top: Math.max(insets.top, 8) + 8,
                },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons color={colors.text} name="contract-outline" size={22} />
            </Pressable>
          ) : null}
          {controlsVisible && !isFullscreen ? (
            <View
              pointerEvents="box-none"
              style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}
            >
              <Pressable
                accessibilityHint="Opens the page jump dialog."
                accessibilityLabel={`Page ${currentPage} of ${totalPages || 'unknown'}`}
                accessibilityRole="button"
                disabled={totalPages <= 0}
                hitSlop={8}
                onPress={openJumpModal}
                style={({ pressed }) => [
                  styles.pageButton,
                  { backgroundColor: colors.card, borderColor: colors.primary },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.pageCounter, { color: colors.primary }]}>
                  {currentPage} / {totalPages > 0 ? totalPages : '—'}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      )}
      <Modal
        animationType="fade"
        onRequestClose={closeJumpModal}
        transparent
        visible={jumpVisible}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
        >
          <Pressable
            accessibilityLabel="Close go to page dialog"
            accessibilityRole="button"
            onPress={closeJumpModal}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Go to page</Text>
            <TextInput
              accessibilityLabel="Page number"
              autoFocus
              keyboardType="number-pad"
              onChangeText={(value) => {
                setJumpInput(value);
                if (jumpError) {
                  setJumpError(null);
                }
              }}
              onSubmitEditing={handleJump}
              placeholder={`1–${totalPages}`}
              placeholderTextColor={colors.textSecondary}
              returnKeyType="go"
              selectTextOnFocus
              selectionColor={colors.primary}
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              value={jumpInput}
            />
            {jumpError ? (
              <Text style={[styles.modalError, { color: colors.danger }]}>{jumpError}</Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                onPress={closeJumpModal}
                style={({ pressed }) => [styles.modalButton, pressed && styles.pressed]}
              >
                <Text style={[styles.modalCancel, { color: colors.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={handleJump}
                style={({ pressed }) => [
                  styles.modalButton,
                  { backgroundColor: colors.primary },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.modalGo, { color: colors.background }]}>Go</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pdfContainer: {
    backgroundColor: '#FFFFFF',
    flex: 1,
    isolation: 'isolate',
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  notFound: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorBanner: {
    borderBottomWidth: 1,
    padding: 12,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  headerActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  headerButton: {
    paddingHorizontal: 4,
  },
  headerBackButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
  },
  fullscreenExit: {
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    opacity: 0.85,
    position: 'absolute',
    width: 48,
    zIndex: 1,
  },
  bottomBar: {
    alignItems: 'center',
    bottom: 0,
    left: 0,
    paddingTop: 10,
    position: 'absolute',
    right: 0,
  },
  pageButton: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  pageCounter: {
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
  modalOverlay: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    borderRadius: 16,
    gap: 12,
    maxWidth: 360,
    padding: 20,
    width: '100%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalInput: {
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlign: 'center',
  },
  modalError: {
    fontSize: 14,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  modalButton: {
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  modalCancel: {
    fontSize: 15,
    fontWeight: '600',
  },
  modalGo: {
    fontSize: 15,
    fontWeight: '600',
  },
});
