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
  primary: isDark ? "#FFFFFF" : "#000000",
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

  // BACKGROUNDS & CANVAS (Tinted Mist in Light for card separation, Deep Charcoal in Dark)
  background: isDark ? "#09090B" : "#F4F5F9",
  canvas: isDark ? "#09090B" : "#F4F5F9",
  backgroundSecondary: isDark ? "#121215" : "#ECEEF4",
  backgroundTertiary: isDark ? "#18181C" : "#FAFAFC",

  backgroundDark: "#09090B",
  backgroundLight: "#F4F5F9",
  canvasDark: "#09090B",
  canvasLight: "#F4F5F9",

  // SURFACES (White in Light, Subtle Elevated Charcoal in Dark)
  surface: isDark ? "#121215" : "#FFFFFF",
  surfaceSecondary: isDark ? "#18181C" : "#F6F7F9",
  surfaceTertiary: isDark ? "#1E1E24" : "#FAFAFB",
  surfaceGrouped: isDark ? "#16161A" : "#F6F7F9",
  surfaceElevated: isDark ? "#1A1A1F" : "#FFFFFF",
  surfaceHover: isDark ? "#1E1E24" : "#F4F4F5",
  surfacePressed: isDark ? "#26262C" : "#E5E7EB",
  surfaceDark: "#121215",
  surfaceLight: "#FFFFFF",

  // TYPOGRAPHY (White on Dark, Ink on Light; >= 4.5:1 contrast for secondary/muted)
  text: isDark ? "#FFFFFF" : "#111111",
  mutedText: isDark ? "#B8B4C7" : "#6B7280",
  foreground: isDark ? "#FFFFFF" : "#111111",
  foregroundDark: "#FFFFFF",
  foregroundLight: "#111111",
  textPrimary: isDark ? "#FFFFFF" : "#111111",
  textSecondary: isDark ? "#C4BEDB" : "#5B5868",
  textTertiary: isDark ? "#A6A1B5" : "#6B7280",
  textMuted: isDark ? "#B8B4C7" : "#6B7280",
  textDisabled: isDark ? "#71717A" : "#9CA3AF",
  textInverse: isDark ? "#09090B" : "#FFFFFF",

  // CARDS (Crisp white in Light, Elevated Charcoal in Dark with subtle translucent borders)
  card: isDark ? "#121215" : "#FFFFFF",
  cardBackground: isDark ? "#121215" : "#FFFFFF",
  cardDark: "#121215",
  cardLight: "#FFFFFF",
  cardForeground: isDark ? "#FFFFFF" : "#111111",
  cardBorder: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(15, 23, 42, 0.08)",
  cardBorderDark: "rgba(255, 255, 255, 0.10)",
  cardBorderLight: "rgba(15, 23, 42, 0.08)",
  cardHover: isDark ? "#18181C" : "#FAFAFB",
  cardShell: isDark ? "#18181C" : "#F6F7F9",
  cardShellBorder: isDark ? "rgba(255, 255, 255, 0.09)" : "rgba(15, 23, 42, 0.08)",

  // BORDERS & HAIRLINES
  border: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(15, 23, 42, 0.09)",
  borderDark: "rgba(255, 255, 255, 0.10)",
  borderLight: isDark ? "rgba(255, 255, 255, 0.07)" : "rgba(15, 23, 42, 0.06)",
  borderStrong: isDark ? "rgba(255, 255, 255, 0.18)" : "rgba(15, 23, 42, 0.16)",
  divider: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.07)",
  focusBorder: isDark ? "#C4B5FD" : "#6C55C5",

  // INPUTS
  input: isDark ? "#16161A" : "#FAFAFB",
  inputBackground: isDark ? "#16161A" : "#FAFAFB",
  inputForeground: isDark ? "#FFFFFF" : "#111111",
  inputPlaceholder: isDark ? "#A1A1AA" : "#71717A",
  inputBorder: isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(15, 23, 42, 0.14)",
  inputBorderFocus: isDark ? "#C4B5FD" : "#6C55C5",
  inputDisabled: isDark ? "#121215" : "#F6F7F9",
  inputDisabledText: isDark ? "#52525B" : "#71717A",

  // BUTTONS
  buttonPrimary: isDark ? "#FFFFFF" : "#000000",
  buttonPrimaryHover: isDark ? "#E4E4E7" : "#18181B",
  buttonPrimaryPressed: isDark ? "#D4D4D8" : "#27272A",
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

  // INBOX (Unified Inbox tokens with >= 4.5:1 text contrast in light & dark)
  inbox: {
    pageBg: isDark ? "#09090B" : "#FFFFFF",
    rowBg: isDark ? "#09090B" : "#FFFFFF",
    rowPressedBg: isDark ? "rgba(196, 181, 253, 0.10)" : "rgba(108, 85, 197, 0.06)",
    rowSelectedBg: isDark ? "rgba(196, 181, 253, 0.16)" : "rgba(108, 85, 197, 0.10)",
    divider: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)",
    unreadName: isDark ? "#FFFFFF" : "#111111",
    readName: isDark ? "#E4E4E7" : "#1F2937",
    unreadPreview: isDark ? "#E4E4E7" : "#1F2937",
    readPreview: isDark ? "#A6A1B5" : "#5B5868",
    timestamp: isDark ? "#A6A1B5" : "#5B5868",
    purplePrimary: isDark ? "#7C5CFF" : "#6C55C5",
    purplePrimaryText: "#FFFFFF",
    unreadBadgeBg: isDark ? "#7C5CFF" : "#6C55C5",
    unreadBadgeText: "#FFFFFF",
    chipActiveBg: isDark ? "rgba(124, 92, 255, 0.22)" : "rgba(108, 85, 197, 0.12)",
    chipActiveText: isDark ? "#D8CEFF" : "#55419F",
    chipActiveCountBg: isDark ? "rgba(124, 92, 255, 0.34)" : "rgba(108, 85, 197, 0.18)",
    chipInactiveBg: isDark ? "#141418" : "#F4F5F9",
    chipInactiveText: isDark ? "#B8B4C7" : "#5B5868",
    chipInactiveBorder: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(15, 23, 42, 0.08)",
    chipInactiveCountBg: isDark ? "rgba(255, 255, 255, 0.09)" : "rgba(15, 23, 42, 0.07)",
    chipInactiveCountText: isDark ? "#B8B4C7" : "#5B5868",
    sectionHeaderBg: isDark ? "#09090B" : "#FFFFFF",
    sectionHeaderText: isDark ? "#A6A1B5" : "#5B5868",
    aiTagBg: isDark ? "rgba(196, 181, 253, 0.16)" : "rgba(108, 85, 197, 0.10)",
    aiTagText: isDark ? "#D8CEFF" : "#55419F",
    unassignedText: isDark ? "#A6A1B5" : "#5B5868",
    swipeAssignBg: "#6C55C5",
    swipeArchiveBg: isDark ? "#3F3F46" : "#4B5563",
    swipeActionText: "#FFFFFF",
    searchBg: isDark ? "#141418" : "#F8F9FB",
    searchBorder: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.10)",
    fadeBg: isDark ? "#09090B" : "#FFFFFF",
  },

  // TOOLS (Unified Tools & Builders tokens with >= 4.5:1 text contrast)
  tools: {
    pageBg: isDark ? "#09090B" : "#F4F5F9",
    cardBg: isDark ? "#121215" : "#FFFFFF",
    cardPressedBg: isDark ? "#1C1C22" : "#F3F1FC",
    cardBorder: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(15, 23, 42, 0.08)",
    featuredBg: isDark ? "#151321" : "#FFFFFF",
    featuredBorder: isDark ? "rgba(167, 139, 250, 0.28)" : "rgba(108, 85, 197, 0.20)",
    searchBg: isDark ? "#141418" : "#FFFFFF",
    searchBorder: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.10)",
    chipActiveBg: isDark ? "#7C5CFF" : "#6C55C5",
    chipActiveText: "#FFFFFF",
    chipInactiveBg: isDark ? "#141418" : "#FFFFFF",
    chipInactiveText: isDark ? "#B8B4C7" : "#5B5868",
    chipInactiveBorder: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(15, 23, 42, 0.10)",
    sectionTitle: isDark ? "#E4E4E7" : "#1F2937",
    highlightBg: isDark ? "rgba(124, 92, 255, 0.30)" : "rgba(108, 85, 197, 0.16)",
    highlightText: isDark ? "#D8CEFF" : "#55419F",
    badge: {
      free: {
        bg: isDark ? "rgba(34, 197, 94, 0.16)" : "rgba(22, 163, 74, 0.10)",
        text: isDark ? "#6EE7B7" : "#15803D",
      },
      pro: {
        bg: isDark ? "rgba(124, 92, 255, 0.20)" : "rgba(108, 85, 197, 0.12)",
        text: isDark ? "#D8CEFF" : "#55419F",
      },
      new: {
        bg: isDark ? "rgba(56, 189, 248, 0.16)" : "rgba(2, 132, 199, 0.10)",
        text: isDark ? "#7DD3FC" : "#0369A1",
      },
      popular: {
        bg: isDark ? "rgba(245, 158, 11, 0.18)" : "rgba(217, 119, 6, 0.12)",
        text: isDark ? "#FCD34D" : "#B45309",
      },
    },
  },
});

export type AppColors = ReturnType<typeof getColors>;
export type ThemeColors = AppColors;
export const colors = getColors(false);