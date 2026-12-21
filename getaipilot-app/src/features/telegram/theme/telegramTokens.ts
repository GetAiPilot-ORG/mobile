import { ViewStyle } from 'react-native';
import { useTheme } from '@/theme';
import { TelegramCategory } from '../config/telegramFeatures';

export interface TelegramColorPalette {
  background: string;
  surface: string;
  surfaceRaised: string;
  track: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  success: string;
  danger: string;
  categoryTint: Record<TelegramCategory, { bg: string; icon: string }>;
}

const LIGHT_COLORS: TelegramColorPalette = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  track: '#ECEEF3',
  border: '#E6E8EE',
  textPrimary: '#12141A',
  textSecondary: '#535866',
  textMuted: '#6E7381',
  accent: '#6A45F5',
  onAccent: '#FFFFFF',
  success: '#0F7A52',
  danger: '#C93434',
  categoryTint: {
    automation: {
      bg: 'rgba(106,69,245,0.10)',
      icon: '#5B35E5',
    },
    monetization: {
      bg: 'rgba(217,119,6,0.10)',
      icon: '#B45309',
    },
    growth: {
      bg: 'rgba(13,148,136,0.10)',
      icon: '#0F766E',
    },
  },
};

const DARK_COLORS: TelegramColorPalette = {
  background: '#0A0B0F',
  surface: '#13151C',
  surfaceRaised: '#1B1E27',
  track: '#13151C',
  border: 'rgba(255,255,255,0.06)',
  textPrimary: '#F4F5F7',
  textSecondary: '#9CA1AE',
  textMuted: '#858B9A',
  accent: '#7C5CFF',
  onAccent: '#FFFFFF',
  success: '#2FCB8A',
  danger: '#F26363',
  categoryTint: {
    automation: {
      bg: 'rgba(124,92,255,0.14)',
      icon: '#A78BFA',
    },
    monetization: {
      bg: 'rgba(245,165,36,0.14)',
      icon: '#FBBF24',
    },
    growth: {
      bg: 'rgba(45,212,191,0.14)',
      icon: '#2DD4BF',
    },
  },
};

export function getTelegramColors(isDark: boolean): TelegramColorPalette {
  return isDark ? DARK_COLORS : LIGHT_COLORS;
}

export function getTelegramCardShadow(isDark: boolean): ViewStyle {
  if (isDark) return {};
  return {
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  };
}

export function useTelegramTheme() {
  const { isDark } = useTheme();
  return {
    isDark,
    colors: getTelegramColors(isDark),
    cardShadow: getTelegramCardShadow(isDark),
  };
}

export const TG_TOKENS = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    screenPadding: 20,
    xl: 24,
    xxl: 32,
  },
  radius: {
    control: 12,
    card: 20,
    pill: 999,
  },
  type: {
    hero: {
      fontSize: 40,
      lineHeight: 46,
      fontWeight: '600' as const,
      letterSpacing: -1.0,
      fontVariant: ['tabular-nums'] as ('tabular-nums')[],
    },
    screenTitle: {
      fontSize: 26,
      lineHeight: 32,
      fontWeight: '600' as const,
      letterSpacing: -0.5,
    },
    section: {
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '600' as const,
      letterSpacing: -0.2,
    },
    body: {
      fontSize: 15,
      lineHeight: 21,
      fontWeight: '500' as const,
    },
    caption: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '400' as const,
    },
  },
} as const;
