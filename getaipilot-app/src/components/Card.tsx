import React, { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewProps,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import {
  useTheme,
  getDesignTokens,
  getElevation,
  dsRadius,
  dsSpacing,
  getTypeStyle,
} from '@/theme';

export type CardVariant = 'default' | 'elevated' | 'outlined';

export interface CardProps extends ViewProps {
  children: ReactNode;
  variant?: CardVariant;
  padding?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  modeOverride?: 'dark' | 'light';
}

const PADDING_MAP = {
  none: 0,
  xs: dsSpacing.s4,
  sm: dsSpacing.s8,
  md: dsSpacing.s12,
  lg: dsSpacing.s16,
  xl: dsSpacing.s24,
} as const;

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  padding = 'lg',
  style,
  modeOverride,
  ...props
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : themeIsDark;
  const tokens = getDesignTokens(isDark);

  return (
    <View
      style={[
        {
          backgroundColor:
            variant === 'outlined' ? 'transparent' : tokens.surface,
          borderRadius: dsRadius.card,
          borderWidth: 1,
          borderColor: tokens.border,
          padding: PADDING_MAP[padding],
        },
        variant !== 'outlined' ? getElevation(isDark) : undefined,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
};

export interface SectionHeaderProps {
  title: string;
  trailing?: ReactNode;
  modeOverride?: 'dark' | 'light';
}

/**
 * Section header: Caption (12/16), sentence case, textSecondary, 24px above, 8px below.
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  trailing,
  modeOverride,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : themeIsDark;
  const tokens = getDesignTokens(isDark);

  return (
    <View style={styles.sectionHeader}>
      <Text
        style={[
          getTypeStyle('caption', { color: tokens.textSecondary }),
          styles.sectionTitle,
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {title}
      </Text>
      {trailing}
    </View>
  );
};

export interface ListRowProps {
  label: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  trailingValue?: string;
  showChevron?: boolean;
  showDivider?: boolean;
  onPress?: () => void;
  modeOverride?: 'dark' | 'light';
}

/**
 * ListRow: 56px min height, 16px padding, label + optional subtitle + trailing value/chevron,
 * 1px inset divider, no card per row.
 */
export const ListRow: React.FC<ListRowProps> = ({
  label,
  subtitle,
  leading,
  trailing,
  trailingValue,
  showChevron = false,
  showDivider = true,
  onPress,
  modeOverride,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : themeIsDark;
  const tokens = getDesignTokens(isDark);

  const inner = (
    <View style={styles.rowContainer}>
      <View style={styles.rowContent}>
        {leading ? <View style={styles.leadingWrap}>{leading}</View> : null}

        <View style={styles.textCol}>
          <Text
            style={getTypeStyle('body', { color: tokens.textPrimary })}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {label}
          </Text>
          {subtitle ? (
            <Text
              style={getTypeStyle('caption', { color: tokens.textSecondary })}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.trailingWrap}>
          {trailingValue ? (
            <Text
              style={getTypeStyle('label', {
                tabular: true,
                color: tokens.textSecondary,
              })}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {trailingValue}
            </Text>
          ) : null}
          {trailing}
          {showChevron ? (
            <ChevronRight
              size={20}
              strokeWidth={1.5}
              color={tokens.textTertiary}
            />
          ) : null}
        </View>
      </View>

      {showDivider ? (
        <View
          style={[
            styles.insetDivider,
            { backgroundColor: tokens.border },
          ]}
        />
      ) : null}
    </View>
  );

  if (!onPress) return inner;

  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${label}, ${subtitle}` : label}
      style={({ pressed }) => ({
        backgroundColor: pressed ? tokens.surfaceRaised : 'transparent',
      })}
    >
      {inner}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: dsSpacing.s24,
    marginBottom: dsSpacing.s8,
  },
  sectionTitle: {
    fontWeight: '500',
  },
  rowContainer: {
    minHeight: 56,
    justifyContent: 'center',
  },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: dsSpacing.s16,
    paddingVertical: dsSpacing.s12,
    gap: dsSpacing.s12,
    minHeight: 56,
  },
  leadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  trailingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing.s8,
    flexShrink: 0,
  },
  insetDivider: {
    height: 1,
    marginLeft: dsSpacing.s16,
  },
});
