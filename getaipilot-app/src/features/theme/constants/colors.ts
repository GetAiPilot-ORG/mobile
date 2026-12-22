
export interface DesignTokens {
  bg: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  brand: string;
  brandPressed: string;
  brandSubtle: string;
  success: string;
  warning: string;
  danger: string;
  successSubtle: string;
  warningSubtle: string;
  dangerSubtle: string;
  neutralSubtle: string;
}

export const getDesignTokens = (isDark: boolean = true): DesignTokens =>
  isDark
    ? {
        bg: "#0B0D12",
        surface: "#12151C",
        surfaceRaised: "#181C25",
        border: "rgba(255,255,255,0.08)",
        textPrimary: "#F2F4F8",
        textSecondary: "#9AA3B2",
        textTertiary: "#6B7280",
        brand: "#7C5CFF",
        brandPressed: "#6A4AE8",
        brandSubtle: "rgba(124,92,255,0.14)",
        success: "#34D399",
        warning: "#F5A524",
        danger: "#F87171",
        successSubtle: "rgba(52,211,153,0.10)",
        warningSubtle: "rgba(245,165,36,0.10)",
        dangerSubtle: "rgba(248,113,113,0.10)",
        neutralSubtle: "rgba(255,255,255,0.08)",
      }
    : {
        bg: "#F7F8FA",
        surface: "#FFFFFF",
        surfaceRaised: "#FFFFFF",
        border: "rgba(15,23,42,0.08)",
        textPrimary: "#0F172A",
        textSecondary: "#5B6475",
        textTertiary: "#8B93A3",
        brand: "#6D4AFF",
        brandPressed: "#5A38EE",
        brandSubtle: "rgba(109,74,255,0.10)",
        success: "#34D399",
        warning: "#F5A524",
        danger: "#F87171",
        successSubtle: "rgba(52,211,153,0.10)",
        warningSubtle: "rgba(245,165,36,0.10)",
        dangerSubtle: "rgba(248,113,113,0.10)",
        neutralSubtle: "rgba(15,23,42,0.06)",
      };

export const getColors = (isDark: boolean = false) => ({
  ds: getDesignTokens(isDark),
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
  primary: isDark ? "#DCE1EC" : "#444B61",
  primaryHover: isDark ? "#C6CFE0" : "#59627C",
  primaryPressed: isDark ? "#AFBBD2" : "#343B50",
  primaryForeground: isDark ? "#0B0F1D" : "#FFFFFF",
  primaryMuted: isDark ? "#1A223D" : "#ECEFF6",

  accent: isDark ? "#6B4CE0" : "#6D4AFF",
  accentHover: isDark ? "#5E40CC" : "#5A38EE",
  accentForeground: "#FFFFFF",
  accentSoft: isDark ? "rgba(107,76,224,0.12)" : "rgba(109,74,255,0.10)",

  // BACKGROUNDS
  background: isDark ? "#0B0D12" : "#F7F8FA",
  canvas: isDark ? "#0B0D12" : "#F7F8FA",
  backgroundSecondary: isDark ? "#12151C" : "#F7F8FA",
  backgroundTertiary: isDark ? "#181C25" : "#FFFFFF",

  backgroundDark: "#0B0D12",
  backgroundLight: "#F7F8FA",
  canvasDark: "#0B0D12",
  canvasLight: "#F7F8FA",

  // SURFACES
  surface: isDark ? "#12151C" : "#FFFFFF",
  surfaceSecondary: isDark ? "#181C25" : "#F7F8FA",
  surfaceTertiary: isDark ? "#181C25" : "#FFFFFF",
  surfaceGrouped: isDark ? "#12151C" : "#F7F8FA",
  surfaceElevated: isDark ? "#181C25" : "#FFFFFF",
  surfaceHover: isDark ? "#1E2330" : "#F1F3F7",
  surfacePressed: isDark ? "#232938" : "#E8EBF1",
  surfaceDark: "#12151C",
  surfaceLight: "#FFFFFF",

  // TYPOGRAPHY
  text: isDark ? "#DCE1EC" : "#0F172A",
  mutedText: isDark ? "#8C96A8" : "#5B6475",
  foreground: isDark ? "#DCE1EC" : "#0F172A",
  foregroundDark: "#DCE1EC",
  foregroundLight: "#0F172A",
  textPrimary: isDark ? "#DCE1EC" : "#0F172A",
  textSecondary: isDark ? "#8C96A8" : "#5B6475",
  textTertiary: isDark ? "#656D7D" : "#8B93A3",
  textMuted: isDark ? "#8C96A8" : "#5B6475",
  textDisabled: isDark ? "#656D7D" : "#8B93A3",
  textInverse: isDark ? "#0B0D12" : "#FFFFFF",

  // CARDS
  card: isDark ? "#12151C" : "#FFFFFF",
  cardBackground: isDark ? "#12151C" : "#FFFFFF",
  cardDark: "#12151C",
  cardLight: "#FFFFFF",
  cardForeground: isDark ? "#DCE1EC" : "#0F172A",
  cardBorder: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",
  cardBorderDark: "rgba(255,255,255,0.08)",
  cardBorderLight: "rgba(15,23,42,0.08)",
  cardHover: isDark ? "#181C25" : "#FFFFFF",
  cardShell: isDark ? "#12151C" : "#F7F8FA",
  cardShellBorder: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",

  // BORDERS
  border: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",
  borderDark: "rgba(255,255,255,0.08)",
  borderLight: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",
  borderStrong: isDark ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.16)",
  divider: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",
  focusBorder: isDark ? "#6B4CE0" : "#6D4AFF",

  // INPUTS
  input: isDark ? "#181C25" : "#FFFFFF",
  inputBackground: isDark ? "#181C25" : "#FFFFFF",
  inputForeground: isDark ? "#DCE1EC" : "#0F172A",
  inputPlaceholder: isDark ? "#656D7D" : "#8B93A3",
  inputBorder: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",
  inputBorderFocus: isDark ? "#6B4CE0" : "#6D4AFF",
  inputDisabled: isDark ? "#12151C" : "#F7F8FA",
  inputDisabledText: isDark ? "#656D7D" : "#8B93A3",

  // BUTTONS
  buttonPrimary: isDark ? "#6B4CE0" : "#6D4AFF",
  buttonPrimaryHover: isDark ? "#7C5CFF" : "#454E66",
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

  success: isDark ? "#28AE7D" : "#269B69",
  successHover: isDark ? "#4CC496" : "#1C8057",
  successForeground: "#FFFFFF",
  successSoft: isDark ? "#0E352B" : "#E1F7EA",

  warning: isDark ? "#D9A226" : "#C58A32",
  warningHover: isDark ? "#E7BC56" : "#A86D1E",
  warningForeground: "#FFFFFF",
  warningSoft: isDark ? "#3B2810" : "#FAEED8",

  destructive: isDark ? "#DC5B70" : "#D85C65",
  destructiveHover: isDark ? "#EA8394" : "#C44550",
  destructivePressed: isDark ? "#C4455B" : "#A83240",
  destructiveForeground: "#FFFFFF",
  destructiveSoft: isDark ? "#3F1726" : "#FCE7E9",

  info: isDark ? "#2C9ED2" : "#3988D8",
  infoHover: isDark ? "#59B7E0" : "#286FB9",
  infoForeground: "#FFFFFF",
  infoSoft: isDark ? "#0F2F4A" : "#E3F0FC",

  muted: isDark ? "#172038" : "#EEF0F6",
  mutedHover: isDark ? "#253257" : "#E1E6F0",
  mutedForeground: isDark ? "#8C96A8" : "#697386",

  secondary: isDark ? "#172038" : "#EEF0F6",
  secondaryHover: isDark ? "#253257" : "#E1E6F0",
  secondaryForeground: isDark ? "#DCE1EC" : "#444B61",

  // LINKS & TABS
  link: isDark ? "#937BE0" : "#7161B8",
  linkHover: isDark ? "#B8A8EE" : "#57499A",
  linkVisited: isDark ? "#A975DB" : "#8065A9",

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
    whatsapp: isDark ? "#22AE60" : "#25D366",
    whatsappDark: "#075E54",
    whatsappSoft: isDark ? "#0E3829" : "#E1F7EA",

    telegram: isDark ? "#2589BC" : "#229ED9",
    telegramDark: "#0088CC",
    telegramSoft: isDark ? "#0D2F4C" : "#DFF1FB",

    voice: isDark ? "#8E52D4" : "#A855F7",
    voiceDark: "#7C3AED",
    voiceHeader: isDark ? "#2E1C59" : "#7654B5",
    voiceBanner: isDark ? "#1B1238" : "#594080",
    voiceCard: isDark ? "#1A223D" : "#FFFFFF",
    voiceSoft: isDark ? "#26184A" : "#EEE6FA",
    voiceMuted: isDark ? "#20173B" : "#F5F0FC",
    voiceAccent: isDark ? "#8E52D4" : "#A855F7",
    voiceBorder: isDark ? "transparent" : "#E5DDF5",

    social: isDark ? "#C94E87" : "#EC4899",
    socialDark: "#BE185D",
    socialSoft: isDark ? "#3E1930" : "#FBE5ED",

    crm: isDark ? "#25A695" : "#036A5A",
    crmDark: "#036A5A",
    crmSoft: isDark ? "rgba(20, 184, 166, 0.12)" : "#F0FDFA",
  },

  // INBOX
  inbox: {
    pageBg: isDark ? "#0B0D12" : "#F7F8FA",
    rowBg: isDark ? "#12151C" : "#FFFFFF",
    rowPressedBg: isDark ? "#1E2330" : "#F1F3F7",
    rowSelectedBg: isDark ? "rgba(107, 76, 224, 0.15)" : "rgba(109, 74, 255, 0.09)",
    divider: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(15, 23, 42, 0.07)",
    unreadName: isDark ? "#DCE1EC" : "#0F172A",
    readName: isDark ? "#B0BAC9" : "#334155",
    unreadPreview: isDark ? "#B0BAC9" : "#475569",
    readPreview: isDark ? "#8C96A8" : "#5B6475",
    timestamp: isDark ? "#656D7D" : "#8B93A3",

    purplePrimary: isDark ? "#6B4CE0" : "#6D4AFF",
    purplePrimaryText: "#FFFFFF",
    unreadBadgeBg: isDark ? "#6B4CE0" : "#6D4AFF",
    unreadBadgeText: "#FFFFFF",

    chipActiveBg: isDark ? "rgba(107, 76, 224, 0.16)" : "rgba(109, 74, 255, 0.12)",
    chipActiveText: isDark ? "#B4A3EB" : "#5A38EE",
    chipActiveCountBg: isDark ? "rgba(107, 76, 224, 0.28)" : "rgba(109, 74, 255, 0.16)",

    chipInactiveBg: isDark ? "#12151C" : "#FFFFFF",
    chipInactiveText: isDark ? "#8C96A8" : "#5B6475",
    chipInactiveBorder: isDark ? "transparent" : "rgba(15, 23, 42, 0.08)",
    chipInactiveCountBg: isDark ? "#181C25" : "#F1F3F7",
    chipInactiveCountText: isDark ? "#8C96A8" : "#5B6475",

    sectionHeaderBg: isDark ? "#0B0D12" : "#F7F8FA",
    sectionHeaderText: isDark ? "#8C96A8" : "#5B6475",
    aiTagBg: isDark ? "rgba(107, 76, 224, 0.15)" : "rgba(109, 74, 255, 0.10)",
    aiTagText: isDark ? "#B4A3EB" : "#6D4AFF",
    unassignedText: isDark ? "#9AA3B2" : "#5B6475",

    swipeAssignBg: "#7C5CFF",
    swipeArchiveBg: isDark ? "#232938" : "#64748B",
    swipeActionText: "#FFFFFF",

    searchBg: isDark ? "#12151C" : "#FFFFFF",
    searchBorder: isDark ? "transparent" : "rgba(15, 23, 42, 0.08)",
    fadeBg: isDark ? "#0B0D12" : "#F7F8FA",
  },

  // CONVERSATION CHAT (Unified Inbox Thread)
  chat: {
    pageBg: isDark ? "#070A14" : "#F7F8FC",
    headerBg: isDark ? "#070A14" : "#F7F8FC",
    headerDivider: isDark ? "#1D2642" : "#E2E6F0",
    avatarBg: isDark ? "#2A1F4D" : "#EDE9FE",
    avatarText: isDark ? "#E9D5FF" : "#5B21B6",

    outgoingBubble: isDark ? "#43327A" : "#4C3B8B",
    outgoingText: "#FFFFFF",
    outgoingSender: isDark ? "#D8CEFF" : "#E4DDF8",
    outgoingTimestamp: isDark ? "#D0C6FA" : "#DDD6FE",

    incomingBubble: isDark ? "#141B2E" : "#FFFFFF",
    incomingBorder: isDark ? "#212B47" : "#E5E8F0",
    incomingText: isDark ? "#F8FAFC" : "#181C2E",
    incomingTimestamp: isDark ? "#94A3B8" : "#64748B",

    templateCardBg: isDark ? "#161E34" : "#FFFFFF",
    templateCardBorder: isDark ? "#26314F" : "#E2E6F0",
    templateTagBg: isDark ? "#2A1F4D" : "#EFEAFD",
    templateTagText: isDark ? "#DDD6FE" : "#5B21B6",
    templateButtonBg: isDark ? "#1F2947" : "#F5F3FF",
    templateButtonText: isDark ? "#DDD6FE" : "#5B21B6",

    internalNoteBg: isDark ? "#241B0A" : "#FFFBEB",
    internalNoteBorder: isDark ? "#78350F" : "#FDE68A",
    internalNoteText: isDark ? "#FEF3C7" : "#78350F",
    internalNoteAccent: isDark ? "#FBBF24" : "#B45309",

    datePillBg: isDark ? "#141B2E" : "#EAECEF",
    datePillText: isDark ? "#94A3B8" : "#525C70",

    failedBannerBg: isDark ? "#2A1215" : "#FEF2F2",
    failedBannerBorder: isDark ? "#7F1D1D" : "#FECACA",
    failedText: isDark ? "#FCA5A5" : "#B91C1C",
    failedLineText: isDark ? "#F87171" : "#DC2626",

    tickSent: isDark ? "#CBD5E1" : "#E2E8F0",
    tickDelivered: isDark ? "#CBD5E1" : "#E2E8F0",
    tickRead: "#60A5FA",
    tickFailed: "#FCA5A5",

    statusWarning: isDark ? "#FBBF24" : "#D97706",
    statusSuccess: isDark ? "#4ADE80" : "#16A34A",
    statusDanger: isDark ? "#F87171" : "#DC2626",

    accent: isDark ? "#7C3AED" : "#6D28D9",
    accentText: "#FFFFFF",

    composerBg: isDark ? "#0E1424" : "#FFFFFF",
    composerBorder: isDark ? "#1E2943" : "#E2E6F0",
    composerInputBg: isDark ? "#161E34" : "#F3F4F8",
    channelChipBg: isDark ? "#1A233C" : "#F1F3F8",
    channelChipText: isDark ? "#E2E8F0" : "#334155",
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
      crm: "#036A5A",
      social: "#EA580C",
      system: "#6C55C5",
    },
  },
});

export type AppColors = ReturnType<typeof getColors>;
export type ThemeColors = AppColors;
export const colors = getColors(false);
