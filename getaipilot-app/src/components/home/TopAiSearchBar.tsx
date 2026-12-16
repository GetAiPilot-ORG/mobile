import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
} from '@/theme';
import { CompletionSuggestion } from './dashboardSearch';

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
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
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
      {/* Pill Search Input + SEARCH Button (Reference Layout) */}
      <View
        style={[
          styles.searchBarPill,
          getPlatformCardShadow(isDark, 'sm'),
          {
            backgroundColor: c.card,
          },
        ]}
      >
        <View style={styles.leftIconWrap}>
          <Ionicons
            name={isAiActive ? 'sparkles' : 'search-outline'}
            size={18}
            color={isAiActive ? c.accent : c.textSecondary}
          />
        </View>

        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={(text) => {
            onChangeText(text);
            if (!text.trim()) {
              setShowSuggestions(true);
            }
          }}
          onFocus={() => {
            if (!trimmed || (aiSuggestions && aiSuggestions.length > 0)) {
              setShowSuggestions(true);
            }
          }}
          onSubmitEditing={handleSearchPress}
          placeholder="Search any business (e.g. rummy, clinic, salon)..."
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

        {value.length > 0 ? (
          <Pressable
            onPress={handleClear}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear dashboard search"
            style={styles.clearBtn}
          >
            <Ionicons
              name="close-circle"
              size={18}
              color={c.textTertiary}
            />
          </Pressable>
        ) : null}

        <TouchableOpacity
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
            <Text
              style={[
                styles.searchButtonText,
                { color: c.buttonPrimaryForeground },
              ]}
            >
              SEARCH
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* AI Error Banner (shown transparently when AI endpoint fails, no fake fallback) */}
      {aiError && trimmed.length > 0 ? (
        <View
          style={[
            styles.errorBanner,
            {
              backgroundColor: c.destructiveSoft,
            },
          ]}
        >
          <View style={styles.errorHeaderRow}>
            <Ionicons
              name="alert-circle-outline"
              size={16}
              color={c.destructive}
            />
            <Text style={[styles.errorText, { color: c.destructive }]}>
              {aiError}
            </Text>
          </View>

          <View style={styles.errorActions}>
            {onRetry ? (
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  onRetry();
                }}
                style={[styles.errorActionBtn, { backgroundColor: c.destructive }]}
              >
                <Text style={styles.errorRetryText}>Retry</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={handleClear}
              style={[
                styles.errorActionBtn,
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
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Active AI Filter Summary Bar */}
      {trimmed.length > 0 && isAiActive && !shouldShowDropdown ? (
        <View style={styles.filterMetaWrap}>
          <View style={styles.filterStatusRow}>
            <View style={styles.filterStatusLeft}>
              <Ionicons name="sparkles" size={13} color={c.accent} />
              <Text
                numberOfLines={1}
                style={[styles.filterStatusText, { color: c.textSecondary }]}
              >
                {matchedCountText ?? `AI filtered dashboard for "${trimmed}"`}
              </Text>
            </View>

            <Pressable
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
              <Text style={[styles.resetPillText, { color: c.textPrimary }]}>
                Show all
              </Text>
            </Pressable>
          </View>

          {aiSummary ? (
            <View
              style={[
                styles.aiSummaryCard,
                {
                  backgroundColor: isDark
                    ? 'rgba(196, 181, 253, 0.10)'
                    : c.accentSoft,
                },
              ]}
            >
              <Ionicons name="sparkles" size={14} color={c.accent} />
              <Text style={[styles.aiSummaryText, { color: c.textPrimary }]}>
                {aiSummary}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Reference-Style Query Completion Dropdown (starter examples when empty, or AI completions) */}
      {shouldShowDropdown ? (
        <View
          style={[
            styles.suggestionsCard,
            getPlatformCardShadow(isDark, 'md'),
            {
              backgroundColor: c.card,
            },
          ]}
        >
          <View style={styles.suggestionsHeader}>
            <View style={styles.aiHintRow}>
              <Ionicons name="sparkles" size={12} color={c.accent} />
              <Text style={[styles.aiHintText, { color: c.textSecondary }]}>
                AI suggested refinements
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
            >
              <Ionicons name="close" size={16} color={c.textTertiary} />
            </Pressable>
          </View>

          {completions.map((item, idx) => (
            <TouchableOpacity
              key={`${item.fullQuery}-${idx}`}
              onPress={() => handlePickSuggestion(item.fullQuery)}
              style={styles.completionRow}
            >
              <Ionicons
                name="search-outline"
                size={14}
                color={c.textTertiary}
              />
              <Text numberOfLines={1} style={styles.completionText}>
                <Text style={{ color: c.textTertiary, fontWeight: '500' }}>
                  {item.prefix}
                </Text>
                <Text style={{ color: c.textPrimary, fontWeight: '700' }}>
                  {item.bold}
                </Text>
              </Text>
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
    height: 50,
    borderRadius: HOME_RADIUS.pill,
    paddingLeft: HOME_SPACING.md,
    paddingRight: 5,
    borderWidth: 0,
  },
  leftIconWrap: {
    marginRight: HOME_SPACING.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    paddingVertical: 8,
    paddingRight: 6,
  },
  clearBtn: {
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButton: {
    height: 40,
    minWidth: 82,
    paddingHorizontal: 18,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  errorBanner: {
    marginTop: HOME_SPACING.xs,
    borderRadius: HOME_RADIUS.card,
    padding: 12,
    gap: 8,
  },
  errorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  errorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.pill,
  },
  errorRetryText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  errorClearText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  filterMetaWrap: {
    marginTop: HOME_SPACING.xs,
    gap: 8,
  },
  filterStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
  },
  filterStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  filterStatusText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  resetPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  resetPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  aiSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.card,
  },
  aiSummaryText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  suggestionsCard: {
    marginTop: HOME_SPACING.xs,
    borderRadius: HOME_RADIUS.large,
    padding: HOME_SPACING.sm,
    borderWidth: 0,
    gap: 2,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  aiHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiHintText: {
    fontSize: 11,
    fontWeight: '700',
  },
  completionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: HOME_RADIUS.sm,
  },
  completionText: {
    flex: 1,
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
});
