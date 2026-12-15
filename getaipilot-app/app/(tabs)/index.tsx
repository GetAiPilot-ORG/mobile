import { HomeSkeleton } from "@/components/skeletonScreen/HomeSkeletonScreen";
import { NetworkStatusScreen } from "@/components/StatusScreen";
import { getColors, useTheme } from "@/theme";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { CrownIcon } from "@/constants/icons";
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
import { FreeToolsTopSection } from "../../src/components/home/FreeToolsTopSection";
import { ProductBentoGrid } from "../../src/components/home/ProductBentoGrid";
import { HomeSecurityAndInviteCards } from "../../src/components/home/HomeSecurityAndInviteCards";
import { DashboardVideoCard } from "../../src/components/home/DashboardVideoCard";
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
        {/* 1. Animated Hero Banner at Top */}
        <ModernHeroBanner
          isDark={isDark}
          onExplorePress={() => open("/(tabs)/tools")}
        />

        {/* 2. What is GetAiPilot? Video Section */}
        <DashboardVideoCard isDark={isDark} />

        {/* 3. Your Recommended Starting Path (Free Tools) */}
        <FreeToolsTopSection isDark={isDark} onOpen={open} />

        {/* 3. Full-Width Goal-Based Business Cards */}
        <View style={{ paddingHorizontal: HOME_SPACING.md }}>
          <ProductBentoGrid
            isDark={isDark}
            onOpen={open}
            title="Explore Your Business Tools"
            activeSubscriptions={{
              whatsapp: hasWhatsApp,
              telegram: hasTelegram,
              voice: hasVoice,
              crm: hasCRM,
              social: hasSocial,
            }}
          />
        </View>

        {/* 4. Plan Upgrade Banner */}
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

        {/* 5. Security 256-bit AES & Invite Friends ₹100 Standout 3D Cards */}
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
