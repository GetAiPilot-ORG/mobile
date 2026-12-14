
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
