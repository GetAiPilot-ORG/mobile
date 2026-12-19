export const typography = {
  fontFamily: {
    display: 'SF Pro Display, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    text: 'SF Pro Text, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
  },
  fontSize: {
    globalNav: 12,
    compactControl: 12,
    bodySmall: 14,
    body: 17,
    featureCopy: 17,
    productNavTitle: 19,
    productKicker: 21,
    featureHeading: 28,
    heroDisplay: 34,
    // Standard scale compatibility
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  lineHeight: {
    globalNav: 12,
    compactControl: 16,
    bodySmall: 18,
    body: 25,
    featureCopy: 21,
    productNavTitle: 23,
    productKicker: 21,
    featureHeading: 28,
    heroDisplay: 42,
    // Standard scale compatibility
    xs: 15,
    sm: 18,
    md: 21,
    lg: 24,
    xl: 28,
    '2xl': 32,
    '3xl': 38,
    '4xl': 44,
  },
  letterSpacing: {
    heroDisplay: -1.2,
    featureHeading: 0,
    productKicker: 0.231,
    productNavTitle: 0.228,
    body: -0.374,
    featureCopy: -0.374,
    bodySmall: -0.224,
    compactControl: -0.12,
    globalNav: -0.12,
  },
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

export type TypeVariant = 'title' | 'heading' | 'body' | 'label' | 'caption';

export const typeScale: Record<
  TypeVariant,
  { fontSize: number; lineHeight: number; fontWeight: '400' | '500' | '600' }
> = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
};

export function getTypeStyle(
  variant: TypeVariant,
  options?: { tabular?: boolean; color?: string }
) {
  const base = typeScale[variant];
  return {
    fontSize: base.fontSize,
    lineHeight: base.lineHeight,
    fontWeight: base.fontWeight,
    ...(options?.tabular ? { fontVariant: ['tabular-nums'] as ('tabular-nums')[] } : {}),
    ...(options?.color ? { color: options.color } : {}),
  };
}
