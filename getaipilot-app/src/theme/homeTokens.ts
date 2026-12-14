/**
 * GetAiPilot Home Screen Design Tokens
 * Strictly preserves the authentic glassmorphic, 3D aesthetic,
 * while standardizing spacing, radii, color gradients, and WCAG AA contrast.
 */

export const HOME_SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const HOME_RADIUS = {
  sm: 8,
  button: 10,
  card: 12,
  medium: 12, // cards
  large: 12,  // hero & container cards
  pill: 999,
} as const;

export const HOME_SHADOWS = {
  sm: {
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.045,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  md: {
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.06,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
} as const;

export function getHomeCardStyle(isDark: boolean, level: 'sm' | 'md' = 'sm') {
  return {
    borderWidth: isDark ? 1 : 0,
    borderColor: HOME_CONTRAST_COLORS[isDark ? 'dark' : 'light'].cardBorder,
    borderRadius: HOME_RADIUS.card,
    ...(isDark ? {} : HOME_SHADOWS[level]),
  } as const;
}

export const HOME_CONTRAST_COLORS = {
  dark: {
    textPrimary: '#FFFFFF',
    textSecondary: '#C4BEDB', // High contrast WCAG AA (>5:1 on dark backgrounds)
    textMuted: '#B4AEC9',
    cardBorder: 'rgba(255, 255, 255, 0.10)',
    glassSpecular: 'rgba(255, 255, 255, 0.14)',
  },
  light: {
    textPrimary: '#1A1726',
    textSecondary: '#4A4658', // High contrast WCAG AA (>5:1 on light backgrounds)
    textMuted: '#5B5668',
    cardBorder: 'rgba(15, 23, 42, 0.03)',
    glassSpecular: 'rgba(255, 255, 255, 0.88)',
  },
} as const;

export const CATEGORY_GRADIENTS = {
  // AI Products (White in Light, Black in Dark)
  telegram: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#0284C7',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },
  whatsapp: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#10B981',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },
  social: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#EC4899',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },
  voice: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#8B5CF6',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },
  crm: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#F59E0B',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },

  // Stat Cards (Pages, Forms, Links)
  pages: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accentLight: '#7C3AED',
    accentDark: '#C084FC',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },
  forms: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accentLight: '#D97706',
    accentDark: '#FBBF24',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },
  links: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accentLight: '#0284C7',
    accentDark: '#38BDF8',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },

  // Free Tools
  quickForms: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#059669',
  },
  speechToText: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#7C3AED',
  },
  qrCode: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#7E22CE',
  },
  linkShortener: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A'] as const,
    accent: '#0284C7',
  },

  // Bottom Promos
  inviteFriends: {
    light: ['#FFFFFF', '#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A', '#16161A'] as const,
    accent: '#A855F7',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },
  security: {
    light: ['#FFFFFF', '#FFFFFF', '#FFFFFF'] as const,
    dark: ['#121215', '#16161A', '#16161A'] as const,
    accent: '#10B981',
    borderLight: 'rgba(15, 23, 42, 0.08)',
    borderDark: 'rgba(255, 255, 255, 0.10)',
    shadow: '#000000',
  },
} as const;

