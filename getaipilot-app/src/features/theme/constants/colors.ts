
export const getColors = (isDark: boolean = false) => ({
  // NEUTRAL BASE
  galleryWhite: "#FFFFFF",
  studioMist: "#F3F4F6",
  paperFrost: "#F9FAFB",
  hairlineSilver: "#D1D5DB",
  controlGray: "#E5E7EB",
  ink: "#18181B",
  slate: "#52525B",
  steel: "#71717A",
  appleBlue: "#2563EB",
  pricingBlue: "#2563EB",
  launchOrange: "#C2410C",

  // BRAND & ACCENT
  primary: isDark ? "#F4F4F5" : "#27272A",
  primaryHover: isDark ? "#E4E4E7" : "#3F3F46",
  primaryPressed: isDark ? "#D4D4D8" : "#18181B",
  primaryForeground: isDark ? "#18181B" : "#FFFFFF",
  primaryMuted: isDark ? "#27272A" : "#F3F4F6",

  accent: isDark ? "#D4D4D8" : "#52525B",
  accentHover: isDark ? "#E4E4E7" : "#3F3F46",
  accentForeground: isDark ? "#18181B" : "#FFFFFF",
  accentSoft: isDark ? "#27272A" : "#F3F4F6",

  // BACKGROUNDS
  background: isDark ? "#09090B" : "#F3F4F6",
  canvas: isDark ? "#09090B" : "#F9FAFB",
  backgroundSecondary: isDark ? "#111113" : "#EDEEF0",
  backgroundTertiary: isDark ? "#18181B" : "#FFFFFF",

  backgroundDark: "#09090B",
  backgroundLight: "#F9FAFB",
  canvasDark: "#09090B",
  canvasLight: "#F9FAFB",

  // SURFACES
  surface: isDark ? "#111113" : "#FFFFFF",
  surfaceSecondary: isDark ? "#18181B" : "#F3F4F6",
  surfaceTertiary: isDark ? "#202024" : "#E5E7EB",
  surfaceGrouped: isDark ? "#111113" : "#F3F4F6",
  surfaceElevated: isDark ? "#202024" : "#FFFFFF",
  surfaceHover: isDark ? "#27272A" : "#E5E7EB",
  surfacePressed: isDark ? "#3F3F46" : "#D1D5DB",
  surfaceDark: "#111113",
  surfaceLight: "#FFFFFF",

  // TYPOGRAPHY
  text: isDark ? "#F4F4F5" : "#18181B",
  mutedText: isDark ? "#A1A1AA" : "#71717A",
  foreground: isDark ? "#F4F4F5" : "#18181B",
  foregroundDark: "#F4F4F5",
  foregroundLight: "#18181B",
  textPrimary: isDark ? "#F4F4F5" : "#18181B",
  textSecondary: isDark ? "#A1A1AA" : "#52525B",
  textTertiary: isDark ? "#71717A" : "#71717A",
  textMuted: isDark ? "#A1A1AA" : "#71717A",
  textDisabled: isDark ? "#52525B" : "#9CA3AF",
  textInverse: isDark ? "#18181B" : "#FFFFFF",

  // CARDS
  card: isDark ? "#111113" : "#FFFFFF",
  cardBackground: isDark ? "#111113" : "#FFFFFF",
  cardDark: "#111113",
  cardLight: "#FFFFFF",
  cardForeground: isDark ? "#F4F4F5" : "#18181B",
  cardBorder: isDark ? "#303036" : "#E5E7EB",
  cardBorderDark: "#303036",
  cardBorderLight: "#E5E7EB",
  cardHover: isDark ? "#18181B" : "#F9FAFB",
  cardShell: isDark ? "#18181B" : "#F3F4F6",
  cardShellBorder: isDark ? "#303036" : "#E5E7EB",

  // BORDERS
  border: isDark ? "#303036" : "#E5E7EB",
  borderDark: "#303036",
  borderLight: isDark ? "#27272A" : "#F3F4F6",
  borderStrong: isDark ? "#52525B" : "#9CA3AF",
  divider: isDark ? "#27272A" : "#E5E7EB",
  focusBorder: isDark ? "#A1A1AA" : "#52525B",

  // INPUTS
  input: isDark ? "#18181B" : "#FFFFFF",
  inputBackground: isDark ? "#18181B" : "#FFFFFF",
  inputForeground: isDark ? "#F4F4F5" : "#18181B",
  inputPlaceholder: isDark ? "#71717A" : "#9CA3AF",
  inputBorder: isDark ? "#303036" : "#D1D5DB",
  inputBorderFocus: isDark ? "#A1A1AA" : "#52525B",
  inputDisabled: isDark ? "#202024" : "#F3F4F6",
  inputDisabledText: isDark ? "#71717A" : "#9CA3AF",

  // BUTTONS
  buttonPrimary: isDark ? "#F4F4F5" : "#27272A",
  buttonPrimaryHover: isDark ? "#E4E4E7" : "#3F3F46",
  buttonPrimaryPressed: isDark ? "#D4D4D8" : "#18181B",
  buttonPrimaryForeground: isDark ? "#18181B" : "#FFFFFF",

  buttonSecondary: isDark ? "#27272A" : "#E5E7EB",
  buttonSecondaryHover: isDark ? "#3F3F46" : "#D1D5DB",
  buttonSecondaryPressed: isDark ? "#52525B" : "#CBD5E1",
  buttonSecondaryForeground: isDark ? "#F4F4F5" : "#27272A",

  buttonGhost: "transparent",
  buttonGhostHover: isDark
    ? "rgba(255,255,255,0.08)"
    : "rgba(0,0,0,0.04)",
  buttonGhostPressed: isDark
    ? "rgba(255,255,255,0.12)"
    : "rgba(0,0,0,0.08)",
  buttonGhostForeground: isDark ? "#F4F4F5" : "#27272A",

  buttonDisabled: isDark ? "#27272A" : "#E5E7EB",
  buttonDisabledForeground: isDark ? "#71717A" : "#9CA3AF",

  // STATUS
  launch: "#C2410C",
  launchForeground: "#FFFFFF",
  launchSoft: "rgba(194,65,12,0.10)",

  success: isDark ? "#4ADE80" : "#16A34A",
  successHover: isDark ? "#86EFAC" : "#15803D",
  successForeground: "#FFFFFF",
  successSoft: isDark ? "rgba(74,222,128,0.14)" : "#DCFCE7",

  warning: isDark ? "#FBBF24" : "#D97706",
  warningHover: isDark ? "#FCD34D" : "#B45309",
  warningForeground: isDark ? "#18181B" : "#FFFFFF",
  warningSoft: isDark ? "rgba(251,191,36,0.14)" : "#FEF3C7",

  destructive: isDark ? "#F87171" : "#DC2626",
  destructiveHover: isDark ? "#FCA5A5" : "#B91C1C",
  destructivePressed: isDark ? "#EF4444" : "#991B1B",
  destructiveForeground: "#FFFFFF",
  destructiveSoft: isDark ? "rgba(248,113,113,0.14)" : "#FEE2E2",

  info: isDark ? "#93C5FD" : "#2563EB",
  infoHover: isDark ? "#BFDBFE" : "#1D4ED8",
  infoForeground: "#FFFFFF",
  infoSoft: isDark ? "rgba(147,197,253,0.14)" : "#DBEAFE",

  muted: isDark ? "#18181B" : "#F3F4F6",
  mutedHover: isDark ? "#27272A" : "#E5E7EB",
  mutedForeground: isDark ? "#A1A1AA" : "#71717A",

  secondary: isDark ? "#18181B" : "#F3F4F6",
  secondaryHover: isDark ? "#27272A" : "#E5E7EB",
  secondaryForeground: isDark ? "#F4F4F5" : "#27272A",

  // LINKS & TABS
  link: isDark ? "#D4D4D8" : "#3F3F46",
  linkHover: isDark ? "#FFFFFF" : "#18181B",
  linkVisited: isDark ? "#A1A1AA" : "#52525B",

  tabBackground: isDark ? "#111113" : "#FFFFFF",
  tabActive: isDark ? "#F4F4F5" : "#18181B",
  tabActiveBackground: isDark ? "#27272A" : "#E5E7EB",
  tabInactive: isDark ? "#A1A1AA" : "#71717A",
  tabBorder: isDark ? "#303036" : "#E5E7EB",

  // NAVIGATION
  navigationBackground: isDark ? "#111113" : "#FFFFFF",
  navigationBorder: isDark ? "#303036" : "#E5E7EB",
  navigationActive: isDark ? "#F4F4F5" : "#18181B",
  navigationInactive: isDark ? "#A1A1AA" : "#71717A",

  badgePrimary: isDark ? "#27272A" : "#E5E7EB",
  badgePrimaryText: isDark ? "#F4F4F5" : "#3F3F46",

  badgeSuccess: isDark ? "rgba(74,222,128,0.14)" : "#DCFCE7",
  badgeSuccessText: isDark ? "#86EFAC" : "#15803D",

  badgeWarning: isDark ? "rgba(251,191,36,0.14)" : "#FEF3C7",
  badgeWarningText: isDark ? "#FCD34D" : "#B45309",

  badgeDanger: isDark ? "rgba(248,113,113,0.14)" : "#FEE2E2",
  badgeDangerText: isDark ? "#FCA5A5" : "#B91C1C",

  badgeNeutral: isDark ? "#27272A" : "#F3F4F6",
  badgeNeutralText: isDark ? "#A1A1AA" : "#52525B",

  // MODALS & OVERLAYS
  overlay: isDark
    ? "rgba(0,0,0,0.72)"
    : "rgba(24,24,27,0.35)",
  modalBackground: isDark ? "#18181B" : "#FFFFFF",
  modalBorder: isDark ? "#303036" : "#E5E7EB",
  modalTitle: isDark ? "#F4F4F5" : "#18181B",
  modalDescription: isDark ? "#A1A1AA" : "#71717A",

  skeleton: isDark ? "#27272A" : "#E5E7EB",
  skeletonHighlight: isDark
    ? "rgba(255,255,255,0.08)"
    : "rgba(255,255,255,0.75)",

  // ICONS
  iconPrimary: isDark ? "#F4F4F5" : "#27272A",
  iconSecondary: isDark ? "#A1A1AA" : "#52525B",
  iconMuted: isDark ? "#71717A" : "#71717A",
  iconActive: isDark ? "#E4E4E7" : "#3F3F46",
  iconSuccess: isDark ? "#4ADE80" : "#16A34A",
  iconWarning: isDark ? "#FBBF24" : "#D97706",
  iconDanger: isDark ? "#F87171" : "#DC2626",
  iconInfo: isDark ? "#93C5FD" : "#2563EB",

  online: isDark ? "#4ADE80" : "#16A34A",
  offline: isDark ? "#71717A" : "#9CA3AF",
  busy: isDark ? "#FBBF24" : "#D97706",
  error: isDark ? "#F87171" : "#DC2626",

  selection: isDark ? "#3F3F46" : "#E4E4E7",
  ripple: isDark
    ? "rgba(255,255,255,0.08)"
    : "rgba(24,24,27,0.05)",
  shadow: "transparent",
  transparent: "transparent",

  // PRODUCT ACCENTS
  products: {
    whatsapp: "#25D366",
    whatsappDark: "#075E54",
    whatsappSoft: isDark
      ? "rgba(37,211,102,0.14)"
      : "rgba(37,211,102,0.07)",

    telegram: "#229ED9",
    telegramDark: "#0088CC",
    telegramSoft: isDark
      ? "rgba(34,158,217,0.14)"
      : "rgba(34,158,217,0.07)",

    voice: "#A855F7",
    voiceDark: "#7E22CE",
    voiceHeader: isDark ? "#241C3A" : "#6D28D9",
    voiceBanner: isDark ? "#1E1730" : "#3B0764",
    voiceCard: isDark ? "#23232D" : "#FFFFFF",
    voiceSoft: isDark
      ? "rgba(168,85,247,0.14)"
      : "rgba(168,85,247,0.07)",
    voiceMuted: isDark ? "#302848" : "#F8F6FF",
    voiceAccent: "#9333EA",
    voiceBorder: isDark
      ? "rgba(168,85,247,0.22)"
      : "rgba(168,85,247,0.10)",

    social: "#E1306C",
    socialDark: "#C13584",
    socialSoft: isDark
      ? "rgba(225,48,108,0.14)"
      : "rgba(225,48,108,0.07)",

    crm: "#F59E0B",
    crmDark: "#B45309",
    crmSoft: isDark
      ? "rgba(245,158,11,0.14)"
      : "rgba(245,158,11,0.07)",
  },
});

export type AppColors = ReturnType<typeof getColors>;
export type ThemeColors = AppColors;
export const colors = getColors(false);
