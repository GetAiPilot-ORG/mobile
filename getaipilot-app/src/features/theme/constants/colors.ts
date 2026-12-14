
export const getColors = (isDark: boolean = false) => ({
  // BASE COLORS
  galleryWhite: "#FFFFFF",
  studioMist: isDark ? "#191D27" : "#F1F3F8",
  paperFrost: isDark ? "#151923" : "#F8F9FC",
  hairlineSilver: isDark ? "#343B49" : "#DDE2EB",
  controlGray: isDark ? "#292F3B" : "#E9ECF3",
  ink: isDark ? "#F5F6FA" : "#252938",
  slate: isDark ? "#B0B6C5" : "#626B7D",
  steel: isDark ? "#9299AA" : "#8790A2",
  appleBlue: "#3988D8",
  pricingBlue: "#347ED0",
  launchOrange: "#D97742",

  // BRAND & ACCENT
  primary: isDark ? "#F3F4FA" : "#444B61",
  primaryHover: isDark ? "#D9DCE8" : "#59627C",
  primaryPressed: isDark ? "#C1C7D8" : "#343B50",
  primaryForeground: isDark ? "#252938" : "#FFFFFF",
  primaryMuted: isDark ? "#282E3B" : "#ECEFF6",

  accent: isDark ? "#C4B5F4" : "#8070C5",
  accentHover: isDark ? "#D6CAFA" : "#6F5BB2",
  accentForeground: "#FFFFFF",
  accentSoft: isDark ? "#302B45" : "#EEEAFB",

  // BACKGROUNDS
  background: isDark ? "#101218" : "#F5F6FA",
  canvas: isDark ? "#101218" : "#F7F8FC",
  backgroundSecondary: isDark ? "#191D27" : "#EEF0F6",
  backgroundTertiary: isDark ? "#202633" : "#FAFBFD",

  backgroundDark: "#101218",
  backgroundLight: "#F7F8FC",
  canvasDark: "#101218",
  canvasLight: "#F7F8FC",

  // SURFACES
  surface: isDark ? "#191D27" : "#FFFFFF",
  surfaceSecondary: isDark ? "#202633" : "#F0F2F7",
  surfaceTertiary: isDark ? "#252C39" : "#F8F9FC",
  surfaceGrouped: isDark ? "#191D27" : "#EEF0F6",
  surfaceElevated: isDark ? "#252C39" : "#FFFFFF",
  surfaceHover: isDark ? "#2C3342" : "#EDF0F7",
  surfacePressed: isDark ? "#343B49" : "#E1E6F0",
  surfaceDark: "#191D27",
  surfaceLight: "#FFFFFF",

  // TYPOGRAPHY
  text: isDark ? "#F5F6FA" : "#252938",
  mutedText: isDark ? "#B0B6C5" : "#697386",
  foreground: isDark ? "#F5F6FA" : "#252938",
  foregroundDark: "#F5F6FA",
  foregroundLight: "#252938",
  textPrimary: isDark ? "#F5F6FA" : "#252938",
  textSecondary: isDark ? "#B0B6C5" : "#626B7D",
  textTertiary: isDark ? "#9299AA" : "#818A9B",
  textMuted: isDark ? "#B0B6C5" : "#697386",
  textDisabled: isDark ? "#666E80" : "#A6ADBB",
  textInverse: isDark ? "#252938" : "#FFFFFF",

  // CARDS
  card: isDark ? "#191D27" : "#FFFFFF",
  cardBackground: isDark ? "#191D27" : "#FFFFFF",
  cardDark: "#191D27",
  cardLight: "#FFFFFF",
  cardForeground: isDark ? "#F5F6FA" : "#252938",
  cardBorder: isDark ? "#343B49" : "#E5E8F0",
  cardBorderDark: "#343B49",
  cardBorderLight: "#E5E8F0",
  cardHover: isDark ? "#202633" : "#FAFBFE",
  cardShell: isDark ? "#202633" : "#EEF0F6",
  cardShellBorder: isDark ? "#343B49" : "#E1E5EF",

  // BORDERS
  border: isDark ? "#343B49" : "#E1E5EF",
  borderDark: "#343B49",
  borderLight: isDark ? "#292F3B" : "#EBEDF3",
  borderStrong: isDark ? "#515B70" : "#C8CFDD",
  divider: isDark ? "#292F3B" : "#E7EAF1",
  focusBorder: isDark ? "#C4B5F4" : "#8070C5",

  // INPUTS
  input: isDark ? "#202633" : "#FAFBFD",
  inputBackground: isDark ? "#202633" : "#FAFBFD",
  inputForeground: isDark ? "#F5F6FA" : "#252938",
  inputPlaceholder: isDark ? "#9299AA" : "#858EA0",
  inputBorder: isDark ? "#3A4252" : "#DDE2EB",
  inputBorderFocus: isDark ? "#C4B5F4" : "#8070C5",
  inputDisabled: isDark ? "#191D27" : "#EEF0F6",
  inputDisabledText: isDark ? "#666E80" : "#9299AA",

  // BUTTONS
  buttonPrimary: isDark ? "#E7E9F2" : "#59627C",
  buttonPrimaryHover: isDark ? "#F5F6FA" : "#454E66",
  buttonPrimaryPressed: isDark ? "#CDD2E0" : "#343B50",
  buttonPrimaryForeground: isDark ? "#252938" : "#FFFFFF",

  buttonSecondary: isDark ? "#2C3342" : "#E9ECF3",
  buttonSecondaryHover: isDark ? "#343B49" : "#DDE2EB",
  buttonSecondaryPressed: isDark ? "#414B5D" : "#D0D7E4",
  buttonSecondaryForeground: isDark ? "#F5F6FA" : "#444B61",

  buttonGhost: "transparent",
  buttonGhostHover: isDark
    ? "rgba(255,255,255,0.08)"
    : "rgba(68,75,97,0.06)",
  buttonGhostPressed: isDark
    ? "rgba(255,255,255,0.12)"
    : "rgba(68,75,97,0.10)",
  buttonGhostForeground: isDark ? "#F5F6FA" : "#444B61",

  buttonDisabled: isDark ? "#292F3B" : "#E9ECF3",
  buttonDisabledForeground: isDark ? "#666E80" : "#A6ADBB",

  // STATUS
  launch: "#D97742",
  launchForeground: "#FFFFFF",
  launchSoft: isDark ? "#462D27" : "#FBE9DF",

  success: isDark ? "#62D69A" : "#269B69",
  successHover: isDark ? "#8BE6B5" : "#1C8057",
  successForeground: "#FFFFFF",
  successSoft: isDark ? "#203C32" : "#E1F7EA",

  warning: isDark ? "#F2BE68" : "#C58A32",
  warningHover: isDark ? "#FFD28A" : "#A86D1E",
  warningForeground: "#FFFFFF",
  warningSoft: isDark ? "#443724" : "#FAEED8",

  destructive: isDark ? "#F17B83" : "#D85C65",
  destructiveHover: isDark ? "#F69AA0" : "#C44550",
  destructivePressed: isDark ? "#D65C68" : "#A83240",
  destructiveForeground: "#FFFFFF",
  destructiveSoft: isDark ? "#45272F" : "#FCE7E9",

  info: isDark ? "#86BDF0" : "#3988D8",
  infoHover: isDark ? "#A8D2F8" : "#286FB9",
  infoForeground: "#FFFFFF",
  infoSoft: isDark ? "#233B52" : "#E3F0FC",

  muted: isDark ? "#202633" : "#EEF0F6",
  mutedHover: isDark ? "#2C3342" : "#E1E6F0",
  mutedForeground: isDark ? "#B0B6C5" : "#697386",

  secondary: isDark ? "#202633" : "#EEF0F6",
  secondaryHover: isDark ? "#2C3342" : "#E1E6F0",
  secondaryForeground: isDark ? "#F5F6FA" : "#444B61",

  // LINKS & TABS
  link: isDark ? "#C4B5F4" : "#7161B8",
  linkHover: isDark ? "#E0D8FC" : "#57499A",
  linkVisited: isDark ? "#B7A5E8" : "#8065A9",

  tabBackground: isDark ? "#191D27" : "#FFFFFF",
  tabActive: isDark ? "#E7E9F2" : "#444B61",
  tabActiveBackground: isDark ? "#343044" : "#EEEAFB",
  tabInactive: isDark ? "#A0A8B9" : "#7A8394",
  tabBorder: isDark ? "#343B49" : "#E5E8F0",

  // NAVIGATION
  navigationBackground: isDark ? "#191D27" : "#FFFFFF",
  navigationBorder: isDark ? "#343B49" : "#E5E8F0",
  navigationActive: isDark ? "#E7E9F2" : "#444B61",
  navigationInactive: isDark ? "#A0A8B9" : "#7A8394",

  badgePrimary: isDark ? "#343044" : "#EEEAFB",
  badgePrimaryText: isDark ? "#D6CAFA" : "#7161B8",

  badgeSuccess: isDark ? "#203C32" : "#E1F7EA",
  badgeSuccessText: isDark ? "#8BE6B5" : "#218357",

  badgeWarning: isDark ? "#443724" : "#FAEED8",
  badgeWarningText: isDark ? "#FFD28A" : "#9A671E",

  badgeDanger: isDark ? "#45272F" : "#FCE7E9",
  badgeDangerText: isDark ? "#F69AA0" : "#BE414D",

  badgeNeutral: isDark ? "#2C3342" : "#E9ECF3",
  badgeNeutralText: isDark ? "#B0B6C5" : "#626B7D",

  // MODALS & OVERLAYS
  overlay: isDark
    ? "rgba(5,8,15,0.75)"
    : "rgba(37,41,56,0.30)",
  modalBackground: isDark ? "#202633" : "#FFFFFF",
  modalBorder: isDark ? "#343B49" : "#E5E8F0",
  modalTitle: isDark ? "#F5F6FA" : "#252938",
  modalDescription: isDark ? "#B0B6C5" : "#697386",

  skeleton: isDark ? "#292F3B" : "#E9ECF3",
  skeletonHighlight: isDark
    ? "rgba(255,255,255,0.09)"
    : "rgba(255,255,255,0.85)",

  // ICONS
  iconPrimary: isDark ? "#F5F6FA" : "#444B61",
  iconSecondary: isDark ? "#B0B6C5" : "#697386",
  iconMuted: isDark ? "#9299AA" : "#8790A2",
  iconActive: isDark ? "#C4B5F4" : "#8070C5",
  iconSuccess: isDark ? "#62D69A" : "#269B69",
  iconWarning: isDark ? "#F2BE68" : "#C58A32",
  iconDanger: isDark ? "#F17B83" : "#D85C65",
  iconInfo: isDark ? "#86BDF0" : "#3988D8",

  online: isDark ? "#62D69A" : "#269B69",
  offline: isDark ? "#9299AA" : "#8790A2",
  busy: isDark ? "#F2BE68" : "#C58A32",
  error: isDark ? "#F17B83" : "#D85C65",

  selection: isDark ? "#514477" : "#E4DDF8",
  ripple: isDark
    ? "rgba(255,255,255,0.08)"
    : "rgba(68,75,97,0.06)",
  shadow: "transparent",
  transparent: "transparent",

  // PRODUCT ACCENTS
  products: {
    whatsapp: "#25D366",
    whatsappDark: "#075E54",
    whatsappSoft: isDark ? "#203C32" : "#E1F7EA",

    telegram: "#229ED9",
    telegramDark: "#0088CC",
    telegramSoft: isDark ? "#233B52" : "#DFF1FB",

    voice: "#9367D8",
    voiceDark: "#7044B5",
    voiceHeader: isDark ? "#302747" : "#7654B5",
    voiceBanner: isDark ? "#211B30" : "#594080",
    voiceCard: isDark ? "#252633" : "#FFFFFF",
    voiceSoft: isDark ? "#302747" : "#EEE6FA",
    voiceMuted: isDark ? "#30283D" : "#F5F0FC",
    voiceAccent: "#9367D8",
    voiceBorder: isDark ? "#514477" : "#E5DDF5",

    social: "#E66B91",
    socialDark: "#BD4771",
    socialSoft: isDark ? "#442938" : "#FBE5ED",

    crm: "#D99A35",
    crmDark: "#A96E20",
    crmSoft: isDark ? "#443724" : "#FAEED8",
  },

  // INBOX
  inbox: {
    pageBg: isDark ? "#101218" : "#F7F8FC",
    rowBg: isDark ? "#191D27" : "#FFFFFF",
    rowPressedBg: isDark ? "#302B45" : "#F0ECFC",
    rowSelectedBg: isDark ? "#343044" : "#EAE5FA",
    divider: isDark ? "#292F3B" : "#E7EAF1",
    unreadName: isDark ? "#F5F6FA" : "#252938",
    readName: isDark ? "#D9DDE8" : "#444B61",
    unreadPreview: isDark ? "#D9DDE8" : "#444B61",
    readPreview: isDark ? "#A0A8B9" : "#697386",
    timestamp: isDark ? "#A0A8B9" : "#697386",

    purplePrimary: isDark ? "#B7A5F0" : "#8070C5",
    purplePrimaryText: "#FFFFFF",
    unreadBadgeBg: isDark ? "#7058B5" : "#8070C5",
    unreadBadgeText: "#FFFFFF",

    chipActiveBg: isDark ? "#514477" : "#E4DDF8",
    chipActiveText: isDark ? "#E0D8FC" : "#5E4A9A",
    chipActiveCountBg: isDark ? "#7058B5" : "#DCD3F5",

    chipInactiveBg: isDark ? "#202633" : "#F0F2F7",
    chipInactiveText: isDark ? "#B0B6C5" : "#626B7D",
    chipInactiveBorder: isDark ? "#343B49" : "#E1E5EF",
    chipInactiveCountBg: isDark ? "#343B49" : "#E5E8F0",
    chipInactiveCountText: isDark ? "#B0B6C5" : "#626B7D",

    sectionHeaderBg: isDark ? "#191D27" : "#FFFFFF",
    sectionHeaderText: isDark ? "#A0A8B9" : "#626B7D",
    aiTagBg: isDark ? "#302B45" : "#EEEAFB",
    aiTagText: isDark ? "#D6CAFA" : "#7161B8",
    unassignedText: isDark ? "#A0A8B9" : "#697386",

    swipeAssignBg: "#8070C5",
    swipeArchiveBg: isDark ? "#3A4252" : "#697386",
    swipeActionText: "#FFFFFF",

    searchBg: isDark ? "#202633" : "#FAFBFD",
    searchBorder: isDark ? "#343B49" : "#DDE2EB",
    fadeBg: isDark ? "#101218" : "#F7F8FC",
  },

  // TOOLS
  tools: {
    pageBg: isDark ? "#101218" : "#F5F6FA",
    cardBg: isDark ? "#191D27" : "#FFFFFF",
    cardPressedBg: isDark ? "#302B45" : "#F0ECFC",
    cardBorder: isDark ? "#343B49" : "#E5E8F0",

    featuredBg: isDark ? "#252633" : "#F4F0FC",
    featuredBorder: isDark ? "#514477" : "#E5DDF5",

    searchBg: isDark ? "#202633" : "#FFFFFF",
    searchBorder: isDark ? "#343B49" : "#DDE2EB",

    chipActiveBg: isDark ? "#7058B5" : "#8070C5",
    chipActiveText: "#FFFFFF",
    chipInactiveBg: isDark ? "#202633" : "#FFFFFF",
    chipInactiveText: isDark ? "#B0B6C5" : "#626B7D",
    chipInactiveBorder: isDark ? "#343B49" : "#E1E5EF",

    sectionTitle: isDark ? "#F5F6FA" : "#252938",
    highlightBg: isDark ? "#514477" : "#E4DDF8",
    highlightText: isDark ? "#E0D8FC" : "#5E4A9A",

    badge: {
      free: {
        bg: isDark ? "#203C32" : "#E1F7EA",
        text: isDark ? "#8BE6B5" : "#218357",
      },
      pro: {
        bg: isDark ? "#302B45" : "#EEE6FA",
        text: isDark ? "#D6CAFA" : "#7044B5",
      },
      new: {
        bg: isDark ? "#233B52" : "#DFF1FB",
        text: isDark ? "#A8D2F8" : "#286FB9",
      },
      popular: {
        bg: isDark ? "#443724" : "#FAEED8",
        text: isDark ? "#FFD28A" : "#9A671E",
      },
    },
  },
});

export type AppColors = ReturnType<typeof getColors>;
export type ThemeColors = AppColors;
export const colors = getColors(false);
