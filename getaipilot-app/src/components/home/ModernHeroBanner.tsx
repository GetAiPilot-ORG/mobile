import React, { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowRight01Icon } from "@/constants/icons";
import * as Haptics from "@/utils/haptics";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { HOME_SPACING, HOME_RADIUS, HOME_CONTRAST_COLORS, getPlatformCardShadow } from "@/theme/homeTokens";
import { getColors } from "@/theme";

interface ModernHeroBannerProps {
  isDark: boolean;
  onExplorePress: () => void;
}

export function ModernHeroBanner({
  isDark,
  onExplorePress,
}: ModernHeroBannerProps) {
  const reducedMotion = useReducedMotion();

  // Floating levitation and gentle banking tilt for the 3D Pilot Mascot
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [tiltAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reducedMotion) return;

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(floatAnim, {
            toValue: -8,
            duration: 2400,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(tiltAnim, {
            toValue: 1,
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(floatAnim, {
            toValue: 2,
            duration: 2400,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(tiltAnim, {
            toValue: -1,
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    floatLoop.start();
    return () => floatLoop.stop();
  }, [floatAnim, tiltAnim, reducedMotion]);

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onExplorePress();
  };

  const themeColors = getColors(isDark);
  const contrast = HOME_CONTRAST_COLORS[isDark ? "dark" : "light"];
  const titleColor = contrast.textPrimary;
  const descColor = contrast.textSecondary;

  const gradientColors = isDark
    ? (["#141B34", "#1F1746", "#10172D"] as const)
    : ([themeColors.card, themeColors.card, themeColors.card] as const);

  const rotateDeg = tiltAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-2.5deg", "2.5deg"],
  });

  return (
    <View style={styles.outerContainer}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: themeColors.card,
            borderWidth: isDark ? 1 : 0,
            borderColor: isDark ? "rgba(167, 139, 250, 0.28)" : "transparent",
          },
          getPlatformCardShadow(isDark, "sm"),
        ]}
      >
        {/* 1. Multi-Stop 3D Gradient Surface */}
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* 2. Top Specular Glass Reflection */}
        <LinearGradient
          colors={
            isDark
              ? ["rgba(167, 139, 250, 0.22)", "transparent"]
              : ["rgba(255, 255, 255, 0.8)", "transparent"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0.65, y: 0.55 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* 3. Ambient Cyan & Violet Glow Wash behind Mascot */}
        <View style={styles.ambientAuraContainer} pointerEvents="none">
          <View
            style={[
              styles.cyanThrusterGlow,
              {
                backgroundColor: isDark
                  ? "rgba(56, 189, 248, 0.28)"
                  : "rgba(56, 189, 248, 0.18)",
              },
            ]}
          />
          <View
            style={[
              styles.violetHaloGlow,
              {
                backgroundColor: isDark
                  ? "rgba(168, 85, 247, 0.32)"
                  : "rgba(192, 132, 252, 0.24)",
              },
            ]}
          />
        </View>

        {/* Content Row: Text & CTA on Left, 3D Mascot on Right */}
        <View style={styles.contentRow}>
          {/* Left Text & CTA Block */}
          <View style={styles.textContainer}>
            {/* Main Headline */}
            <Text
              style={[
                styles.headline,
                { color: titleColor },
              ]}
            >
              Automate your{"\n"}business, your way.
            </Text>

            {/* Subtitle with High Contrast WCAG AA */}
            <Text
              numberOfLines={2}
              style={[
                styles.subtext,
                { color: descColor },
              ]}
            >
              5 AI engines & 10+ free tools for marketing, leads, messaging & calls.
            </Text>

            {/* CTA Button (Gradient Pill) */}
            <Pressable
              cssInterop={false}
              onPress={handlePress}
              accessibilityRole="button"
              accessibilityLabel="Explore free tools. 10+ tools available."
              style={({ pressed }) => [
                styles.ctaButtonWrap,
                {
                  transform: [{ scale: pressed && !reducedMotion ? 0.97 : 1 }],
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={isDark ? ["#8B5CF6", "#6D28D9"] : ["#7D62E0", "#5F44C2"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaButton}
              >
                <Text style={styles.ctaText}>Explore Free Tools</Text>
                <View style={styles.ctaIconWrapper}>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={13}
                    color="#FFFFFF"
                    strokeWidth={2.5}
                  />
                </View>
              </LinearGradient>
            </Pressable>
          </View>

          {/* Right Visual Artwork: 3D Transparent Flying Mascot */}
          <View style={styles.artworkContainer}>
            <Animated.View
              style={[
                styles.floatingMascotWrapper,
                {
                  transform: [
                    { translateY: floatAnim },
                    { rotate: rotateDeg },
                  ],
                },
              ]}
            >
              <Image
                source={require("../../../assets/images/mascot-pilot.png")}
                style={styles.mascotImage}
                resizeMode="contain"
              />
            </Animated.View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.lg,
  },
  card: {
    borderRadius: HOME_RADIUS.card,
    borderWidth: 0,
    overflow: "hidden",
    paddingVertical: HOME_SPACING.md,
    paddingHorizontal: HOME_SPACING.md,
    position: "relative",
  },
  ambientAuraContainer: {
    position: "absolute",
    right: -16,
    top: -16,
    width: 170,
    height: 170,
  },
  cyanThrusterGlow: {
    position: "absolute",
    right: 22,
    bottom: 18,
    width: 80,
    height: 80,
    borderRadius: HOME_RADIUS.pill,
  },
  violetHaloGlow: {
    position: "absolute",
    right: 10,
    top: 18,
    width: 110,
    height: 110,
    borderRadius: HOME_RADIUS.pill,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative",
    zIndex: 2,
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
    paddingRight: HOME_SPACING.sm,
  },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    marginBottom: 6,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  headline: {
    fontSize: 21,
    lineHeight: 25,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginBottom: 5,
    includeFontPadding: false,
  },
  subtext: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    marginBottom: HOME_SPACING.sm,
    includeFontPadding: false,
  },
  ctaButtonWrap: {
    alignSelf: "flex-start",
    borderRadius: HOME_RADIUS.pill,
    shadowColor: "#5F44C2",
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.pill,
    minHeight: 38,
    gap: 8,
  },
  ctaText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  ctaIconWrapper: {
    width: 22,
    height: 22,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  artworkContainer: {
    width: 96,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  floatingMascotWrapper: {
    width: 96,
    height: 104,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  mascotImage: {
    width: 94,
    height: 102,
  },
});
