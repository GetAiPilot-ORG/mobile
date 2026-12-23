import { Tabs, useRouter } from "expo-router";
import { useEffect } from "react";
import { FloatingTabBar } from "../../src/components/FloatingTabBar";
import { useTheme, getColors } from "@/theme";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAuthStore } from "../../src/core/store/authStore";
import { useInboxWebSocket } from "../../src/features/inbox/hooks/useInboxWebSocket";
export const unstable_settings = {
  anchor: "index",
};

export default function TabLayout() {
  useInboxWebSocket();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const reducedMotion = useReducedMotion();
  const authStatus = useAuthStore((s) => s.authStatus);
  const onboardingCompleted = useAuthStore((s) => s.onboardingCompleted);
  const router = useRouter();

  useEffect(() => {
    if (authStatus === "unauthenticated") {
      router.replace("/(auth)/login" as any);
    } else if (authStatus === "authenticated" && onboardingCompleted === false) {
      router.replace("/onboarding" as any);
    }
  }, [authStatus, onboardingCompleted]);

  return (
    <Tabs
      backBehavior="initialRoute"
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? "none" : "shift",
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: "Products",
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: "Inbox",
        }}
      />
      <Tabs.Screen
        name="tools"
        options={{
          title: "Tools",
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: "Activity",
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
        }}
      />
      <Tabs.Screen
        name="fleet"
        options={{
          title: "Fleet",
        }}
      />
    </Tabs>
  );
}
