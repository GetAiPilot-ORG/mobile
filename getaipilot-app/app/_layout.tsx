// CRITICAL: Must be first import — registers background/kill-mode notification task
// with expo-task-manager and setNotificationHandler before any React component mounts.
import "../src/services/backgroundNotificationHandler";
import "../src/global.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as Linking from "expo-linking";
import { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  LogBox,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationBar } from "expo-navigation-bar";
import "react-native-gesture-handler";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GlobalErrorBoundary } from "../src/components/GlobalErrorBoundary";
import { OfflineNotice } from "../src/components/OfflineNotice";
import { AnimatedSplashScreen } from "../src/components/splash/AnimatedSplashScreen";
import { AuthProvider } from "../src/contexts/AuthContext";
import { NotificationProvider } from "../src/contexts/NotificationContext";
import { NetworkProvider, useNetwork } from "../src/contexts/NetworkContext";
import { RazorpayProvider } from "../src/contexts/RazorpayContext";
import { ThemeProvider, useTheme, getColors } from "@/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuthStore } from "../src/core/store/authStore";
import { HAS_SEEN_TOUR_KEY } from "./welcome";
import { supabase } from "@/lib/supabase";
import { captureReferralParam, handlePendingReferral } from "../src/services/referralService";
import { ThemedDialogProvider } from "../src/contexts/ThemedDialogContext";
import { Chatbot } from "../src/components/chatbot";

// Suppress all warning popups and known deprecation noise
LogBox.ignoreAllLogs(true);

if (__DEV__) {
  const originalConsoleError = console.error;
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes("ScrollView doesn't take rejection well")
    ) {
      return;
    }
    originalConsoleError(...args);
  };
}

// CRITICAL FIX: React Native Android crashes with NullPointerException in setColorScheme
// when NativeAppearance.setColorScheme is invoked asynchronously.
// Stub it on Android so that NativeWind/react-native-css-interop or any subcomponent never crashes.
if (Platform.OS === 'android') {
  try {
    const { Appearance } = require('react-native');
    if (Appearance) {
      Appearance.setColorScheme = () => {};
    }
  } catch {}
}

export const unstable_settings = {
  anchor: "(tabs)",
};
LogBox.ignoreLogs([
  '"shadow*" style props are deprecated. Use "boxShadow".',
  "props.pointerEvents is deprecated. Use style.pointerEvents",
  "Animated: `useNativeDriver` is not supported",
  "[Layout children]: Too many screens defined",
]);

if (Platform.OS === "web" && typeof window !== "undefined") {
  const originalWarn = console.warn;
  console.warn = (...args: any[]) => {
    const firstArg = typeof args[0] === "string" ? args[0] : "";
    if (
      firstArg.includes('"shadow*" style props are deprecated') ||
      firstArg.includes("props.pointerEvents is deprecated") ||
      firstArg.includes("Animated: `useNativeDriver` is not supported") ||
      firstArg.includes("Too many screens defined")
    ) {
      return;
    }
    originalWarn(...args);
  };
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      gcTime: 1000 * 60 * 10,
      retry: (failureCount, error: any) => {
        const msg = (error?.message || "").toLowerCase();
        const status =
          error?.status ||
          error?.statusCode ||
          (error?.response ? error.response.status : undefined);
        if (
          status === 400 ||
          status === 401 ||
          status === 403 ||
          status === 404 ||
          status === 502 ||
          msg.includes("400") ||
          msg.includes("401") ||
          msg.includes("403") ||
          msg.includes("404") ||
          msg.includes("forbidden") ||
          msg.includes("not authenticated") ||
          msg.includes("session expired") ||
          msg.includes("unauthorized") ||
          msg.includes("unavailable")
        ) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
});

/**
 * Global deep link listener for referral codes (?ref=XYZ or ?referral=XYZ)
 */
function ReferralLinkListener() {
  useEffect(() => {
    const processUrl = async (rawUrl: string | null) => {
      if (!rawUrl) return;
      try {
        const capturedCode = await captureReferralParam(rawUrl);
        if (capturedCode) {
          // If already authenticated on phone, link immediately
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await handlePendingReferral(capturedCode);
          }
        }
      } catch (e) {
        console.warn("[ReferralLinkListener] Link capture error:", e);
      }
    };

    Linking.getInitialURL().then(processUrl).catch(() => { });
    const sub = Linking.addEventListener("url", (event) => {
      processUrl(event.url);
    });

    return () => {
      sub.remove();
    };
  }, []);

  return null;
}

/**
 * Authoritative, single-point auth route guard.
 * Listens exclusively to [authStatus, onboardingCompleted, segments] and performs redirects
 * ONLY after session hydration has resolved.
 */
function AuthRouteGuard() {
  const authStatus = useAuthStore((s) => s.authStatus);
  const onboardingCompleted = useAuthStore((s) => s.onboardingCompleted);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // 1. NEVER navigate during hydration
    if (authStatus === "hydrating") return;

    // 2. Identify active route group robustly across Expo Router segment formats
    const inAuthGroup = segments.some(
      (s) =>
        s === "(auth)" ||
        s === "login" ||
        s === "signup" ||
        s === "verify-email" ||
        s === "forgot-password" ||
        s === "reset-password" ||
        s === "callback",
    );
    const isPendingAuthScreen = segments.some(
      (s) => s === "verify-email" || s === "callback" || s === "reset-password",
    );
    const inOnboarding = segments.some((s) => s === "onboarding");
    const inWelcome = segments.some((s) => s === "welcome");

    const timer = setTimeout(async () => {
      if (authStatus === "unauthenticated" && !inAuthGroup && !inWelcome) {
        // First-time app visitors explore the welcome onboarding tour
        const hasSeenTour = await AsyncStorage.getItem(HAS_SEEN_TOUR_KEY).catch(() => null);
        if (!hasSeenTour) {
          router.replace("/welcome" as any);
          return;
        }

        if (__DEV__) {
          console.log(
            "[AuthGuard] Unauthenticated user on protected route -> navigating to login",
          );
        }
        router.replace("/(auth)/login" as any);
      } else if (authStatus === "authenticated") {
        // If user is currently on an in-progress verification screen, do not interrupt
        if (isPendingAuthScreen) return;

        // Wait until onboarding check has resolved (not null)
        if (onboardingCompleted === null) return;

        if (onboardingCompleted === false) {
          // User is authenticated but hasn't completed onboarding: MUST complete onboarding!
          if (!inOnboarding) {
            if (__DEV__) {
              console.log(
                "[AuthGuard] Authenticated user needs onboarding -> navigating to /onboarding",
              );
            }
            router.replace("/onboarding" as any);
          }
        } else if (onboardingCompleted === true) {
          // Logged in user with onboarding completed:
          // If they land on auth or onboarding screen, navigate directly to Home tabs
          if (inAuthGroup || inOnboarding) {
            if (__DEV__) {
              console.log(
                "[AuthGuard] Authenticated user on auth/onboarding -> navigating to tabs (Home)",
              );
            }
            router.replace("/(tabs)" as any);
          }
        }
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [authStatus, onboardingCompleted, segments]);

  return null;
}

function SplashOverlay() {
  const { isDark } = useTheme();
  const authStatus = useAuthStore((s) => s.authStatus);
  const { networkChecked } = useNetwork();
  const { height: windowHeight } = useWindowDimensions();
  const [splashFinished, setSplashFinished] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [exitTranslateY] = useState(() => new Animated.Value(0));

  const readyToHide =
    splashFinished && networkChecked && authStatus !== "hydrating";

  useEffect(() => {
    if (!readyToHide || dismissed) return;
    const targetOffset = -Math.max(windowHeight, 900);
    const exitAnim = Animated.timing(exitTranslateY, {
      toValue: targetOffset,
      duration: 420,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    });
    exitAnim.start(({ finished }) => {
      if (finished) setDismissed(true);
    });
    return () => exitAnim.stop();
  }, [dismissed, exitTranslateY, readyToHide, windowHeight]);

  if (dismissed) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents={readyToHide ? "none" : "auto"}
      style={[
        StyleSheet.absoluteFill,
        styles.splashContainer,
        {
          transform: [{ translateY: exitTranslateY }],
        },
      ]}
    >
      <StatusBar hidden={!readyToHide} style={isDark ? "light" : "dark"} />
      {Platform.OS === "android" && (
        <NavigationBar hidden={!readyToHide} style={isDark ? "light" : "dark"} />
      )}
      <AnimatedSplashScreen
        minDurationMs={1600}
        onAnimationComplete={() => {
          setSplashFinished(true);
        }}
      />
    </Animated.View>
  );
}

function RootThemedContainer({ children }: { children: React.ReactNode }) {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={[styles.rootContainer, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      {Platform.OS === "android" && <NavigationBar style={isDark ? "light" : "dark"} />}
      {children}
    </View>
  );
}

function ThemedNavigationStack() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
        gestureDirection: "horizontal",
        animation: "default",
        animationDuration: 250,
      }}
    >
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="(auth)/login"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="(auth)/signup"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="(auth)/forgot-password"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="(auth)/verify-email"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="(auth)/callback"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="welcome"
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="onboarding"
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="Referral"
        options={{
          headerShown: false,
          presentation: "card",
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="pricing"
        options={{
          headerShown: false,
          presentation: "modal",
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="account/plans"
        options={{
          headerShown: false,
          presentation: "modal",
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="products/social/plans"
        options={{
          headerShown: false,
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          headerShown: false,
          gestureEnabled: true,
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView
      style={{ flex: 1, flexDirection: "column", width: "100%" }}
    >
      <GlobalErrorBoundary>
        <SafeAreaProvider>
          <ThemeProvider>
            <NetworkProvider>
              <QueryClientProvider client={queryClient}>
                <RootThemedContainer>
                  <AuthProvider>
                    <NotificationProvider>
                      <RazorpayProvider>
                        <ThemedDialogProvider>
                          <ReferralLinkListener />
                          <AuthRouteGuard />
                          <ThemedNavigationStack />
                          <Chatbot />
                          <OfflineNotice />
                          <SplashOverlay />
                        </ThemedDialogProvider>
                      </RazorpayProvider>
                    </NotificationProvider>
                  </AuthProvider>
                </RootThemedContainer>
              </QueryClientProvider>
            </NetworkProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </GlobalErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    flexDirection: "column",
    width: "100%",
  },
  splashContainer: {
    zIndex: 99999,
  },
});
