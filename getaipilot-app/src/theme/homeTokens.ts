/**
 * GetAiPilot Home Screen Design Tokens
 * Strictly preserves the authentic glassmorphic, 3D aesthetic,
 * while standardizing spacing, radii, color gradients, and WCAG AA contrast.
 */

export const HOME_SPACING = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const HOME_RADIUS = {
  sm: 5,
  medium: 10, // small cards
  large: 15,  // large cards & hero
  pill: 20,
} as const;

export const HOME_CONTRAST_COLORS = {
  dark: {
    textPrimary: '#FFFFFF',
    textSecondary: '#C4BEDB', // High contrast WCAG AA (>5:1 on dark backgrounds)
    textMuted: '#9E97B5',
    cardBorder: 'rgba(255, 255, 255, 0.12)',
    glassSpecular: 'rgba(255, 255, 255, 0.14)',
  },
  light: {
    textPrimary: '#1A1726',
    textSecondary: '#4A4658', // High contrast WCAG AA (>5:1 on light backgrounds)
    textMuted: '#6B6678',
    cardBorder: '#000000',
    glassSpecular: 'rgba(255, 255, 255, 0.88)',
  },
} as const;

export const CATEGORY_GRADIENTS = {
  // AI Products (White in Light, Black in Dark)
  telegram: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#0284C7',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },
  whatsapp: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#10B981',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },
  social: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#EC4899',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },
  voice: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#8B5CF6',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },
  crm: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#F59E0B',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },

  // Stat Cards (Pages, Forms, Links)
  pages: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accentLight: '#7C3AED',
    accentDark: '#C084FC',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },
  forms: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accentLight: '#D97706',
    accentDark: '#FBBF24',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },
  links: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accentLight: '#0284C7',
    accentDark: '#38BDF8',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },

  // Free Tools
  quickForms: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#059669',
  },
  speechToText: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#7C3AED',
  },
  qrCode: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#7E22CE',
  },
  linkShortener: {
    light: ['#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C'] as const,
    accent: '#0284C7',
  },

  // Bottom Promos
  inviteFriends: {
    light: ['#FFFFFF', '#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C', '#0A0A0C'] as const,
    accent: '#A855F7',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },
  security: {
    light: ['#FFFFFF', '#FFFFFF', '#FFFFFF'] as const,
    dark: ['#000000', '#0A0A0C', '#0A0A0C'] as const,
    accent: '#10B981',
    borderLight: '#000000',
    borderDark: '#26262A',
    shadow: '#000000',
  },
} as const;

