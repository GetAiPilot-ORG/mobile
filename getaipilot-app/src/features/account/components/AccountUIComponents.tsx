import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { HOME_SPACING, HOME_RADIUS, HOME_CONTRAST_COLORS } from '@/theme/homeTokens';
import { getColors } from '@/theme';

// ─── Strict 8pt Spacing Scale ──────────────────────────────────────────────────
export const ACCOUNT_SPACING = {
  s4: HOME_SPACING.xxs, // 4
  s8: HOME_SPACING.xs,  // 8
  s12: HOME_SPACING.sm, // 12
  s16: HOME_SPACING.md, // 16
  s24: HOME_SPACING.lg, // 24
  s32: HOME_SPACING.xl, // 32
} as const;

// Extra right padding on interactive rows so controls stay clear of the floating assistant bubble
export const SAFE_BUBBLE_RIGHT_PADDING = 52;

// ─── Responsive Layout Hook for All Phone & Tablet Screens ───────────────────
export function useAccountLayout() {
  const { width } = useWindowDimensions();
  const isCompact = width < 360;
  const isNarrow = width < 390;
  const isWide = width >= 640;

  return {
    width,
    isCompact,
    isNarrow,
    isWide,
    horizontalPadding: isCompact ? 12 : ACCOUNT_SPACING.s16,
    cardPadding: isCompact ? 12 : ACCOUNT_SPACING.s16,
    rowRightPadding: isCompact
      ? 24
      : SAFE_BUBBLE_RIGHT_PADDING - ACCOUNT_SPACING.s16,
    avatarSize: isCompact ? 48 : 56,
    contentMaxWidth: isWide ? 680 : undefined,
  };
}

// ─── Safe Haptic Helper (Prevents UnavailabilityError crashes on Android / Web) ─
export const safeHaptic = {
  impact: (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    try {
      Haptics.impactAsync(style).catch(() => { });
    } catch { }
  },
  selection: () => {
    try {
      Haptics.selectionAsync().catch(() => { });
    } catch { }
  },
  notification: (type: Haptics.NotificationFeedbackType = Haptics.NotificationFeedbackType.Success) => {
    try {
      Haptics.notificationAsync(type).catch(() => { });
    } catch { }
  },
};

// ─── Theme Colors (Derived from codebase theme tokens) ────────────────────────
export interface AccountPalette {
  background: string;
  card: string;
  primary: string;
  primaryLight: string;
  accent: string;
  accentSoft: string;
  accentForeground: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  success: string;
  danger: string;
  divider: string;
}

export function getAccountPalette(isDark: boolean): AccountPalette {
  const themeColors = getColors(isDark);
  const contrast = HOME_CONTRAST_COLORS[isDark ? 'dark' : 'light'];
  return {
    background: themeColors.background,
    card: themeColors.card,
    primary: themeColors.textPrimary,
    primaryLight: themeColors.surfaceSecondary,
    accent: themeColors.accent,
    accentSoft: themeColors.accentSoft,
    accentForeground: themeColors.accentForeground,
    textPrimary: themeColors.textPrimary,
    textSecondary: isDark ? contrast.textSecondary : themeColors.textSecondary,
    textMuted: isDark ? themeColors.textMuted : themeColors.textTertiary,
    border: themeColors.cardBorder,
    success: themeColors.success,
    danger: themeColors.destructive,
    divider: themeColors.divider,
  };
}

// ─── Reusable Card Container ──────────────────────────────────────────────────
export const AccountCard: React.FC<{
  children: React.ReactNode;
  isDark: boolean;
  style?: ViewStyle;
  noPadding?: boolean;
}> = ({ children, isDark, style, noPadding = false }) => {
  const palette = getAccountPalette(isDark);
  const { cardPadding } = useAccountLayout();
  return (
    <View
      style={[
        styles.cardOuter,
        {
          backgroundColor: palette.card,
          borderWidth: 1,
          borderColor: palette.border,
          padding: noPadding ? 0 : cardPadding,
        },
        !isDark && {
          shadowColor: '#0F172A',
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

// ─── Section Header ───────────────────────────────────────────────────────────
export const SectionHeading: React.FC<{
  title: string;
  isDark: boolean;
  rightAction?: React.ReactNode;
}> = ({ title, isDark, rightAction }) => {
  const palette = getAccountPalette(isDark);
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
        {title}
      </Text>
      {rightAction}
    </View>
  );
};

// ─── Info Row (Label-Value) ───────────────────────────────────────────────────
export const InfoRow: React.FC<{
  label: string;
  value: string;
  isDark: boolean;
  isLast?: boolean;
}> = ({ label, value, isDark, isLast = false }) => {
  const palette = getAccountPalette(isDark);
  return (
    <View
      style={[
        styles.infoRow,
        !isLast && { borderBottomColor: palette.divider, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}
    >
      <Text style={[styles.infoLabel, { color: palette.textSecondary }]}>{label}</Text>
      <Text
        style={[styles.infoValue, { color: palette.textPrimary }]}
        numberOfLines={1}
      >
        {value || '—'}
      </Text>
    </View>
  );
};

// ─── Aligned Settings Row (Grid + Vertically Centered Control) ────────────────
export const SettingsRow: React.FC<{
  icon?: keyof typeof Ionicons.glyphMap;
  iconBg?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  rightControl: React.ReactNode;
  onPress?: () => void;
  isDark: boolean;
  isLast?: boolean;
  reserveBubbleSpace?: boolean;
}> = ({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  rightControl,
  onPress,
  isDark,
  isLast = false,
  reserveBubbleSpace = false,
}) => {
  const palette = getAccountPalette(isDark);
  const content = (
    <View
      style={[
        styles.settingsRow,
        reserveBubbleSpace && { paddingRight: SAFE_BUBBLE_RIGHT_PADDING },
        !isLast && { borderBottomColor: palette.divider, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}
    >
      {Boolean(icon) && (
        <View
          style={[
            styles.squircleIcon,
            {
              backgroundColor: iconBg || palette.primaryLight,
              borderWidth: 1,
              borderColor: palette.border,
            },
          ]}
        >
          <Ionicons name={icon!} size={17} color={iconColor || palette.textPrimary} />
        </View>
      )}
      <View style={styles.settingsRowTextCol}>
        <Text style={[styles.navRowTitle, { color: palette.textPrimary }]} numberOfLines={1}>
          {title}
        </Text>
        {Boolean(subtitle) && (
          <Text style={[styles.navRowSubtitle, { color: palette.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        )}
      </View>
      <View style={styles.settingsRowControl}>{rightControl}</View>
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      cssInterop={false}
      onPress={() => {
        safeHaptic.impact();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        pressed && { opacity: 0.78, transform: [{ scale: 0.985 }] },
      ]}
    >
      {content}
    </Pressable>
  );
};

// ─── Settings / Navigation Row ────────────────────────────────────────────────
export const SettingsNavRow: React.FC<{
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  isDark: boolean;
  isLast?: boolean;
}> = ({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  onPress,
  isDark,
  isLast = false,
}) => {
    const palette = getAccountPalette(isDark);
    return (
      <Pressable
        cssInterop={false}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={({ pressed }) => [
          styles.navRow,
          !isLast && { borderBottomColor: palette.divider, borderBottomWidth: StyleSheet.hairlineWidth },
          { opacity: pressed ? 0.75 : 1 },
        ]}
      >
        <View style={[styles.squircleIcon, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={18} color={iconColor} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={[styles.navRowTitle, { color: palette.textPrimary }]}>
            {title}
          </Text>
          {Boolean(subtitle) && (
            <Text style={[styles.navRowSubtitle, { color: palette.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>
        <Ionicons name="chevron-forward" size={17} color={palette.textSecondary} />
      </Pressable>
    );
  };

// ─── Form Input Field ─────────────────────────────────────────────────────────
export interface InputFieldProps extends TextInputProps {
  label: string;
  isDark: boolean;
  error?: string;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  isDark,
  error,
  style,
  onFocus,
  onBlur,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const palette = getAccountPalette(isDark);

  return (
    <View style={styles.inputWrapper}>
      <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>{label}</Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: isDark ? '#18181C' : '#FAFAFB',
            borderWidth: 1,
            borderColor: error
              ? palette.danger
              : isFocused
                ? (isDark ? 'rgba(255, 255, 255, 0.35)' : 'rgba(15, 23, 42, 0.35)')
                : palette.border,
            color: palette.textPrimary,
          },
          style,
        ]}
        placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
        onFocus={(e) => {
          setIsFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          onBlur?.(e);
        }}
        {...props}
      />
      {Boolean(error) && (
        <Text style={[styles.fieldError, { color: palette.danger }]}>{error}</Text>
      )}
    </View>
  );
};

// ─── Primary Button ───────────────────────────────────────────────────────────
export const PrimaryButton: React.FC<{
  label: string;
  onPress: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  isDark: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}> = ({ label, onPress, isLoading = false, disabled = false, isDark, icon, style }) => {
  const palette = getAccountPalette(isDark);
  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      disabled={disabled || isLoading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.primaryBtn,
        {
          backgroundColor: palette.primary,
          borderWidth: 0,
          opacity: disabled || isLoading ? 0.6 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} size="small" />
      ) : (
        <>
          {Boolean(icon) && (
            <Ionicons name={icon} size={16} color={isDark ? '#000000' : '#FFFFFF'} style={{ marginRight: 6 }} />
          )}
          <Text style={[styles.primaryBtnText, { color: isDark ? '#000000' : '#FFFFFF' }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
};

// ─── Secondary Button ─────────────────────────────────────────────────────────
export const SecondaryButton: React.FC<{
  label: string;
  onPress: () => void;
  isDark: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}> = ({ label, onPress, isDark, icon, style }) => {
  const palette = getAccountPalette(isDark);
  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.secondaryBtn,
        {
          backgroundColor: palette.primaryLight,
          borderWidth: 1,
          borderColor: palette.border,
          opacity: pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {Boolean(icon) && (
        <Ionicons
          name={icon}
          size={16}
          color={palette.textPrimary}
          style={{ marginRight: 6 }}
        />
      )}
      <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
        {label}
      </Text>
    </Pressable>
  );
};

// ─── Danger Button ────────────────────────────────────────────────────────────
export const DangerButton: React.FC<{
  label: string;
  onPress: () => void;
  isDark: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}> = ({ label, onPress, isDark, icon = 'log-out-outline', style }) => {
  const palette = getAccountPalette(isDark);
  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.dangerBtn,
        {
          backgroundColor: palette.primaryLight,
          borderWidth: 1,
          borderColor: palette.border,
          opacity: pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={16} color={palette.textPrimary} style={{ marginRight: 6 }} />
      <Text style={[styles.dangerBtnText, { color: palette.textPrimary }]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  cardOuter: {
    borderRadius: HOME_RADIUS.large,
    marginBottom: ACCOUNT_SPACING.s12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: ACCOUNT_SPACING.s8,
    marginBottom: ACCOUNT_SPACING.s8,
    marginTop: ACCOUNT_SPACING.s24,
    paddingHorizontal: ACCOUNT_SPACING.s4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ACCOUNT_SPACING.s16,
    paddingVertical: ACCOUNT_SPACING.s12,
    gap: ACCOUNT_SPACING.s12,
    minHeight: 56,
  },
  settingsRowTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
    justifyContent: 'center',
  },
  settingsRowControl: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginLeft: ACCOUNT_SPACING.s8,
    flexShrink: 0,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ACCOUNT_SPACING.s8,
    paddingVertical: 13,
  },
  infoLabel: {
    fontSize: 13.5,
    fontWeight: '400',
  },
  infoValue: {
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
    minHeight: 54,
  },
  squircleIcon: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRowTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  navRowSubtitle: {
    fontSize: 12,
    fontWeight: '400',
  },
  inputWrapper: {
    marginBottom: 12,
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  textInput: {
    height: 46,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  fieldError: {
    fontSize: 11.5,
    marginTop: 2,
  },
  primaryBtn: {
    height: 48,
    borderRadius: HOME_RADIUS.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  secondaryBtn: {
    height: 46,
    borderRadius: HOME_RADIUS.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  dangerBtn: {
    height: 48,
    borderRadius: HOME_RADIUS.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  dangerBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});

