import { Platform, ViewStyle } from 'react-native';
import { getColors } from '../features/theme/constants/colors';

/**
 * GetAiPilot Home Screen Design Tokens
 * Strictly preserves the authentic glassmorphic, 3D aesthetic,
 * while sourcing color tokens from the global theme palette.
 */

const lightTheme = getColors(false);
const darkTheme = getColors(true);

export const HOME_SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** Change this single base value (in px) to dynamically scale all HOME_RADIUS tokens. */
export const BASE_RADIUS = 12;

export interface HomeRadius {
  sm: number;
  button: number;
  card: number;
  medium: number;
  large: number;
  pill: number;
}

export function getHomeRadius(base: number = BASE_RADIUS): HomeRadius {
  const safeBase = Math.max(0, base);
  const compact = Math.round(safeBase * (5 / 6));
  return {
    sm: compact,
    button: compact,
    card: safeBase,
    medium: safeBase, // cards
    large: safeBase,  // hero & container cards
    pill: 999,
  };
}

export const HOME_RADIUS: HomeRadius = getHomeRadius(BASE_RADIUS);

export function getPlatformCardShadow(
  isDark: boolean,
  level: 'sm' | 'md' = 'sm'
): ViewStyle {
  const isMd = level === 'md';
  return (
    Platform.select<ViewStyle>({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: isMd ? 6 : 4 },
        shadowOpacity: isDark ? (isMd ? 0.42 : 0.34) : isMd ? 0.10 : 0.07,
        shadowRadius: isMd ? 14 : 10,
      },
      android: {
        elevation: isDark ? (isMd ? 8 : 5) : isMd ? 5 : 3,
        shadowColor: '#000000',
      },
      web: {
        boxShadow: isDark
          ? isMd
            ? '0 6px 22px rgba(0, 0, 0, 0.48)'
            : '0 4px 14px rgba(0, 0, 0, 0.36)'
          : isMd
            ? '0 6px 18px rgba(15, 23, 42, 0.09)'
            : '0 3px 12px rgba(15, 23, 42, 0.06)',
      } as ViewStyle,
      default: {},
    }) || {}
  );
}

export const HOME_SHADOWS = {
  sm: getPlatformCardShadow(false, 'sm'),
  md: getPlatformCardShadow(false, 'md'),
} as const;

export function getHomeCardStyle(isDark: boolean, level: 'sm' | 'md' = 'sm'): ViewStyle {
  return {
    borderWidth: 0,
    borderRadius: HOME_RADIUS.card,
    ...getPlatformCardShadow(isDark, level),
  };
}

export const HOME_CONTRAST_COLORS = {
  dark: {
    textPrimary: darkTheme.textPrimary,
    textSecondary: darkTheme.textSecondary,
    textMuted: darkTheme.textTertiary,
    cardBorder: darkTheme.cardBorder,
    glassSpecular: 'rgba(255, 255, 255, 0.10)',
  },
  light: {
    textPrimary: lightTheme.textPrimary,
    textSecondary: lightTheme.textSecondary,
    textMuted: lightTheme.textMuted,
    cardBorder: lightTheme.cardBorder,
    glassSpecular: 'rgba(255, 255, 255, 0.88)',
  },
} as const;

const cardLightSurface = [lightTheme.card, lightTheme.card] as const;
const cardDarkSurface = [darkTheme.surfaceSecondary, darkTheme.surfaceHover] as const;

export const CATEGORY_GRADIENTS = {
  // AI Products (sourced from global theme)
  telegram: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.products.telegram,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },
  whatsapp: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.products.whatsapp,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },
  social: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.products.social,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },
  voice: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.products.voice,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },
  crm: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.products.crm,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },

  // Stat Cards (Pages, Forms, Links)
  pages: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accentLight: lightTheme.accent,
    accentDark: darkTheme.accent,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },
  forms: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accentLight: lightTheme.warning,
    accentDark: darkTheme.warning,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },
  links: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accentLight: lightTheme.products.telegram,
    accentDark: darkTheme.products.telegram,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },

  // Free Tools
  quickForms: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.success,
  },
  speechToText: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.accent,
  },
  qrCode: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.accent,
  },
  linkShortener: {
    light: cardLightSurface,
    dark: cardDarkSurface,
    accent: lightTheme.products.telegram,
  },

  // Bottom Promos
  inviteFriends: {
    light: [lightTheme.card, lightTheme.card, lightTheme.card] as const,
    dark: [darkTheme.surfaceSecondary, darkTheme.surfaceHover, darkTheme.surfaceHover] as const,
    accent: lightTheme.products.voice,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },
  security: {
    light: [lightTheme.card, lightTheme.card, lightTheme.card] as const,
    dark: [darkTheme.surfaceSecondary, darkTheme.surfaceHover, darkTheme.surfaceHover] as const,
    accent: lightTheme.success,
    borderLight: lightTheme.cardBorder,
    borderDark: darkTheme.cardBorder,
    shadow: '#000000',
  },
} as const;

