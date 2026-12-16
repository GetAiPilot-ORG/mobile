import { HomeSkeleton } from "@/components/skeletonScreen/HomeSkeletonScreen";
import { NetworkStatusScreen } from "@/components/StatusScreen";
import { getColors, useTheme } from "@/theme";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { CrownIcon } from "@/constants/icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "@/utils/haptics";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChatbotScroll } from "../../src/components/chatbot";
import { AppScreen } from "../../src/components/AppScreen";
import { AppTopBar } from "../../src/components/AppTopBar";
import { TopAiSearchBar } from "../../src/components/home/TopAiSearchBar";
import { ModernHeroBanner } from "../../src/components/home/ModernHeroBanner";
import {
  FreeToolsTopSection,
  filterFreeToolsByQuery,
} from "../../src/components/home/FreeToolsTopSection";
import {
  ProductBentoGrid,
  filterProductsByQuery,
} from "../../src/components/home/ProductBentoGrid";
import { HomeSecurityAndInviteCards } from "../../src/components/home/HomeSecurityAndInviteCards";
import { DashboardVideoCard } from "../../src/components/home/DashboardVideoCard";
import {
  AiDashboardSearchResult,
  DASHBOARD_SECTION_KEYWORDS,
  fetchAiDashboardSearch,
  scoreDashboardItem,
} from "../../src/components/home/dashboardSearch";
import { useAuth } from "../../src/contexts/AuthContext";
import { useNetwork } from "../../src/contexts/NetworkContext";
import { useNotifications } from "../../src/contexts/NotificationContext";
import { isExpoGo } from "../../src/services/notificationService";
import { apiClient } from "../../src/core/api/client";
import { usePlatformSubscription } from "../../src/hooks/usePlatformSubscription";
import { HOME_SPACING, HOME_RADIUS, getPlatformCardShadow } from "@/theme/homeTokens";
import { useAuthStore } from "../../src/core/store/authStore";

interface LoginDevice {
  sessionId: string;
  platform: "ios" | "android" | "web";
  deviceName: string;
  osVersion: string | null;
  lastSeenAt: string;
  isOnline: boolean;
  isCurrent: boolean;
}

interface DeviceSessionsResponse {
  activeDeviceCount: number;
  devices: LoginDevice[];
}

export default function HomeScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const color = getColors(isDark);
  const insets = useSafeAreaInsets();
  const chatbotScroll = useChatbotScroll();
  const [searchQuery, setSearchQuery] = useState("");
  const [aiResult, setAiResult] = useState<AiDashboardSearchResult | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const aiAbortRef = useRef<AbortController | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  const bottomScrollPadding = Math.max(insets.bottom + 24, 38) + 76 + HOME_SPACING.md;

  const { user } = useAuth();
  const {
    hasTelegram,
    hasWhatsApp,
    hasVoice,
    hasCRM,
    hasSocial,
    refresh: refreshSub,
  } = usePlatformSubscription();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { isOnline, networkChecked, refresh, isChecking } = useNetwork();
  const { expoPushToken, requestPermissions } = useNotifications();

  const authStatus = useAuthStore((s) => s.authStatus);
  const onboardingCompleted = useAuthStore((s) => s.onboardingCompleted);

  useFocusEffect(
    useCallback(() => {
      if (authStatus === 'unauthenticated') {
        router.replace('/(auth)/login' as any);
      } else if (authStatus === 'authenticated' && onboardingCompleted === false) {
        router.replace('/onboarding' as any);
      }
    }, [authStatus, onboardingCompleted])
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;
    (async () => {
      try {
        const token = expoPushToken || null;
        console.log(
          '[HomeScreen] Push Token:',
          token
            ? 'Active'
            : isExpoGo
              ? 'Disabled in Expo Go (Active in Release Builds)'
              : 'Unregistered'
        );
      } catch (err) {
        console.log('[HomeScreen] Push token notice:', err);
      }
    })();
  }, [expoPushToken]);

  const {
    data: deviceSessions,
    isLoading: isLoadingDevices,
    refetch: refetchDeviceSessions,
  } = useQuery<DeviceSessionsResponse>({
    queryKey: ["auth-device-sessions", user?.id],
    queryFn: async () => {
      try {
        return await apiClient.get<DeviceSessionsResponse>(
          "/mobile/v1/auth/device-sessions",
        );
      } catch {
        return {
          activeDeviceCount: 1,
          devices: [
            {
              sessionId: "current",
              platform:
                Platform.OS === "web"
                  ? "web"
                  : Platform.OS === "ios"
                    ? "ios"
                    : "android",
              deviceName:
                Platform.OS === "web"
                  ? "Web Browser"
                  : Platform.OS === "ios"
                    ? "iOS Device"
                    : "Android Device",
              osVersion: null,
              lastSeenAt: new Date().toISOString(),
              isOnline: true,
              isCurrent: true,
            },
          ],
        };
      }
    },
    enabled: !!user?.id,
    staleTime: 15_000,
  });

  const onRefresh = async () => {
    setIsRefreshing(true);
    triggerHaptic();
    refreshSub();
    await refetchDeviceSessions();
    setIsRefreshing(false);
  };

  const prevOnlineRef = useRef(isOnline);
  useEffect(() => {
    if (!prevOnlineRef.current && isOnline) {
      refetchDeviceSessions();
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, refetchDeviceSessions]);

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== "web") Haptics.impactAsync(style).catch(() => { });
  };

  const open = (route: string) => {
    triggerHaptic();
    router.push(route as any);
  };

  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  const activeAiResult =
    aiResult && aiResult.query.trim().toLowerCase() === trimmedQuery.toLowerCase()
      ? aiResult
      : null;

  const runAiSearchNow = useCallback(
    async (rawText: string) => {
      const q = rawText.trim();
      if (q.length < 2 || !isOnline || !user?.id) {
        setIsAiLoading(false);
        return;
      }

      aiAbortRef.current?.abort();
      const controller = new AbortController();
      aiAbortRef.current = controller;
      setIsAiLoading(true);

      const res = await fetchAiDashboardSearch(q, controller.signal);
      if (controller.signal.aborted) return;

      setIsAiLoading(false);
      if (res) {
        setAiResult(res);
      }
    },
    [isOnline, user?.id]
  );

  useEffect(() => {
    if (trimmedQuery.length < 2 || !isOnline || !user?.id) {
      aiAbortRef.current?.abort();
      setIsAiLoading(false);
      if (!trimmedQuery) setAiResult(null);
      return;
    }

    if (
      aiResult &&
      aiResult.query.trim().toLowerCase() === trimmedQuery.toLowerCase()
    ) {
      return;
    }

    const timer = setTimeout(() => {
      runAiSearchNow(trimmedQuery);
    }, 450);

    return () => {
      clearTimeout(timer);
    };
  }, [trimmedQuery, isOnline, user?.id, aiResult, runAiSearchNow]);

  useEffect(() => {
    return () => {
      aiAbortRef.current?.abort();
    };
  }, []);

  const matchedTools = useMemo(
    () => filterFreeToolsByQuery(searchQuery, activeAiResult?.toolIds),
    [searchQuery, activeAiResult]
  );
  const matchedProducts = useMemo(
    () => filterProductsByQuery(searchQuery, activeAiResult?.productIds),
    [searchQuery, activeAiResult]
  );

  const aiSections = activeAiResult?.sections ?? [];
  const showHero =
    !isSearching ||
    aiSections.includes("hero") ||
    scoreDashboardItem(
      {
        title: "AI Automation Hub Explore tools",
        keywords: DASHBOARD_SECTION_KEYWORDS.hero,
      },
      trimmedQuery
    ) > 0;
  const showVideo =
    !isSearching ||
    aiSections.includes("video") ||
    scoreDashboardItem(
      {
        title: "What is GetAiPilot video demo tutorial",
        keywords: DASHBOARD_SECTION_KEYWORDS.video,
      },
      trimmedQuery
    ) > 0;
  const showUpgrade =
    !isSearching ||
    aiSections.includes("upgrade") ||
    scoreDashboardItem(
      {
        title: "Upgrade your plan Unlock more limits pricing",
        keywords: DASHBOARD_SECTION_KEYWORDS.upgrade,
      },
      trimmedQuery
    ) > 0;
  const showSecurityInvite =
    !isSearching ||
    aiSections.includes("securityAndInvite") ||
    scoreDashboardItem(
      {
        title: "256-bit AES Security Invite Friends 100 earn",
        keywords: DASHBOARD_SECTION_KEYWORDS.securityAndInvite,
      },
      trimmedQuery
    ) > 0;

  const hasAnyDashboardMatch =
    matchedTools.length > 0 ||
    matchedProducts.length > 0 ||
    showHero ||
    showVideo ||
    showUpgrade ||
    showSecurityInvite;

  const matchedCountText = isSearching
    ? `${matchedProducts.length} product${matchedProducts.length === 1 ? "" : "s"} & ${matchedTools.length} tool${matchedTools.length === 1 ? "" : "s"} for "${trimmedQuery}"`
    : undefined;

  if (!networkChecked) {
    return (
      <AppScreen safeArea={false}>
        <HomeSkeleton />
      </AppScreen>
    );
  }

  if (!isOnline) {
    return <NetworkStatusScreen onRetry={refresh} isChecking={isChecking} />;
  }

  const handleHomeScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrolled = e.nativeEvent.contentOffset.y > 6;
    if (scrolled !== isScrolled) setIsScrolled(scrolled);
    chatbotScroll.onScroll(e);
  };

  return (
    <AppScreen safeArea={false} backgroundColor={color.background}>
      {/* Pinned Top Bar with Core Plan chip, Settings Gear, and Bell */}
      <AppTopBar showPlanBadge showSettingsIcon isScrolled={isScrolled} />
      <ScrollView
        style={{ flex: 1, backgroundColor: color.background }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 0,
          paddingTop: HOME_SPACING.sm,
          paddingBottom: bottomScrollPadding,
        }}
        onScroll={handleHomeScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={color.accent} />}
        showsVerticalScrollIndicator={false}
      >
        {/* 0. Top AI Business Search */}
        <TopAiSearchBar
          isDark={isDark}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={() => {
            aiAbortRef.current?.abort();
            setIsAiLoading(false);
            setAiResult(null);
            setSearchQuery("");
          }}
          onSubmitSearch={runAiSearchNow}
          isAiLoading={isAiLoading}
          isAiActive={Boolean(activeAiResult)}
          aiSummary={activeAiResult?.summary}
          aiSuggestions={activeAiResult?.suggestions}
          matchedCountText={matchedCountText}
        />

        {/* 1. Animated Hero Banner at Top */}
        {showHero ? (
          <ModernHeroBanner
            isDark={isDark}
            onExplorePress={() => open("/(tabs)/tools")}
          />
        ) : null}

        {/* 2. What is GetAiPilot? Video Section */}
        {showVideo ? <DashboardVideoCard isDark={isDark} /> : null}

        {/* 3. Your Recommended Starting Path (Free Tools) */}
        <FreeToolsTopSection
          isDark={isDark}
          onOpen={open}
          searchQuery={searchQuery}
          aiToolIds={activeAiResult?.toolIds}
        />

        {/* 3. Full-Width Goal-Based Business Cards */}
        <View style={{ paddingHorizontal: HOME_SPACING.md }}>
          <ProductBentoGrid
            isDark={isDark}
            onOpen={open}
            title="Explore Your Business Tools"
            searchQuery={searchQuery}
            aiProductIds={activeAiResult?.productIds}
            aiReasons={activeAiResult?.reasons}
            activeSubscriptions={{
              whatsapp: hasWhatsApp,
              telegram: hasTelegram,
              voice: hasVoice,
              crm: hasCRM,
              social: hasSocial,
            }}
          />
        </View>

        {/* Empty state if search matches no dashboard components */}
        {isSearching && !hasAnyDashboardMatch ? (
          <View
            style={[
              {
                backgroundColor: color.card,
                borderRadius: HOME_RADIUS.large,
                padding: HOME_SPACING.lg,
                marginHorizontal: HOME_SPACING.md,
                marginBottom: HOME_SPACING.lg,
                alignItems: "center",
                gap: HOME_SPACING.sm,
              },
              getPlatformCardShadow(isDark, "sm"),
            ]}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: color.textPrimary,
                textAlign: "center",
              }}
            >
              No matching tools or products for "{trimmedQuery}"
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: color.textSecondary,
                textAlign: "center",
                lineHeight: 18,
              }}
            >
              Try searching by business type or goal:
            </Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 8,
                marginTop: 4,
              }}
            >
              {["Clinic", "Restaurant", "Real Estate", "Online Store", "Agency", "Coaching"].map(
                (label) => (
                  <Pressable
                    key={label}
                    onPress={() => {
                      triggerHaptic();
                      setSearchQuery(label.toLowerCase());
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: HOME_RADIUS.pill,
                      backgroundColor: color.surfaceSecondary,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: color.textPrimary,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                )
              )}
            </View>
            <Pressable
              onPress={() => {
                triggerHaptic();
                setSearchQuery("");
              }}
              style={{
                marginTop: 4,
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: HOME_RADIUS.pill,
                backgroundColor: color.buttonPrimary,
              }}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: "700",
                  color: color.buttonPrimaryForeground,
                }}
              >
                Show all dashboard
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* 4. Plan Upgrade Banner */}
        {showUpgrade ? (
          <Pressable
            cssInterop={false}
            onPress={() => open("/account/plans")}
            accessibilityRole="button"
            accessibilityLabel="Upgrade your plan. Unlock more limits."
            style={({ pressed }) => [
              {
                backgroundColor: color.card,
                borderRadius: HOME_RADIUS.card,
                borderWidth: 0,
                padding: HOME_SPACING.md,
                position: "relative",
                overflow: "hidden",
                marginHorizontal: HOME_SPACING.md,
                marginBottom: HOME_SPACING.lg,
              },
              getPlatformCardShadow(isDark, "sm"),
              pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
            ]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: HOME_SPACING.sm }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: HOME_RADIUS.button,
                  backgroundColor: isDark ? "rgba(139, 92, 246, 0.16)" : color.accentSoft,
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <HugeiconsIcon
                  icon={CrownIcon}
                  size={22}
                  color={color.accent}
                  strokeWidth={2}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  numberOfLines={2}
                  style={{ fontSize: 17, lineHeight: 22, fontWeight: "800", letterSpacing: -0.3, color: color.textPrimary }}
                >
                  Upgrade your plan
                </Text>
                <Text
                  numberOfLines={2}
                  style={{ fontSize: 12.5, lineHeight: 17, color: color.textSecondary, marginTop: 2, fontWeight: "500" }}
                >
                  Unlock more limits
                </Text>
              </View>
              <View
                style={{
                  borderRadius: HOME_RADIUS.button,
                  backgroundColor: isDark ? "#7C3AED" : color.accent,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: HOME_SPACING.md,
                  paddingVertical: HOME_SPACING.xs + 2,
                  minHeight: 40,
                  flexShrink: 0,
                }}
              >
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: "#FFFFFF", letterSpacing: -0.2 }}>
                  View plans
                </Text>
              </View>
            </View>
          </Pressable>
        ) : null}

        {/* 5. Security 256-bit AES & Invite Friends ₹100 Standout 3D Cards */}
        {showSecurityInvite ? (
          <View style={{ marginBottom: HOME_SPACING.lg }}>
            <HomeSecurityAndInviteCards
              isDark={isDark}
              activeDeviceCount={deviceSessions?.activeDeviceCount ?? 1}
              isLoadingDevices={isLoadingDevices}
              onOpenSecurity={() =>
                router.push({
                  pathname: "/(tabs)/account",
                  params: { tab: "security" },
                } as any)
              }
              onOpenReferral={() => open("/Referral")}
            />
          </View>
        ) : null}
      </ScrollView>
    </AppScreen>
  );
}
