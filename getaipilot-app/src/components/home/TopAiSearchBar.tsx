import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  BotMessageSquareIcon,
  Cancel01Icon,
  RefreshCwIcon,
  Search01Icon,
} from '@/constants/icons';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import * as Haptics from '@/utils/haptics';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
} from '@/theme';
import { CompletionSuggestion } from './dashboardSearch';

const MARQUEE_PLACEHOLDER =
  'Type your business or goal — e.g. Coaching Center, Dental Clinic, Restaurant, Salon, Clothing Shop, Real Estate, Agency...';
const MARQUEE_GAP = 48;

interface TopAiSearchBarProps {
  isDark: boolean;
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  onSubmitSearch?: (query: string) => void;
  onRetry?: () => void;
  isAiLoading?: boolean;
  isAiActive?: boolean;
  aiSummary?: string;
  aiError?: string | null;
  aiSuggestions?: CompletionSuggestion[];
  matchedCountText?: string;
}

export function TopAiSearchBar({
  isDark,
  value,
  onChangeText,
  onClear,
  onSubmitSearch,
  onRetry,
  isAiLoading = false,
  isAiActive = false,
  aiSummary,
  aiError,
  aiSuggestions,
  matchedCountText,
}: TopAiSearchBarProps) {
  const c = getColors(isDark);
  const reducedMotion = useReducedMotion();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [placeholderWidth, setPlaceholderWidth] = useState(0);
  const marqueeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (value.length > 0 || placeholderWidth <= 0 || reducedMotion) {
      marqueeAnim.setValue(0);
      return;
    }

    const cycleDistance = placeholderWidth + MARQUEE_GAP;
    marqueeAnim.setValue(0);
    const loop = Animated.loop(
      Animated.timing(marqueeAnim, {
        toValue: -cycleDistance,
        duration: Math.max(9000, cycleDistance * 24),
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();

    return () => {
      loop.stop();
    };
  }, [value.length, placeholderWidth, reducedMotion, marqueeAnim]);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    }
  };

  const trimmed = value.trim();
  const completions = useMemo(() => {
    if (!trimmed) {
      return [];
    }
    return aiSuggestions ?? [];
  }, [trimmed, aiSuggestions]);

  const shouldShowDropdown = showSuggestions && completions.length > 0;

  const surfaceBg = isDark ? '#15151C' : c.card;
  const darkHairline = isDark
    ? { borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)' }
    : { borderWidth: 0 };

  const handleSearchPress = () => {
    triggerHaptic();
    setShowSuggestions(false);
    Keyboard.dismiss();
    if (trimmed) {
      onSubmitSearch?.(trimmed);
    }
  };

  const handlePickSuggestion = (fullQuery: string) => {
    triggerHaptic();
    onChangeText(fullQuery);
    setShowSuggestions(false);
    Keyboard.dismiss();
    onSubmitSearch?.(fullQuery);
  };

  const handleClear = () => {
    triggerHaptic();
    onClear();
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  return (
    <View style={styles.wrapper}>
      {/* Concentric Pill Search Bar */}
      <View
        style={[
          styles.searchBarPill,
          getPlatformCardShadow(isDark, 'sm'),
          darkHairline,
          { backgroundColor: surfaceBg },
        ]}
      >
        <View
          style={[
            styles.leftIconBadge,
            {
              backgroundColor: isAiActive
                ? isDark
                  ? 'rgba(196, 181, 253, 0.14)'
                  : c.accentSoft
                : isDark
                  ? 'rgba(255, 255, 255, 0.06)'
                  : c.surfaceSecondary,
            },
          ]}
        >
          <HugeiconsIcon
            icon={isAiActive ? BotMessageSquareIcon : Search01Icon}
            size={17}
            color={isAiActive ? c.accent : c.textSecondary}
            strokeWidth={2}
          />
        </View>

        <View style={styles.inputWrap}>
          {value.length === 0 ? (
            <View pointerEvents="none" style={styles.marqueeClip}>
              <Animated.View
                style={[
                  styles.marqueeTrack,
                  { transform: [{ translateX: marqueeAnim }] },
                ]}
              >
                <Text
                  numberOfLines={1}
                  onLayout={(e) => {
                    const w = Math.ceil(e.nativeEvent.layout.width);
                    if (w > 0 && Math.abs(w - placeholderWidth) > 2) {
                      setPlaceholderWidth(w);
                    }
                  }}
                  style={[styles.marqueeText, { color: c.inputPlaceholder }]}
                >
                  {MARQUEE_PLACEHOLDER}
                </Text>
                <View style={{ width: MARQUEE_GAP }} />
                <Text
                  numberOfLines={1}
                  style={[styles.marqueeText, { color: c.inputPlaceholder }]}
                >
                  {MARQUEE_PLACEHOLDER}
                </Text>
              </Animated.View>
            </View>
          ) : null}

          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={(text) => {
              onChangeText(text);
              if (!text.trim()) {
                setShowSuggestions(false);
              }
            }}
            onFocus={() => {
              if (trimmed && aiSuggestions && aiSuggestions.length > 0) {
                setShowSuggestions(true);
              }
            }}
            onSubmitEditing={handleSearchPress}
            placeholder=""
            placeholderTextColor={c.inputPlaceholder}
            returnKeyType="search"
            autoCorrect={false}
            style={[
              styles.input,
              {
                color: c.textPrimary,
              },
            ]}
          />
        </View>

        {value.length > 0 ? (
          <TouchableOpacity
            onPress={handleClear}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear dashboard search"
            style={[
              styles.clearCircleBtn,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : c.surfaceSecondary,
              },
            ]}
          >
            <HugeiconsIcon
              icon={Cancel01Icon}
              size={12}
              color={c.textSecondary}
              strokeWidth={2.4}
            />
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSearchPress}
          accessibilityRole="button"
          accessibilityLabel="Search and filter dashboard with AI"
          style={[
            styles.searchButton,
            {
              backgroundColor: c.buttonPrimary,
            },
          ]}
        >
          {isAiLoading ? (
            <ActivityIndicator size="small" color={c.buttonPrimaryForeground} />
          ) : (
            <View style={styles.searchButtonInner}>
              <Text
                style={[
                  styles.searchButtonText,
                  { color: c.buttonPrimaryForeground },
                ]}
              >
                Search
              </Text>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={14}
                color={c.buttonPrimaryForeground}
                strokeWidth={2.4}
              />
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* AI Error Banner */}
      {aiError && trimmed.length > 0 ? (
        <View
          style={[
            styles.errorBanner,
            {
              backgroundColor: c.destructiveSoft,
              borderWidth: isDark ? 1 : 0,
              borderColor: 'rgba(255, 69, 58, 0.24)',
            },
          ]}
        >
          <View style={styles.errorHeaderRow}>
            <View
              style={[
                styles.errorIconBadge,
                { backgroundColor: 'rgba(255, 69, 58, 0.16)' },
              ]}
            >
              <HugeiconsIcon
                icon={Cancel01Icon}
                size={12}
                color={c.destructive}
                strokeWidth={2.5}
              />
            </View>
            <Text style={[styles.errorText, { color: c.destructive }]}>
              {aiError}
            </Text>
          </View>

          <View style={styles.errorActions}>
            {onRetry ? (
              <TouchableOpacity
                onPress={() => {
                  triggerHaptic();
                  onRetry();
                }}
                style={[
                  styles.errorActionBtn,
                  {
                    backgroundColor: c.destructive,
                  },
                ]}
              >
                <HugeiconsIcon
                  icon={RefreshCwIcon}
                  size={12}
                  color="#FFFFFF"
                  strokeWidth={2.2}
                />
                <Text style={styles.errorRetryText}>Retry</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              onPress={handleClear}
              style={[styles.errorActionBtn,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.12)'
                  : 'rgba(0, 0, 0, 0.08)',
              },
              ]}
            >
              <Text style={[styles.errorClearText, { color: c.textPrimary }]}>
                Show all
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Unified AI Result & Insight Card */}
      {trimmed.length > 0 && isAiActive && !shouldShowDropdown ? (
        <View
          style={[
            styles.resultCard,
            getPlatformCardShadow(isDark, 'sm'),
            darkHairline,
            { backgroundColor: surfaceBg },
          ]}
        >
          <View style={styles.resultHeaderRow}>
            <View style={styles.resultMetaLeft}>
              <View
                style={[
                  styles.aiBadgePill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(196, 181, 253, 0.14)'
                      : c.accentSoft,
                  },
                ]}
              >
                <HugeiconsIcon
                  icon={BotMessageSquareIcon}
                  size={12}
                  color={c.accent}
                  strokeWidth={2.2}
                />
                <Text style={[styles.aiBadgeText, { color: c.accent }]}>
                  AI Match
                </Text>
              </View>

              {matchedCountText ? (
                <Text
                  numberOfLines={1}
                  style={[styles.resultCountText, { color: c.textSecondary }]}
                >
                  {matchedCountText}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={handleClear}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Reset dashboard filter"
              style={[
                styles.resetPill,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : c.surfaceSecondary,
                },
              ]}
            >
              <HugeiconsIcon
                icon={Cancel01Icon}
                size={11}
                color={c.textSecondary}
                strokeWidth={2.4}
              />
              <Text style={[styles.resetPillText, { color: c.textPrimary }]}>
                Show all
              </Text>
            </TouchableOpacity>
          </View>

          {aiSummary ? (
            <Text style={[styles.aiSummaryText, { color: c.textPrimary }]}>
              {aiSummary}
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* AI Refinements Dropdown */}
      {shouldShowDropdown ? (
        <View
          style={[
            styles.suggestionsCard,
            getPlatformCardShadow(isDark, 'md'),
            darkHairline,
            { backgroundColor: surfaceBg },
          ]}
        >
          <View style={styles.suggestionsHeader}>
            <View style={styles.aiHintRow}>
              <HugeiconsIcon
                icon={BotMessageSquareIcon}
                size={13}
                color={c.accent}
                strokeWidth={2.1}
              />
              <Text style={[styles.aiHintText, { color: c.textSecondary }]}>
                Refine with AI
              </Text>
            </View>

            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setShowSuggestions(false);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Hide search suggestions"
              style={styles.closeSuggestBtn}
            >
              <HugeiconsIcon
                icon={Cancel01Icon}
                size={14}
                color={c.textTertiary}
                strokeWidth={2.2}
              />
            </Pressable>
          </View>

          {completions.map((item, idx) => (
            <TouchableOpacity
              key={`${item.fullQuery}-${idx}`}
              activeOpacity={0.75}
              onPress={() => handlePickSuggestion(item.fullQuery)}
              style={styles.completionRow}
            >
              <HugeiconsIcon
                icon={Search01Icon}
                size={14}
                color={c.textTertiary}
                strokeWidth={2}
              />
              <Text numberOfLines={1} style={styles.completionText}>
                <Text style={{ color: c.textTertiary, fontWeight: '500' }}>
                  {item.prefix}
                </Text>
                <Text style={{ color: c.textPrimary, fontWeight: '700' }}>
                  {item.bold}
                </Text>
              </Text>
              <HugeiconsIcon
                icon={ArrowUpRight01Icon}
                size={14}
                color={c.textTertiary}
                strokeWidth={2}
              />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.md,
    zIndex: 20,
  },
  searchBarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: HOME_RADIUS.pill,
    paddingLeft: 8,
    paddingRight: 6,
  },
  leftIconBadge: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  inputWrap: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 6,
    position: 'relative',
  },
  marqueeClip: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    justifyContent: 'center',
    zIndex: 1,
  },
  marqueeTrack: {
    position: 'absolute',
    left: 0,
    width: 6000,
    flexDirection: 'row',
    alignItems: 'center',
  },
  marqueeText: {
    fontSize: 13.5,
    fontWeight: '500',
    includeFontPadding: false,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 0,
    backgroundColor: 'transparent',
    zIndex: 2,
    includeFontPadding: false,
  },
  clearCircleBtn: {
    width: 26,
    height: 26,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  searchButton: {
    height: 40,
    minWidth: 88,
    paddingHorizontal: 15,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  searchButtonText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  errorBanner: {
    marginTop: HOME_SPACING.sm,
    borderRadius: HOME_RADIUS.large,
    padding: 14,
    gap: 10,
  },
  errorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorIconBadge: {
    width: 24,
    height: 24,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  errorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.pill,
  },
  errorRetryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  errorClearText: {
    fontSize: 12,
    fontWeight: '700',
  },
  resultCard: {
    marginTop: HOME_SPACING.sm,
    borderRadius: HOME_RADIUS.large,
    padding: 14,
    gap: 10,
  },
  resultHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  resultMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  aiBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  aiBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  resultCountText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  resetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.pill,
  },
  resetPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  aiSummaryText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
    letterSpacing: -0.1,
  },
  suggestionsCard: {
    marginTop: HOME_SPACING.sm,
    borderRadius: HOME_RADIUS.large,
    padding: 12,
    gap: 2,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingBottom: 6,
  },
  aiHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiHintText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  closeSuggestBtn: {
    padding: 4,
  },
  completionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: HOME_RADIUS.sm,
  },
  completionText: {
    flex: 1,
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
});
