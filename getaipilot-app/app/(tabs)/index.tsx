import { HomeSkeleton } from "@/components/skeletonScreen/HomeSkeletonScreen";
import { NetworkStatusScreen } from "@/components/StatusScreen";
import { getColors, useTheme } from "@/theme";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowRight01Icon, CrownIcon } from "@/constants/icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "@/utils/haptics";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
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
import { ModernHeroBanner } from "../../src/components/home/ModernHeroBanner";
import { FiveProductsSection } from "../../src/components/home/FiveProductsSection";
import { AnimatedWorkspaceCards } from "../../src/components/home/AnimatedWorkspaceCards";
import { AnimatedCreateSection } from "../../src/components/home/AnimatedCreateSection";
import { HomeSecurityAndInviteCards } from "../../src/components/home/HomeSecurityAndInviteCards";
import { useAuth } from "../../src/contexts/AuthContext";
import { useNetwork } from "../../src/contexts/NetworkContext";
import { useNotifications } from "../../src/contexts/NotificationContext";
import { isExpoGo } from "../../src/services/notificationService";
import { apiClient } from "../../src/core/api/client";
import { usePlatformSubscription } from "../../src/hooks/usePlatformSubscription";
import { supabase } from "../../src/lib/supabase";
import { HOME_SPACING, HOME_RADIUS, HOME_SHADOWS } from "@/theme/homeTokens";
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
  const [isScrolled, setIsScrolled] = useState(false);

  const bottomScrollPadding = Math.max(insets.bottom + 24, 38) + 76 + HOME_SPACING.md;

  const { user } = useAuth();
  const {
    planLabel,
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

  // Real Workspace Telemetry from Supabase
  const { data: telemetry, isLoading: isLoadingTelemetry, refetch: refetchTelemetry } = useQuery({
    queryKey: ["workspace-telemetry-ios", user?.id],
    queryFn: async () => {
      let currentUserId = user?.id;
      if (!currentUserId) {
        const { data: sessionData } = await supabase.auth.getSession();
        currentUserId = sessionData?.session?.user?.id;
      }

      if (!currentUserId)
        return {
          pagesCount: 0,
          landingPagesCount: 0,
          quickFormsCount: 0,
          shortLinksCount: 0,
          botsCount: 0,
        };

      try {
        const [
          bioRes,
          landingTemplateRes,
          formsRes,
          linksRes,
        ] = await Promise.allSettled([
          supabase
            .from("free_template_submissions")
            .select("id", { count: "exact", head: true })
            .eq("user_id", currentUserId)
            .neq("niche", "earn_storefront"),
          supabase
            .from("landing_template_submissions")
            .select("id", { count: "exact", head: true })
            .eq("user_id", currentUserId),
          supabase
            .from("quick_forms")
            .select("id", { count: "exact", head: true })
            .eq("user_id", currentUserId),
          supabase
            .from("short_links")
            .select("id", { count: "exact", head: true })
            .eq("user_id", currentUserId),
        ]);

        const getCount = (settled: PromiseSettledResult<any>) =>
          settled.status === "fulfilled" && !settled.value?.error
            ? settled.value?.count || 0
            : 0;

        const bioCount = getCount(bioRes);
        const landingTemplateCount = getCount(landingTemplateRes);

        const totalPages = bioCount + landingTemplateCount;
        const formsCount = getCount(formsRes);
        const linksCount = getCount(linksRes);

        return {
          pagesCount: totalPages,
          landingPagesCount: totalPages,
          quickFormsCount: formsCount,
          shortLinksCount: linksCount,
          botsCount: 0,
        };
      } catch {
        return {
          pagesCount: 0,
          landingPagesCount: 0,
          quickFormsCount: 0,
          shortLinksCount: 0,
          botsCount: 0,
        };
      }
    },
    staleTime: 60_000,
  });

  useFocusEffect(
    useCallback(() => {
      if (authStatus === 'authenticated') {
        refetchTelemetry();
      }
    }, [authStatus, refetchTelemetry])
  );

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
    await Promise.all([refetchTelemetry(), refetchDeviceSessions()]);
    setIsRefreshing(false);
  };

  const prevOnlineRef = useRef(isOnline);
  useEffect(() => {
    if (!prevOnlineRef.current && isOnline) {
      refetchDeviceSessions();
      refetchTelemetry();
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, refetchDeviceSessions, refetchTelemetry]);

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== "web") Haptics.impactAsync(style).catch(() => {});
  };

  const open = (route: string) => {
    triggerHaptic();
    router.push(route as any);
  };

  const section = (title: string, route: string) => {
    return (
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: HOME_SPACING.sm }}>
        <Text style={{ fontSize: 18, lineHeight: 24, fontWeight: "700", letterSpacing: -0.3, color: color.text }} numberOfLines={1}>
          {title}
        </Text>
        <Pressable
          cssInterop={false}
          onPress={() => open(route)}
          accessibilityRole="button"
          accessibilityLabel={`View all ${title.toLowerCase()}`}
          hitSlop={6}
          style={({ pressed }) => ({
            minHeight: 44,
            minWidth: 44,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: HOME_SPACING.xxs,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: color.link }}>View all</Text>
          <HugeiconsIcon icon={ArrowRight01Icon} size={14} color={color.link} strokeWidth={2.2} />
        </Pressable>
      </View>
    );
  };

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
        {/* 1. Top: Hero Banner in 3D Card Styling (Normalized 16px margin, 24px bottom gap) */}
        <ModernHeroBanner
          isDark={isDark}
          onExplorePress={() => open("/(tabs)/tools")}
        />

        {/* 2. All 5 AI Products in 3D Card Styling (Telegram, WhatsApp, Social, Voice AI, CRM) */}
        <FiveProductsSection
          isDark={isDark}
          onOpen={open}
          sectionHeader={section("AI Products", "/(tabs)/products")}
          activeSubscriptions={{
            telegram: hasTelegram,
            whatsapp: hasWhatsApp,
            voice: hasVoice,
            crm: hasCRM,
            social: hasSocial,
          }}
        />

        {/* 3. 3D Workspace Telemetry Cards: Pages, Forms, Links (Normalized 16px padding, 24px bottom gap) */}
        <View style={{ paddingHorizontal: HOME_SPACING.md, marginBottom: HOME_SPACING.lg }}>
          <AnimatedWorkspaceCards
            isDark={isDark}
            color={color}
            telemetry={telemetry}
            onOpen={open}
          />
        </View>

        {/* 4. "Create something" Free Tools Carousel with 3D cards, snap peek & pagination dots */}
        <View style={{ marginBottom: HOME_SPACING.lg }}>
          <AnimatedCreateSection
            isDark={isDark}
            onOpen={open}
            sectionHeader={section("Create something", "/(tabs)/tools")}
          />
        </View>

        {/* 5. Plan Upgrade Banner (Normalized 16px margin, 24px bottom gap) */}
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
            !isDark && HOME_SHADOWS.sm,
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
                borderWidth: 1,
                borderColor: isDark ? "rgba(167, 139, 250, 0.25)" : "rgba(108, 85, 197, 0.18)",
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

        {/* 6. Security 256-bit AES & Invite Friends ₹100 Standout 3D Cards */}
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
      </ScrollView>
    </AppScreen>
  );
}
