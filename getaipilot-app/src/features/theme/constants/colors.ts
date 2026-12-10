export const getColors = (isDark: boolean = false) => ({
  // Soft pastel mobile palette
  galleryWhite: "#ffffff",
  studioMist: "#f5f5f7",
  paperFrost: "#fafafc",
  hairlineSilver: "#d6d6d6",
  controlGray: "#e6e6e8",
  ink: "#1d1d1f",
  slate: "#696575",
  steel: "#86868b",
  appleBlue: "#0066cc",
  pricingBlue: "#0071e3",
  launchOrange: "#b64400",

  // BRAND & ACCENT
  primary: isDark ? "#FFFFFF" : "#111111",
  primaryHover: isDark ? "#D8CEFF" : "#6C55C5",
  primaryPressed: isDark ? "#A996F5" : "#55419F",
  primaryForeground: isDark ? "#000000" : "#FFFFFF",
  primaryMuted: isDark ? "rgba(255, 255, 255, 0.10)" : "#F4F4F5",

  accent: isDark ? "#C4B5FD" : "#6C55C5",
  accentHover: isDark ? "#D8CEFF" : "#55419F",
  accentForeground: isDark ? "#000000" : "#FFFFFF",
  accentSoft: isDark
    ? "rgba(196, 181, 253, 0.14)"
    : "#F4F4F8",

  // BACKGROUNDS & CANVAS (Pure White in Light, Pure Black in Dark)
  background: isDark ? "#000000" : "#FFFFFF",
  canvas: isDark ? "#000000" : "#FFFFFF",
  backgroundSecondary: isDark ? "#121215" : "#F6F7F9",
  backgroundTertiary: isDark ? "#18181C" : "#FAFAFB",

  backgroundDark: "#000000",
  backgroundLight: "#FFFFFF",
  canvasDark: "#000000",
  canvasLight: "#FFFFFF",

  // SURFACES (White in Light, Black in Dark)
  surface: isDark ? "#000000" : "#FFFFFF",
  surfaceSecondary: isDark ? "#121215" : "#F6F7F9",
  surfaceTertiary: isDark ? "#1A1A1E" : "#FAFAFB",
  surfaceGrouped: isDark ? "#121215" : "#F6F7F9",
  surfaceElevated: isDark ? "#121215" : "#FFFFFF",
  surfaceHover: isDark ? "#18181C" : "#F4F4F5",
  surfacePressed: isDark ? "#222228" : "#E5E7EB",
  surfaceDark: "#000000",
  surfaceLight: "#FFFFFF",

  // TYPOGRAPHY (White on Black, Black on White)
  text: isDark ? "#FFFFFF" : "#111111",
  mutedText: isDark ? "#A1A1AA" : "#6B7280",
  foreground: isDark ? "#FFFFFF" : "#111111",
  foregroundDark: "#FFFFFF",
  foregroundLight: "#111111",
  textPrimary: isDark ? "#FFFFFF" : "#111111",
  textSecondary: isDark ? "#A1A1AA" : "#6B7280",
  textTertiary: isDark ? "#8E8E93" : "#71717A",
  textMuted: isDark ? "#A1A1AA" : "#6B7280",
  textDisabled: isDark ? "#52525B" : "#9CA3AF",
  textInverse: isDark ? "#000000" : "#FFFFFF",

  // CARDS (White in Light, Black in Dark)
  card: isDark ? "#000000" : "#FFFFFF",
  cardBackground: isDark ? "#000000" : "#FFFFFF",
  cardDark: "#000000",
  cardLight: "#FFFFFF",
  cardForeground: isDark ? "#FFFFFF" : "#111111",
  cardBorder: isDark ? "#26262A" : "#000000",
  cardBorderDark: "#26262A",
  cardBorderLight: "#000000",
  cardHover: isDark ? "#121215" : "#FAFAFB",
  cardShell: isDark ? "#121215" : "#F6F7F9",
  cardShellBorder: isDark ? "#26262A" : "#000000",

  // BORDERS & HAIRLINES
  border: isDark ? "#26262A" : "#000000",
  borderDark: "#26262A",
  borderLight: isDark ? "#1F1F24" : "#000000",
  borderStrong: isDark ? "#3F3F46" : "#000000",
  divider: isDark ? "#1F1F24" : "#E5E7EB",
  focusBorder: isDark ? "#C4B5FD" : "#6C55C5",

  // INPUTS
  input: isDark ? "#121215" : "#FAFAFB",
  inputBackground: isDark ? "#121215" : "#FAFAFB",
  inputForeground: isDark ? "#FFFFFF" : "#111111",
  inputPlaceholder: isDark ? "#A1A1AA" : "#71717A",
  inputBorder: isDark ? "#27272A" : "#000000",
  inputBorderFocus: isDark ? "#C4B5FD" : "#6C55C5",
  inputDisabled: isDark ? "#121215" : "#F6F7F9",
  inputDisabledText: isDark ? "#52525B" : "#71717A",

  // BUTTONS
  buttonPrimary: isDark ? "#FFFFFF" : "#111111",
  buttonPrimaryHover: isDark ? "#E4E4E7" : "#27272A",
  buttonPrimaryPressed: isDark ? "#D4D4D8" : "#3F3F46",
  buttonPrimaryForeground: isDark ? "#000000" : "#FFFFFF",

  buttonSecondary: isDark ? "#141417" : "#F6F7F9",
  buttonSecondaryHover: isDark ? "#222226" : "#E5E7EB",
  buttonSecondaryPressed: isDark ? "#27272A" : "#E5E7EB",
  buttonSecondaryForeground: isDark ? "#FFFFFF" : "#111111",

  buttonGhost: "transparent",
  buttonGhostHover: isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(0, 0, 0, 0.04)",
  buttonGhostPressed: isDark
    ? "rgba(255, 255, 255, 0.12)"
    : "rgba(0, 0, 0, 0.08)",
  buttonGhostForeground: isDark ? "#FFFFFF" : "#111111",

  buttonDisabled: isDark ? "#18181C" : "#E5E7EB",
  buttonDisabledForeground: isDark ? "#52525B" : "#71717A",

  // STATUS & LAUNCH TOKENS
  launch: "#B64400",
  launchForeground: "#FFFFFF",
  launchSoft: "rgba(182, 68, 0, 0.10)",

  success: isDark ? "#30D158" : "#16A34A",
  successHover: isDark ? "#5AE37C" : "#15803D",
  successForeground: "#FFFFFF",
  successSoft: isDark
    ? "rgba(48, 209, 88, 0.16)"
    : "rgba(22, 163, 74, 0.10)",

  warning: isDark ? "#FF9F0A" : "#B64400",
  warningHover: isDark ? "#FFB340" : "#943700",
  warningForeground: isDark ? "#202027" : "#FFFFFF",
  warningSoft: isDark
    ? "rgba(255, 159, 10, 0.16)"
    : "rgba(182, 68, 0, 0.10)",

  destructive: isDark ? "#FF453A" : "#D70015",
  destructiveHover: isDark ? "#FF6961" : "#B50012",
  destructivePressed: isDark ? "#D32F2F" : "#8E000F",
  destructiveForeground: "#FFFFFF",
  destructiveSoft: isDark
    ? "rgba(255, 69, 58, 0.16)"
    : "rgba(215, 0, 21, 0.10)",

  info: isDark ? "#B9A8FF" : "#6C55C5",
  infoHover: isDark ? "#CBBEFF" : "#55419F",
  infoForeground: isDark ? "#202027" : "#FFFFFF",
  infoSoft: isDark
    ? "rgba(185, 168, 255, 0.16)"
    : "rgba(0, 102, 204, 0.10)",

  muted: isDark ? "#121215" : "#F6F7F9",
  mutedHover: isDark ? "#1A1A1E" : "#E5E7EB",
  mutedForeground: isDark ? "#A1A1AA" : "#6B7280",

  secondary: isDark ? "#121215" : "#F6F7F9",
  secondaryHover: isDark ? "#1A1A1E" : "#E5E7EB",
  secondaryForeground: isDark ? "#FFFFFF" : "#111111",

  // LINKS & TABS
  link: isDark ? "#C4B5FD" : "#6C55C5",
  linkHover: isDark ? "#FFFFFF" : "#111111",
  linkVisited: isDark ? "#A370F7" : "#681DA8",

  tabBackground: isDark ? "#000000" : "#FFFFFF",
  tabActive: isDark ? "#FFFFFF" : "#111111",
  tabActiveBackground: isDark
    ? "#18181C"
    : "#F4F4F5",
  tabInactive: isDark ? "#A1A1AA" : "#6B7280",
  tabBorder: isDark ? "#26262A" : "#000000",

  // NAVIGATION
  navigationBackground: isDark ? "#000000" : "#FFFFFF",
  navigationBorder: isDark ? "#26262A" : "#000000",
  navigationActive: isDark ? "#FFFFFF" : "#111111",
  navigationInactive: isDark ? "#A1A1AA" : "#6B7280",

  badgePrimary: isDark
    ? "#18181C"
    : "#F4F4F5",
  badgePrimaryText: isDark ? "#FFFFFF" : "#111111",

  badgeSuccess: isDark
    ? "rgba(48, 209, 88, 0.14)"
    : "rgba(22, 163, 74, 0.08)",
  badgeSuccessText: isDark ? "#5AE37C" : "#15803D",

  badgeWarning: isDark
    ? "rgba(255, 159, 10, 0.14)"
    : "rgba(182, 68, 0, 0.08)",
  badgeWarningText: isDark ? "#FFB340" : "#B64400",

  badgeDanger: isDark
    ? "rgba(255, 69, 58, 0.14)"
    : "rgba(215, 0, 21, 0.08)",
  badgeDangerText: isDark ? "#FF6961" : "#D70015",

  badgeNeutral: isDark ? "#141417" : "#F6F7F9",
  badgeNeutralText: isDark ? "#A1A1AA" : "#6B7280",

  // OVERLAYS & MODALS
  overlay: isDark
    ? "rgba(0, 0, 0, 0.72)"
    : "rgba(0, 0, 0, 0.25)",
  modalBackground: isDark ? "#0A0A0C" : "#FFFFFF",
  modalBorder: isDark ? "#26262A" : "#000000",
  modalTitle: isDark ? "#FFFFFF" : "#111111",
  modalDescription: isDark ? "#A1A1AA" : "#6B7280",

  skeleton: isDark ? "#18181C" : "#F1F3F5",
  skeletonHighlight: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(255, 255, 255, 0.94)",

  // ICONS
  iconPrimary: isDark ? "#F0EEF8" : "#202027",
  iconSecondary: isDark ? "#ACA6BB" : "#696575",
  iconMuted: isDark ? "#A39CB2" : "#716B7C",
  iconActive: isDark ? "#B9A8FF" : "#6C55C5",
  iconSuccess: isDark ? "#30D158" : "#16A34A",
  iconWarning: isDark ? "#FF9F0A" : "#B64400",
  iconDanger: isDark ? "#FF453A" : "#D70015",
  iconInfo: isDark ? "#B9A8FF" : "#6C55C5",

  online: isDark ? "#30D158" : "#16A34A",
  offline: isDark ? "#A39CB2" : "#716B7C",
  busy: isDark ? "#FF9F0A" : "#B64400",
  error: isDark ? "#FF453A" : "#D70015",

  selection: isDark
    ? "rgba(185, 168, 255, 0.25)"
    : "#E9E3FA",
  ripple: isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(29, 29, 31, 0.05)",
  shadow: "transparent",
  transparent: "transparent",

  // PRODUCT ACCENTS
  products: {
    whatsapp: "#25D366",
    whatsappDark: "#075E54",
    whatsappSoft: isDark
      ? "rgba(37, 211, 102, 0.14)"
      : "rgba(37, 211, 102, 0.07)",

    telegram: "#229ED9",
    telegramDark: "#0088CC",
    telegramSoft: isDark
      ? "rgba(34, 158, 217, 0.14)"
      : "rgba(34, 158, 217, 0.07)",

    voice: "#A855F7",
    voiceDark: "#7E22CE",
    voiceHeader: isDark ? "#241C3A" : "#6D28D9",
    voiceBanner: isDark ? "#1E1730" : "#3B0764",
    voiceCard: isDark ? "#23232D" : "#FFFFFF",
    voiceSoft: isDark
      ? "rgba(168, 85, 247, 0.14)"
      : "rgba(168, 85, 247, 0.07)",
    voiceMuted: isDark ? "#302848" : "#F8F6FF",
    voiceAccent: "#9333EA",
    voiceBorder: isDark ? "rgba(168, 85, 247, 0.22)" : "rgba(168, 85, 247, 0.10)",

    social: "#E1306C",
    socialDark: "#C13584",
    socialSoft: isDark
      ? "rgba(225, 48, 108, 0.14)"
      : "rgba(225, 48, 108, 0.07)",

    crm: "#F59E0B",
    crmDark: "#B45309",
    crmSoft: isDark
      ? "rgba(245, 158, 11, 0.14)"
      : "rgba(245, 158, 11, 0.07)",
  },
});

export type AppColors = ReturnType<typeof getColors>;
export type ThemeColors = AppColors;
export const colors = getColors(false);