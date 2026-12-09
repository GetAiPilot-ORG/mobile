import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ActivityIndicator,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { getColors, useTheme } from "../../theme";

interface ReferralLoadingScreenProps {
  minDurationMs?: number;
  isDark?: boolean;
}

const PNG_RATIO = 864 / 752;

/**
 * Themed referral loading screen featuring the transparent 3D stylized
 * violet & pearl-white toy figures lifting each other onto the platform.
 */
export function ReferralLoadingScreen({
  isDark: isDarkProp,
}: ReferralLoadingScreenProps) {
  let contextIsDark = false;
  try {
    const themeContext = useTheme();
    contextIsDark = Boolean(themeContext?.isDark);
  } catch {
    contextIsDark = false;
  }

  const isDark = isDarkProp !== undefined ? isDarkProp : contextIsDark;
  const colors = getColors(isDark);
  const [stageSize, setStageSize] = useState({ width: 390, height: 420 });

  const handleStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 100 && height > 100) {
      setStageSize({ width, height });
    }
  };

  // Scale 864x752 PNG to fit stage while staying flush with the right edge
  const maxHeightWidth = stageSize.height * 0.92 * PNG_RATIO;
  const artWidth = Math.min(stageSize.width, maxHeightWidth);
  const artHeight = artWidth / PNG_RATIO;

  const titleViolet = isDark ? "#A78BFA" : "#6D28D9";
  const arrowStroke = isDark ? "#E4E4E7" : "#4A4658";
  const rewardHighlight = isDark ? "#34D399" : "#059669";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={
          isDark
            ? ["#1B1430", colors.background, "#100E18"]
            : ["#EDE7FA", colors.background, "#F5F3FB"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Subtle Ambient Brand Rim Streaks */}
      <Svg
        width="100%"
        height="110"
        viewBox="0 0 390 110"
        style={styles.topStreakSvg}
        pointerEvents="none"
      >
        <Path
          d="M -10 18 Q 115 36 198 -8"
          stroke={isDark ? "#8B5CF6" : "#7C3AED"}
          strokeWidth="3"
          strokeOpacity={isDark ? 0.55 : 0.25}
          fill="none"
        />
        <Path
          d="M 295 85 Q 345 45 405 -10"
          stroke={isDark ? "#6D28D9" : "#8B5CF6"}
          strokeWidth="5"
          strokeOpacity={isDark ? 0.30 : 0.14}
          fill="none"
        />
      </Svg>

      {/* Top Headline Stack */}
      <SafeAreaView edges={["top"]} style={styles.header}>
        <View style={styles.headlineStack}>
          <LinearGradient
            colors={isDark ? ["#8B5CF6", "#6D28D9"] : ["#7C3AED", "#5B21B6"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pillBadge}
          >
            <Text style={styles.pillText}>GetAiPilot Lifts Your</Text>
          </LinearGradient>

          <Text style={[styles.displayTitle, { color: titleViolet }]}>
            Rewards Up
          </Text>
        </View>
      </SafeAreaView>

      {/* Center Transparent 3D PNG Stage */}
      <View style={styles.stage} onLayout={handleStageLayout}>
        <View
          style={[
            styles.artFrame,
            {
              width: artWidth,
              height: artHeight,
            },
          ]}
        >
          <Image
            source={require("../../../assets/images/referral-lift-hero.png")}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
          />

          {/* Pointer 1: Upper-Right Callout (Violet Toy Figure -> You) */}
          <View
            style={[
              styles.pointerTopRight,
              {
                top: artHeight * 0.08,
                left: artWidth * 0.56,
              },
            ]}
            pointerEvents="none"
          >
            <Svg width="26" height="26" viewBox="0 0 28 28">
              <Path
                d="M 3 25 L 24 4 M 16 4 L 24 4 L 24 12"
                stroke={arrowStroke}
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
            <View style={styles.calloutTextRight}>
              <Text style={[styles.calloutTitle, { color: colors.text }]}>
                You
              </Text>
              <Text style={[styles.calloutAccent, { color: rewardHighlight }]}>
                Earn ₹100 Cash
              </Text>
            </View>
          </View>

          {/* Pointer 2: Lower-Left Callout (Pearl Toy Figure -> Friend) */}
          <View
            style={[
              styles.pointerBottomLeft,
              {
                top: artHeight * 0.21,
                left: artWidth * 0.04,
              },
            ]}
            pointerEvents="none"
          >
            <View style={styles.calloutTextLeft}>
              <Text style={[styles.calloutTitle, { color: colors.text }]}>
                Your Friend
              </Text>
              <Text style={[styles.calloutSub, { color: colors.textSecondary }]}>
                Gets 5% OFF
              </Text>
            </View>
            <Svg width="26" height="26" viewBox="0 0 28 28">
              <Path
                d="M 25 25 L 4 4 M 12 4 L 4 4 L 4 12"
                stroke={arrowStroke}
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          </View>
        </View>
      </View>

      {/* Bottom Calm Loading Status */}
      <SafeAreaView edges={["bottom"]} style={styles.bottomSection}>
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Preparing your referral link…
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    zIndex: 9999,
  },
  topStreakSvg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  header: {
    alignItems: "center",
    paddingTop: 28,
    zIndex: 20,
  },
  headlineStack: {
    alignItems: "center",
  },
  pillBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.28)",
    marginBottom: -9,
    zIndex: 2,
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  pillText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  displayTitle: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: "900",
    letterSpacing: -1.4,
  },
  stage: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "center",
    overflow: "hidden",
  },
  artFrame: {
    position: "relative",
  },
  pointerTopRight: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 4,
  },
  calloutTextRight: {
    marginTop: -6,
  },
  pointerBottomLeft: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 4,
  },
  calloutTextLeft: {
    marginTop: -6,
    alignItems: "flex-end",
  },
  calloutTitle: {
    fontSize: 13.5,
    lineHeight: 17,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  calloutAccent: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
  },
  calloutSub: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: "600",
  },
  bottomSection: {
    alignItems: "center",
    paddingBottom: 26,
    zIndex: 20,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: "500",
  },
});
