import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { HOME_SPACING, HOME_RADIUS, HOME_CONTRAST_COLORS } from '@/theme/homeTokens';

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

// ─── Theme Colors ─────────────────────────────────────────────────────────────
export interface AccountPalette {
  background: string;
  card: string;
  primary: string;
  primaryLight: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  success: string;
  danger: string;
  divider: string;
}

export function getAccountPalette(isDark: boolean): AccountPalette {
  const contrast = HOME_CONTRAST_COLORS[isDark ? 'dark' : 'light'];
  return {
    background: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#000000' : '#FFFFFF',
    primary: isDark ? '#FFFFFF' : '#111111',
    primaryLight: isDark ? '#121215' : '#F6F7F9',
    textPrimary: contrast.textPrimary,
    textSecondary: contrast.textSecondary,
    border: isDark ? '#26262A' : '#000000',
    success: '#10B981',
    danger: '#EF4444',
    divider: isDark ? '#1F1F24' : '#E5E7EB',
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
  return (
    <View
      style={[
        styles.cardOuter,
        {
          backgroundColor: palette.card,
          borderWidth: 0.1,
          borderColor: palette.border,
          padding: noPadding ? 0 : HOME_SPACING.md,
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
            backgroundColor: isDark ? '#121215' : '#FAFAFB',
            borderWidth: 0.1,
            borderColor: error
              ? palette.danger
              : isFocused
                ? (isDark ? '#FFFFFF' : '#000000')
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
          borderWidth: 0.1,
          borderColor: palette.border,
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
          backgroundColor: isDark ? '#121215' : '#F6F7F9',
          borderWidth: 0.1,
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
          backgroundColor: isDark ? '#121215' : '#F6F7F9',
          borderWidth: 0.1,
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
    borderRadius: 5,
    marginBottom: 14,

  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    borderRadius: 5,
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
    borderRadius: 5,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  fieldError: {
    fontSize: 11.5,
    marginTop: 2,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 5,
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
    borderRadius: 5,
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
    borderRadius: 5,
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

