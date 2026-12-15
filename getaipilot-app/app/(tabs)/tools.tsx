import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { ComponentProps, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Calendar03Icon,
  Cancel01Icon,
  File01Icon,
  Folder01Icon,
  Link01Icon,
  PaintBrush01Icon,
  QrCode01Icon,
  Rocket01Icon,
  Search01Icon,
  SmartPhone01Icon,
  TelegramIcon,
  WhatsappIcon,
} from "@/constants/icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { useTheme, getColors } from "../../src/theme";
import { AppScreen } from "../../src/components/AppScreen";
import { AppTopBar } from "../../src/components/AppTopBar";
import { ToolCard } from "../../src/components/ToolCard";
import { ChannelBadgeId } from "../../src/components/ChannelBadge";
import { FeatureIconName } from "../../src/features/icons/featureIconManifest";
import { ToolsGridSkeleton } from "../../src/components/skeletonScreen/ToolsSkeletonScreen";
import { useChatbotScroll } from "../../src/components/chatbot";
import { usePlatformSubscription } from "../../src/hooks/usePlatformSubscription";
import { useReducedMotion } from "../../src/hooks/useReducedMotion";
import { soundService } from "../../src/services/soundFeedbackService";
import {
  openAuthenticatedTemplate,
  openAuthenticatedWebApp,
} from "../../src/lib/template-deep-link";
import { ToolBadgeVariant } from "../../src/features/tools/components/Badge";
import { CategoryChips } from "../../src/features/tools/components/CategoryChips";
import {
  RecentRow,
  RecentToolSummary,
} from "../../src/features/tools/components/RecentRow";
import { UpgradeSheetModal } from "../../src/features/tools/components/UpgradeSheetModal";
import { HOME_RADIUS } from '@/theme';

const RECENT_TOOLS_KEY = "tools_recent_history";

interface ToolItem {
  id: string;
  title: string;
  category: "Templates" | "Messaging" | "Utilities";
  description: string;
  featuredDescription?: string;
  featured?: boolean;
  icon: ComponentProps<typeof HugeiconsIcon>["icon"];
  featureIcon?: FeatureIconName;
  channelBadge?: ChannelBadgeId;
  image: any;
  iconColorLight: string;
  iconColorDark: string;
  badge: ToolBadgeVariant;
  route: string;
  builder?: {
    targetTool:
      | "landing-templates"
      | "bio-builder"
      | "bio-dashboard"
      | "web-app"
      | "telegram-conversions";
    templateId?: string;
  };
}

const ALL_TOOLS: ToolItem[] = [
  {
    id: "bio-templates",
    title: "Bio Templates",
    category: "Templates",
    description: "Mobile bio site themes built for creators and brands.",
    featuredDescription:
      "Launch mobile-first bio pages with custom themes, link blocks, and real-time click tracking.",
    featured: true,
    icon: SmartPhone01Icon,
    featureIcon: "pages",
    image: require("../../assets/icons/bio-template.webp"),
    badge: "Popular",
    route: "/tools/bio-templates",
    iconColorLight: "#7C3AED",
    iconColorDark: "#A78BFA",
    builder: {
      targetTool: "bio-builder",
    },
  },
  {
    id: "landing-templates",
    title: "Landing Funnels",
    category: "Templates",
    description: "Ready-to-publish lead capture and waitlist pages.",
    featuredDescription:
      "Publish high-converting lead funnels and waitlist pages in minutes with ready-made layouts.",
    featured: true,
    icon: Rocket01Icon,
    featureIcon: "events",
    image: require("../../assets/icons/event-links.webp"),
    badge: "New",
    route: "/tools/landing-templates",
    iconColorLight: "#D97706",
    iconColorDark: "#FBBF24",
    builder: {
      targetTool: "landing-templates",
    },
  },
  {
    id: "my-designs",
    title: "My Designs",
    category: "Templates",
    description: "Edit and manage your saved bio sites and campaign pages.",
    featuredDescription: "Manage your saved bio sites and campaign pages.",
    featured: true,
    icon: PaintBrush01Icon,
    featureIcon: "designs",
    image: require("../../assets/icons/my-design.webp"),
    badge: "Free",
    route: "/tools/my-designs",
    iconColorLight: "#DB2777",
    iconColorDark: "#F472B6",
  },
  {
    id: "wa-link",
    title: "WhatsApp Link",
    category: "Messaging",
    description: "Click-to-chat WhatsApp links with prefilled text and QR.",
    icon: WhatsappIcon,
    channelBadge: "whatsapp",
    image: require("../../assets/images/products/whatsapp.webp"),
    badge: "Popular",
    route: "/tools/whatsapp-link",
    iconColorLight: "#16A34A",
    iconColorDark: "#4ADE80",
  },
  {
    id: "telegram-conversion",
    title: "Telegram Conversion",
    category: "Messaging",
    description: "Track landing clicks, verified Telegram joins, and ad ROAS.",
    icon: TelegramIcon,
    channelBadge: "telegram",
    image: require("../../assets/images/products/telegram.webp"),
    badge: "Pro",
    route: "/tools/telegram-conversion",
    iconColorLight: "#0284C7",
    iconColorDark: "#38BDF8",
  },
  {
    id: "quick-forms",
    title: "QuickForms",
    category: "Utilities",
    description: "Conversational intake funnels and consultation forms.",
    icon: File01Icon,
    featureIcon: "forms",
    image: require("../../assets/icons/quick-form.webp"),
    badge: "Free",
    route: "/tools/quick-forms",
    iconColorLight: "#0284C7",
    iconColorDark: "#38BDF8",
  },
  {
    id: "shortener",
    title: "Link Shortener",
    category: "Utilities",
    description: "Fast short URLs with custom slugs and click analytics.",
    icon: Link01Icon,
    featureIcon: "links",
    image: require("../../assets/icons/link-shortner.webp"),
    badge: "Free",
    route: "/tools/link-shortener",
    iconColorLight: "#4F46E5",
    iconColorDark: "#818CF8",
  },
  {
    id: "file-linker",
    title: "File Linker",
    category: "Utilities",
    description: "Cloud-hosted direct download links for your media files.",
    icon: Folder01Icon,
    featureIcon: "files",
    image: require("../../assets/icons/file-linker.webp"),
    badge: "Free",
    route: "/tools/file-linker",
    iconColorLight: "#EA580C",
    iconColorDark: "#FB923C",
  },
  {
    id: "qr-gen",
    title: "QR Generator",
    category: "Utilities",
    description: "Custom vector QR codes for websites, links, and Wi-Fi.",
    icon: QrCode01Icon,
    featureIcon: "qr",
    image: require("../../assets/icons/QR-code.webp"),
    badge: "Free",
    route: "/tools/qr-code",
    iconColorLight: "#0D9488",
    iconColorDark: "#2DD4BF",
  },
  {
    id: "event-links",
    title: "Event Links",
    category: "Utilities",
    description: "Shareable event pages with calendar RSVP and QR check-in.",
    icon: Calendar03Icon,
    featureIcon: "events",
    image: require("../../assets/icons/event-links.webp"),
    badge: "Free",
    route: "/tools/event-links",
    iconColorLight: "#059669",
    iconColorDark: "#34D399",
  },
];

const CATEGORIES = ["All", "Templates", "Messaging", "Utilities"];
const CATEGORY_SECTIONS: Array<ToolItem["category"]> = [
  "Messaging",
  "Templates",
  "Utilities",
];

interface AnimatedGridCardProps {
  index: number;
  widthPercent: "48.2%" | "100%";
  reducedMotion: boolean;
  children: React.ReactNode;
}

const AnimatedGridCard: React.FC<AnimatedGridCardProps> = ({
  index,
  widthPercent,
  reducedMotion,
  children,
}) => {
  const anim = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reducedMotion) {
      anim.setValue(1);
      return;
    }
    const cappedIndex = Math.min(index, 7);
    Animated.timing(anim, {
      toValue: 1,
      duration: 220,
      delay: cappedIndex * 40,
      useNativeDriver: true,
    }).start();
  }, [anim, index, reducedMotion]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  return (
    <Animated.View
      style={{
        width: widthPercent,
        opacity: anim,
        transform: [{ translateY }],
      }}
    >
      {children}
    </Animated.View>
  );
};

export default function FreeToolsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const fontScale = PixelRatio.getFontScale();
  const reducedMotion = useReducedMotion();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { onScroll: onChatbotScroll } = useChatbotScroll();
  const { isActive: hasActivePlan, isAdmin, loading: subLoading } =
    usePlatformSubscription();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [openingToolId, setOpeningToolId] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [upgradeTool, setUpgradeTool] = useState<ToolItem | null>(null);

  const hasPaidAccess = hasActivePlan || isAdmin;
  const useSingleColumn = fontScale >= 1.2 || width < 340;
  const cardWidth: "48.2%" | "100%" = useSingleColumn ? "100%" : "48.2%";
  const listBottomPadding = Math.max(insets.bottom + 24, 38) + 62 + 16;

  useEffect(() => {
    AsyncStorage.getItem(RECENT_TOOLS_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecentIds(parsed.filter((v) => typeof v === "string").slice(0, 3));
        }
      })
      .catch(() => {});
  }, []);

  const recordRecentTool = async (toolId: string) => {
    const updated = [toolId, ...recentIds.filter((id) => id !== toolId)].slice(
      0,
      3
    );
    setRecentIds(updated);
    try {
      await AsyncStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(updated));
    } catch {}
  };

  const isToolLocked = (tool: ToolItem) =>
    tool.badge === "Pro" && !hasPaidAccess;

  const handleToolPress = async (tool: ToolItem) => {
    soundService.play("pop");
    if (isToolLocked(tool)) {
      setUpgradeTool(tool);
      return;
    }
    if (openingToolId) return;

    void recordRecentTool(tool.id);

    if (!tool.builder) {
      router.push(tool.route as any);
      return;
    }

    try {
      setOpeningToolId(tool.id);
      if (tool.builder.targetTool === "web-app") {
        await openAuthenticatedWebApp();
      } else if (tool.builder.templateId) {
        await openAuthenticatedTemplate(
          tool.builder.targetTool,
          tool.builder.templateId
        );
      } else if (
        tool.builder.targetTool === "landing-templates" ||
        tool.builder.targetTool === "bio-builder" ||
        tool.builder.targetTool === "bio-dashboard" ||
        tool.builder.targetTool === "telegram-conversions"
      ) {
        await openAuthenticatedTemplate(tool.builder.targetTool, "");
      }
    } catch (error) {
      console.error(`Failed to open ${tool.id}:`, error);
    } finally {
      setOpeningToolId(null);
    }
  };

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredTools = useMemo(() => {
    return ALL_TOOLS.filter((tool) => {
      const matchesSearch =
        !trimmedQuery ||
        tool.title.toLowerCase().includes(trimmedQuery) ||
        tool.description.toLowerCase().includes(trimmedQuery) ||
        tool.category.toLowerCase().includes(trimmedQuery);
      const matchesCategory =
        selectedCategory === "All" ||
        tool.category.toLowerCase() === selectedCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [trimmedQuery, selectedCategory]);

  const recentTools: RecentToolSummary[] = useMemo(() => {
    return recentIds
      .map((id) => ALL_TOOLS.find((t) => t.id === id))
      .filter((t): t is ToolItem => Boolean(t))
      .slice(0, 3)
      .map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        badge: t.badge,
        icon: t.icon,
        accentColor: isDark ? t.iconColorDark : t.iconColorLight,
        isLocked: isToolLocked(t),
      }));
  }, [recentIds, isDark, hasPaidAccess]);

  const showCuratedSections =
    selectedCategory === "All" && trimmedQuery.length === 0;

  const featuredTools = useMemo(
    () => (showCuratedSections ? ALL_TOOLS.filter((t) => t.featured) : []),
    [showCuratedSections]
  );

  const groupedSections = useMemo(() => {
    if (!showCuratedSections) return [];
    const remaining = ALL_TOOLS.filter((t) => !t.featured);
    return CATEGORY_SECTIONS.map((category) => ({
      title: category,
      data: remaining.filter((t) => t.category === category),
    })).filter((section) => section.data.length > 0);
  }, [showCuratedSections]);

  return (
    <AppScreen safeArea={false} backgroundColor={colors.tools.pageBg}>
      <AppTopBar showBack={false} showPlanBadge={true} />

      <ScrollView
        style={{ flex: 1, backgroundColor: colors.tools.pageBg }}
        contentContainerStyle={{ paddingBottom: listBottomPadding }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScroll={onChatbotScroll}
        scrollEventThrottle={16}
      >
        {/* Title & Subtitle */}
        <View style={styles.titleBlock}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.screenTitle, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.3}
            >
              Create something
            </Text>
            <Text
              style={[styles.countText, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.3}
            >
              {filteredTools.length}{" "}
              {filteredTools.length === 1 ? "tool" : "tools"}
            </Text>
          </View>
          <Text
            style={[styles.screenSubtitle, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={1.3}
          >
            Simple high-impact utilities and builders for your next idea.
          </Text>
        </View>

        {/* Search Bar (44px) */}
        <View style={styles.searchWrapper}>
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: colors.tools.searchBg,
                borderColor: colors.tools.searchBorder,
              },
            ]}
          >
            <HugeiconsIcon
              icon={Search01Icon}
              size={18}
              color={colors.textSecondary}
              strokeWidth={1.8}
            />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search tools, templates, utilities..."
              placeholderTextColor={colors.inputPlaceholder}
              style={[styles.searchInput, { color: colors.textPrimary }]}
              returnKeyType="search"
              clearButtonMode="never"
              maxFontSizeMultiplier={1.3}
              accessibilityLabel="Search tools"
            />
            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => {
                  soundService.play("click");
                  setSearchQuery("");
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                style={[
                  styles.clearBtn,
                  { backgroundColor: colors.tools.chipInactiveBg },
                ]}
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={14}
                  color={colors.textSecondary}
                  strokeWidth={2}
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* Category Chips */}
        <CategoryChips
          categories={CATEGORIES}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {subLoading ? (
          <ToolsGridSkeleton />
        ) : (
          <>
            {/* Recently Used Row (max 3, shown only when history exists) */}
            {showCuratedSections && (
              <RecentRow
                items={recentTools}
                onPressItem={(id) => {
                  const found = ALL_TOOLS.find((t) => t.id === id);
                  if (found) void handleToolPress(found);
                }}
              />
            )}

            {showCuratedSections ? (
              <View style={styles.gridPadding}>
                {/* Featured Side-by-Side Cards */}
                {featuredTools.length > 0 && (
                  <View style={styles.sectionBlock}>
                    <Text
                      style={[
                        styles.sectionHeader,
                        { color: colors.tools.sectionTitle },
                      ]}
                      maxFontSizeMultiplier={1.3}
                      accessibilityRole="header"
                    >
                      Featured
                    </Text>
                    <View style={styles.grid}>
                      {featuredTools.map((tool, index) => (
                        <AnimatedGridCard
                          key={tool.id}
                          index={index}
                          widthPercent={cardWidth}
                          reducedMotion={reducedMotion}
                        >
                          <ToolCard
                            title={tool.title}
                            description={tool.description}
                            icon={tool.icon}
                            featureIcon={tool.featureIcon}
                            channelBadge={tool.channelBadge}
                            iconColor={
                              isDark ? tool.iconColorDark : tool.iconColorLight
                            }
                            badge={tool.badge}
                            isLocked={isToolLocked(tool)}
                            searchQuery={searchQuery}
                            onPress={() => void handleToolPress(tool)}
                          />
                        </AnimatedGridCard>
                      ))}
                    </View>
                  </View>
                )}

                {/* Category-Grouped Sections */}
                {groupedSections.map((section) => (
                  <View key={section.title} style={styles.sectionBlock}>
                    <Text
                      style={[
                        styles.sectionHeader,
                        { color: colors.tools.sectionTitle },
                      ]}
                      maxFontSizeMultiplier={1.3}
                      accessibilityRole="header"
                    >
                      {section.title}
                    </Text>
                    <View style={styles.grid}>
                      {section.data.map((tool, index) => (
                        <AnimatedGridCard
                          key={tool.id}
                          index={index}
                          widthPercent={cardWidth}
                          reducedMotion={reducedMotion}
                        >
                          <ToolCard
                            title={tool.title}
                            description={tool.description}
                            icon={tool.icon}
                            featureIcon={tool.featureIcon}
                            channelBadge={tool.channelBadge}
                            iconColor={
                              isDark ? tool.iconColorDark : tool.iconColorLight
                            }
                            badge={tool.badge}
                            isLocked={isToolLocked(tool)}
                            searchQuery={searchQuery}
                            onPress={() => void handleToolPress(tool)}
                          />
                        </AnimatedGridCard>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            ) : filteredTools.length > 0 ? (
              <View style={styles.gridPadding}>
                <View style={styles.grid}>
                  {filteredTools.map((tool, index) => (
                    <AnimatedGridCard
                      key={tool.id}
                      index={index}
                      widthPercent={cardWidth}
                      reducedMotion={reducedMotion}
                    >
                      <ToolCard
                        title={tool.title}
                        description={tool.description}
                        icon={tool.icon}
                        iconColor={
                          isDark ? tool.iconColorDark : tool.iconColorLight
                        }
                        badge={tool.badge}
                        isLocked={isToolLocked(tool)}
                        searchQuery={searchQuery}
                        onPress={() => void handleToolPress(tool)}
                      />
                    </AnimatedGridCard>
                  ))}
                </View>
              </View>
            ) : (
              /* Empty State */
              <View style={styles.gridPadding}>
                <View
                  style={[
                    styles.emptyCard,
                    {
                      backgroundColor: colors.tools.cardBg,
                      borderColor: colors.tools.cardBorder,
                    },
                  ]}
                >
                  <HugeiconsIcon
                    icon={Search01Icon}
                    size={28}
                    color={colors.tools.chipActiveBg}
                    strokeWidth={1.8}
                  />
                  <Text
                    style={[styles.emptyTitle, { color: colors.textPrimary }]}
                    maxFontSizeMultiplier={1.3}
                  >
                    No tools found
                  </Text>
                  <Text
                    style={[
                      styles.emptySubtitle,
                      { color: colors.textSecondary },
                    ]}
                    maxFontSizeMultiplier={1.3}
                  >
                    {trimmedQuery
                      ? `No tools match "${searchQuery.trim()}".`
                      : `No tools available in ${selectedCategory}.`}
                  </Text>
                  <Pressable
                    onPress={() => {
                      soundService.play("click");
                      setSearchQuery("");
                      setSelectedCategory("All");
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Clear filters"
                    style={({ pressed }) => [
                      styles.clearFiltersBtn,
                      {
                        backgroundColor: colors.tools.chipActiveBg,
                        opacity: pressed ? 0.9 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.clearFiltersText,
                        { color: colors.tools.chipActiveText },
                      ]}
                      maxFontSizeMultiplier={1.3}
                    >
                      Clear filters
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <UpgradeSheetModal
        visible={Boolean(upgradeTool)}
        toolTitle={upgradeTool?.title}
        onClose={() => setUpgradeTool(null)}
        onUpgrade={() => {
          setUpgradeTool(null);
          router.push("/account/plans" as any);
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  titleBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
    marginBottom: 14,
    gap: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  screenTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  countText: {
    fontSize: 13,
    fontWeight: "600",
  },
  screenSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
  },
  searchWrapper: {
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    height: 44,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    paddingVertical: 0,
  },
  clearBtn: {
    minWidth: 32,
    minHeight: 32,
    borderRadius: HOME_RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  gridPadding: {
    paddingHorizontal: 16,
  },
  sectionBlock: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.3,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 44,
    paddingHorizontal: 24,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    marginTop: 4,
    gap: 10,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: HOME_RADIUS.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    maxWidth: 260,
  },
  clearFiltersBtn: {
    marginTop: 6,
    minHeight: 44,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.card,
    alignItems: "center",
    justifyContent: "center",
  },
  clearFiltersText: {
    fontSize: 13,
    fontWeight: "700",
  },
});
