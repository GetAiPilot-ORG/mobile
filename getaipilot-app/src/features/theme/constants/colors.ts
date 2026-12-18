
export const getColors = (isDark: boolean = false) => ({
  // BASE COLORS (Eye-catching Deep Midnight Obsidian + Electric Violet & Cyan accents)
  galleryWhite: "#FFFFFF",
  studioMist: isDark ? "#12182B" : "#F1F3F8",
  paperFrost: isDark ? "#0C101F" : "#F8F9FC",
  hairlineSilver: isDark ? "transparent" : "#DDE2EB",
  controlGray: isDark ? "#1E2845" : "#E9ECF3",
  ink: isDark ? "#F8FAFC" : "#252938",
  slate: isDark ? "#A5B4CF" : "#626B7D",
  steel: isDark ? "#7F8FAD" : "#8790A2",
  appleBlue: "#38BDF8",
  pricingBlue: "#3B82F6",
  launchOrange: "#F97316",

  // BRAND & ACCENT
  primary: isDark ? "#EEF2FF" : "#444B61",
  primaryHover: isDark ? "#D8E0FF" : "#59627C",
  primaryPressed: isDark ? "#BFCBFF" : "#343B50",
  primaryForeground: isDark ? "#0B0F1D" : "#FFFFFF",
  primaryMuted: isDark ? "#1A223D" : "#ECEFF6",

  accent: isDark ? "#A78BFA" : "#8070C5",
  accentHover: isDark ? "#C4B5FD" : "#6F5BB2",
  accentForeground: "#FFFFFF",
  accentSoft: isDark ? "#221842" : "#EEEAFB",

  // BACKGROUNDS
  background: isDark ? "#070A14" : "#F5F6FA",
  canvas: isDark ? "#070A14" : "#F7F8FC",
  backgroundSecondary: isDark ? "#12182B" : "#EEF0F6",
  backgroundTertiary: isDark ? "#172038" : "#FAFBFD",

  backgroundDark: "#070A14",
  backgroundLight: "#F7F8FC",
  canvasDark: "#070A14",
  canvasLight: "#F7F8FC",

  // SURFACES
  surface: isDark ? "#11172A" : "#FFFFFF",
  surfaceSecondary: isDark ? "#172038" : "#F0F2F7",
  surfaceTertiary: isDark ? "#1E2947" : "#F8F9FC",
  surfaceGrouped: isDark ? "#12182B" : "#EEF0F6",
  surfaceElevated: isDark ? "#1E2947" : "#FFFFFF",
  surfaceHover: isDark ? "#253257" : "#EDF0F7",
  surfacePressed: isDark ? "#2B3963" : "#E1E6F0",
  surfaceDark: "#11172A",
  surfaceLight: "#FFFFFF",

  // TYPOGRAPHY
  text: isDark ? "#F8FAFC" : "#252938",
  mutedText: isDark ? "#A5B4CF" : "#697386",
  foreground: isDark ? "#F8FAFC" : "#252938",
  foregroundDark: "#F8FAFC",
  foregroundLight: "#252938",
  textPrimary: isDark ? "#F8FAFC" : "#252938",
  textSecondary: isDark ? "#A5B4CF" : "#626B7D",
  textTertiary: isDark ? "#7F8FAD" : "#818A9B",
  textMuted: isDark ? "#A5B4CF" : "#697386",
  textDisabled: isDark ? "#4F5E7D" : "#A6ADBB",
  textInverse: isDark ? "#0B0F1D" : "#FFFFFF",

  // CARDS
  card: isDark ? "#11172A" : "#FFFFFF",
  cardBackground: isDark ? "#11172A" : "#FFFFFF",
  cardDark: "#11172A",
  cardLight: "#FFFFFF",
  cardForeground: isDark ? "#F8FAFC" : "#252938",
  cardBorder: isDark ? "transparent" : "#E5E8F0",
  cardBorderDark: "transparent",
  cardBorderLight: "#E5E8F0",
  cardHover: isDark ? "#172038" : "#FAFBFE",
  cardShell: isDark ? "#172038" : "#EEF0F6",
  cardShellBorder: isDark ? "transparent" : "#E1E5EF",

  // BORDERS
  border: isDark ? "transparent" : "#E1E5EF",
  borderDark: "transparent",
  borderLight: isDark ? "transparent" : "#EBEDF3",
  borderStrong: isDark ? "#43568E" : "#C8CFDD",
  divider: isDark ? "#1D2642" : "#E7EAF1",
  focusBorder: isDark ? "#A78BFA" : "#8070C5",

  // INPUTS
  input: isDark ? "#172038" : "#FAFBFD",
  inputBackground: isDark ? "#172038" : "#FAFBFD",
  inputForeground: isDark ? "#F8FAFC" : "#252938",
  inputPlaceholder: isDark ? "#7F8FAD" : "#858EA0",
  inputBorder: isDark ? "transparent" : "#DDE2EB",
  inputBorderFocus: isDark ? "#A78BFA" : "#8070C5",
  inputDisabled: isDark ? "#11172A" : "#EEF0F6",
  inputDisabledText: isDark ? "#4F5E7D" : "#9299AA",

  // BUTTONS
  buttonPrimary: isDark ? "#7C3AED" : "#59627C",
  buttonPrimaryHover: isDark ? "#8B5CF6" : "#454E66",
  buttonPrimaryPressed: isDark ? "#6D28D9" : "#343B50",
  buttonPrimaryForeground: "#FFFFFF",

  buttonSecondary: isDark ? "#212B4A" : "#E9ECF3",
  buttonSecondaryHover: isDark ? "#2B385E" : "#DDE2EB",
  buttonSecondaryPressed: isDark ? "#364675" : "#D0D7E4",
  buttonSecondaryForeground: isDark ? "#F8FAFC" : "#444B61",

  buttonGhost: "transparent",
  buttonGhostHover: isDark
    ? "rgba(167,139,250,0.12)"
    : "rgba(68,75,97,0.06)",
  buttonGhostPressed: isDark
    ? "rgba(167,139,250,0.18)"
    : "rgba(68,75,97,0.10)",
  buttonGhostForeground: isDark ? "#F8FAFC" : "#444B61",

  buttonDisabled: isDark ? "#1D2642" : "#E9ECF3",
  buttonDisabledForeground: isDark ? "#4F5E7D" : "#A6ADBB",

  // STATUS
  launch: "#F97316",
  launchForeground: "#FFFFFF",
  launchSoft: isDark ? "#432215" : "#FBE9DF",

  success: isDark ? "#34D399" : "#269B69",
  successHover: isDark ? "#6EE7B7" : "#1C8057",
  successForeground: "#FFFFFF",
  successSoft: isDark ? "#0E352B" : "#E1F7EA",

  warning: isDark ? "#FBBF24" : "#C58A32",
  warningHover: isDark ? "#FDE68A" : "#A86D1E",
  warningForeground: "#FFFFFF",
  warningSoft: isDark ? "#3B2810" : "#FAEED8",

  destructive: isDark ? "#FB7185" : "#D85C65",
  destructiveHover: isDark ? "#FDA4AF" : "#C44550",
  destructivePressed: isDark ? "#F43F5E" : "#A83240",
  destructiveForeground: "#FFFFFF",
  destructiveSoft: isDark ? "#3F1726" : "#FCE7E9",

  info: isDark ? "#38BDF8" : "#3988D8",
  infoHover: isDark ? "#7DD3FC" : "#286FB9",
  infoForeground: "#FFFFFF",
  infoSoft: isDark ? "#0F2F4A" : "#E3F0FC",

  muted: isDark ? "#172038" : "#EEF0F6",
  mutedHover: isDark ? "#253257" : "#E1E6F0",
  mutedForeground: isDark ? "#A5B4CF" : "#697386",

  secondary: isDark ? "#172038" : "#EEF0F6",
  secondaryHover: isDark ? "#253257" : "#E1E6F0",
  secondaryForeground: isDark ? "#F8FAFC" : "#444B61",

  // LINKS & TABS
  link: isDark ? "#A78BFA" : "#7161B8",
  linkHover: isDark ? "#DDD6FE" : "#57499A",
  linkVisited: isDark ? "#C084FC" : "#8065A9",

  tabBackground: isDark ? "#11172A" : "#FFFFFF",
  tabActive: isDark ? "#F8FAFC" : "#444B61",
  tabActiveBackground: isDark ? "#2A1F4D" : "#EEEAFB",
  tabInactive: isDark ? "#8E9BB8" : "#7A8394",
  tabBorder: isDark ? "transparent" : "#E5E8F0",

  // NAVIGATION
  navigationBackground: isDark ? "#11172A" : "#FFFFFF",
  navigationBorder: isDark ? "transparent" : "#E5E8F0",
  navigationActive: isDark ? "#F8FAFC" : "#444B61",
  navigationInactive: isDark ? "#8E9BB8" : "#7A8394",

  badgePrimary: isDark ? "#261B4A" : "#EEEAFB",
  badgePrimaryText: isDark ? "#DDD6FE" : "#7161B8",

  badgeSuccess: isDark ? "#0E352B" : "#E1F7EA",
  badgeSuccessText: isDark ? "#6EE7B7" : "#218357",

  badgeWarning: isDark ? "#3B2810" : "#FAEED8",
  badgeWarningText: isDark ? "#FDE68A" : "#9A671E",

  badgeDanger: isDark ? "#3F1726" : "#FCE7E9",
  badgeDangerText: isDark ? "#FDA4AF" : "#BE414D",

  badgeNeutral: isDark ? "#212B4A" : "#E9ECF3",
  badgeNeutralText: isDark ? "#A5B4CF" : "#626B7D",

  // MODALS & OVERLAYS
  overlay: isDark
    ? "rgba(4,6,14,0.80)"
    : "rgba(37,41,56,0.30)",
  modalBackground: isDark ? "#131A30" : "#FFFFFF",
  modalBorder: isDark ? "transparent" : "#E5E8F0",
  modalTitle: isDark ? "#F8FAFC" : "#252938",
  modalDescription: isDark ? "#A5B4CF" : "#697386",

  skeleton: isDark ? "#1E2947" : "#E9ECF3",
  skeletonHighlight: isDark
    ? "rgba(167,139,250,0.14)"
    : "rgba(255,255,255,0.85)",

  // ICONS
  iconPrimary: isDark ? "#F8FAFC" : "#444B61",
  iconSecondary: isDark ? "#A5B4CF" : "#697386",
  iconMuted: isDark ? "#7F8FAD" : "#8790A2",
  iconActive: isDark ? "#A78BFA" : "#8070C5",
  iconSuccess: isDark ? "#34D399" : "#269B69",
  iconWarning: isDark ? "#FBBF24" : "#C58A32",
  iconDanger: isDark ? "#FB7185" : "#D85C65",
  iconInfo: isDark ? "#38BDF8" : "#3988D8",

  online: isDark ? "#34D399" : "#269B69",
  offline: isDark ? "#7F8FAD" : "#8790A2",
  busy: isDark ? "#FBBF24" : "#C58A32",
  error: isDark ? "#FB7185" : "#D85C65",

  selection: isDark ? "#3D2B73" : "#E4DDF8",
  ripple: isDark
    ? "rgba(167,139,250,0.14)"
    : "rgba(68,75,97,0.06)",
  shadow: "transparent",
  transparent: "transparent",

  // PRODUCT ACCENTS
  products: {
    whatsapp: "#25D366",
    whatsappDark: "#075E54",
    whatsappSoft: isDark ? "#0E3829" : "#E1F7EA",

    telegram: "#229ED9",
    telegramDark: "#0088CC",
    telegramSoft: isDark ? "#0D2F4C" : "#DFF1FB",

    voice: "#A855F7",
    voiceDark: "#7C3AED",
    voiceHeader: isDark ? "#2E1C59" : "#7654B5",
    voiceBanner: isDark ? "#1B1238" : "#594080",
    voiceCard: isDark ? "#1A223D" : "#FFFFFF",
    voiceSoft: isDark ? "#26184A" : "#EEE6FA",
    voiceMuted: isDark ? "#20173B" : "#F5F0FC",
    voiceAccent: "#A855F7",
    voiceBorder: isDark ? "transparent" : "#E5DDF5",

    social: "#EC4899",
    socialDark: "#BE185D",
    socialSoft: isDark ? "#3E1930" : "#FBE5ED",

    crm: "#F59E0B",
    crmDark: "#B45309",
    crmSoft: isDark ? "#3B2810" : "#FAEED8",
  },

  // INBOX
  inbox: {
    pageBg: isDark ? "#070A14" : "#F7F8FC",
    rowBg: isDark ? "#11172A" : "#FFFFFF",
    rowPressedBg: isDark ? "#221942" : "#F0ECFC",
    rowSelectedBg: isDark ? "#2A1F4D" : "#EAE5FA",
    divider: isDark ? "#1D2642" : "#E7EAF1",
    unreadName: isDark ? "#F8FAFC" : "#252938",
    readName: isDark ? "#CBD5E1" : "#444B61",
    unreadPreview: isDark ? "#CBD5E1" : "#444B61",
    readPreview: isDark ? "#8E9BB8" : "#697386",
    timestamp: isDark ? "#8E9BB8" : "#697386",

    purplePrimary: isDark ? "#A78BFA" : "#8070C5",
    purplePrimaryText: "#FFFFFF",
    unreadBadgeBg: isDark ? "#7C3AED" : "#8070C5",
    unreadBadgeText: "#FFFFFF",

    chipActiveBg: isDark ? "#3D2B73" : "#E4DDF8",
    chipActiveText: isDark ? "#EDE9FE" : "#5E4A9A",
    chipActiveCountBg: isDark ? "#7C3AED" : "#DCD3F5",

    chipInactiveBg: isDark ? "#172038" : "#F0F2F7",
    chipInactiveText: isDark ? "#A5B4CF" : "#626B7D",
    chipInactiveBorder: isDark ? "transparent" : "#E1E5EF",
    chipInactiveCountBg: isDark ? "#253257" : "#E5E8F0",
    chipInactiveCountText: isDark ? "#A5B4CF" : "#626B7D",

    sectionHeaderBg: isDark ? "#11172A" : "#FFFFFF",
    sectionHeaderText: isDark ? "#8E9BB8" : "#626B7D",
    aiTagBg: isDark ? "#261B4A" : "#EEEAFB",
    aiTagText: isDark ? "#DDD6FE" : "#7161B8",
    unassignedText: isDark ? "#8E9BB8" : "#697386",

    swipeAssignBg: "#7C3AED",
    swipeArchiveBg: isDark ? "#2E3B66" : "#697386",
    swipeActionText: "#FFFFFF",

    searchBg: isDark ? "#172038" : "#FAFBFD",
    searchBorder: isDark ? "transparent" : "#DDE2EB",
    fadeBg: isDark ? "#070A14" : "#F7F8FC",
  },

  // TOOLS
  tools: {
    pageBg: isDark ? "#070A14" : "#F5F6FA",
    cardBg: isDark ? "#11172A" : "#FFFFFF",
    cardPressedBg: isDark ? "#221942" : "#F0ECFC",
    cardBorder: isDark ? "transparent" : "#E5E8F0",

    featuredBg: isDark ? "#1C1A3B" : "#F4F0FC",
    featuredBorder: isDark ? "transparent" : "#E5DDF5",

    searchBg: isDark ? "#172038" : "#FFFFFF",
    searchBorder: isDark ? "transparent" : "#DDE2EB",

    chipActiveBg: isDark ? "#7C3AED" : "#8070C5",
    chipActiveText: "#FFFFFF",
    chipInactiveBg: isDark ? "#172038" : "#FFFFFF",
    chipInactiveText: isDark ? "#A5B4CF" : "#626B7D",
    chipInactiveBorder: isDark ? "transparent" : "#E1E5EF",

    sectionTitle: isDark ? "#F8FAFC" : "#252938",
    highlightBg: isDark ? "#3D2B73" : "#E4DDF8",
    highlightText: isDark ? "#EDE9FE" : "#5E4A9A",

    badge: {
      free: {
        bg: isDark ? "#0E352B" : "#E1F7EA",
        text: isDark ? "#6EE7B7" : "#218357",
      },
      pro: {
        bg: isDark ? "#261B4A" : "#EEE6FA",
        text: isDark ? "#DDD6FE" : "#7044B5",
      },
      new: {
        bg: isDark ? "#0F2F4A" : "#DFF1FB",
        text: isDark ? "#7DD3FC" : "#286FB9",
      },
      popular: {
        bg: isDark ? "#3B2810" : "#FAEED8",
        text: isDark ? "#FDE68A" : "#9A671E",
      },
    },
  },

  // ACTIVITY (Unified Activity Feed tokens with >= 4.5:1 text contrast)
  activity: {
    pageBg: isDark ? "#09090B" : "#F4F5F9",
    cardBg: isDark ? "#121215" : "#FFFFFF",
    rowPressedBg: isDark ? "rgba(196, 181, 253, 0.10)" : "rgba(108, 85, 197, 0.06)",
    cardBorder: isDark ? "rgba(255, 255, 255, 0.09)" : "rgba(15, 23, 42, 0.08)",
    divider: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)",
    chipActiveBg: isDark ? "rgba(124, 92, 255, 0.22)" : "rgba(108, 85, 197, 0.12)",
    chipActiveText: isDark ? "#D8CEFF" : "#55419F",
    chipActiveCountBg: isDark ? "rgba(124, 92, 255, 0.34)" : "rgba(108, 85, 197, 0.18)",
    chipInactiveBg: isDark ? "#141418" : "#FFFFFF",
    chipInactiveText: isDark ? "#B8B4C7" : "#5B5868",
    chipInactiveBorder: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(15, 23, 42, 0.10)",
    sectionHeaderBg: isDark ? "#09090B" : "#F4F5F9",
    sectionHeaderText: isDark ? "#A6A1B5" : "#5B5868",
    liveBg: isDark ? "rgba(34, 197, 94, 0.16)" : "rgba(22, 163, 74, 0.10)",
    liveDot: isDark ? "#4ADE80" : "#16A34A",
    liveText: isDark ? "#6EE7B7" : "#15803D",
    deltaPositive: isDark ? "#6EE7B7" : "#15803D",
    deltaNegative: isDark ? "#FCA5A5" : "#B91C1C",
    purplePrimary: isDark ? "#7C5CFF" : "#6C55C5",
    purplePrimaryText: "#FFFFFF",
    status: {
      success: {
        bg: isDark ? "rgba(34, 197, 94, 0.16)" : "rgba(22, 163, 74, 0.10)",
        text: isDark ? "#6EE7B7" : "#15803D",
      },
      inProgress: {
        bg: isDark ? "rgba(245, 158, 11, 0.18)" : "rgba(217, 119, 6, 0.12)",
        text: isDark ? "#FCD34D" : "#B45309",
      },
      neutral: {
        bg: isDark ? "rgba(255, 255, 255, 0.09)" : "rgba(15, 23, 42, 0.07)",
        text: isDark ? "#B8B4C7" : "#5B5868",
      },
      error: {
        bg: isDark ? "rgba(239, 68, 68, 0.18)" : "rgba(220, 38, 38, 0.10)",
        text: isDark ? "#FCA5A5" : "#B91C1C",
      },
    },
    channelAccent: {
      telegram: "#0284C7",
      whatsapp: "#16A34A",
      voice: "#7C3AED",
      links: "#EA580C",
      forms: "#D97706",
      crm: "#D97706",
      social: "#EA580C",
      system: "#6C55C5",
    },
  },
});

export type AppColors = ReturnType<typeof getColors>;
export type ThemeColors = AppColors;
export const colors = getColors(false);
