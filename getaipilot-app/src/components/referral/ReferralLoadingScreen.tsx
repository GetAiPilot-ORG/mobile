import { Image } from "expo-image";
import { Crown, Share2 } from "lucide-react-native";
import { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Defs,
  Path,
  Rect,
  Stop,
  LinearGradient as SvgLinearGradient,
} from "react-native-svg";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useTheme } from "../../theme";
import { AnimatedGiftBox } from "./AnimatedGiftBox";

interface ReferralLoadingScreenProps {
  minDurationMs?: number;
  isDark?: boolean;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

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
  const reducedMotion = useReducedMotion();

  // Minimal, calm animation controllers
  const cardFloat = useRef(new Animated.Value(0)).current;
  const pedestalPulse = useRef(new Animated.Value(0.4)).current;
  const dot1Y = useRef(new Animated.Value(0)).current;
  const dot2Y = useRef(new Animated.Value(0)).current;
  const dot3Y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducedMotion) return;

    const cardAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(cardFloat, {
          toValue: -5,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(cardFloat, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const auraAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(pedestalPulse, {
          toValue: 0.65,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pedestalPulse, {
          toValue: 0.35,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const startDotWave = (yAnim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(yAnim, {
            toValue: -4,
            duration: 320,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(yAnim, {
            toValue: 0,
            duration: 320,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(Math.max(0, 960 - delay - 640)),
        ])
      );

    const dots = [
      startDotWave(dot1Y, 0),
      startDotWave(dot2Y, 200),
      startDotWave(dot3Y, 400),
    ];

    cardAnim.start();
    auraAnim.start();
    dots.forEach((d) => d.start());

    return () => {
      cardAnim.stop();
      auraAnim.stop();
      dots.forEach((d) => d.stop());
    };
  }, [cardFloat, dot1Y, dot2Y, dot3Y, pedestalPulse, reducedMotion]);

  const bgColor = isDark ? "#0C0716" : "#FAF5FF";
  const gridLineColor = isDark ? "rgba(255, 255, 255, 0.03)" : "rgba(124, 58, 237, 0.04)";
  const headlineColor = isDark ? "#FFFFFF" : "#1A1726";
  const emeraldAccent = isDark ? "#10B981" : "#059669";
  const subtitleColor = isDark ? "#C4BEDB" : "#4A4658";
  const cardShadowColor = isDark ? "rgba(0, 0, 0, 0.5)" : "rgba(0, 0, 0, 0.08)";

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      {/* Subtle Background Grid */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {[0.18, 0.36, 0.54, 0.72].map((pos, i) => (
          <View
            key={`h-${i}`}
            style={[styles.gridH, { top: SCREEN_HEIGHT * pos, backgroundColor: gridLineColor }]}
          />
        ))}
        {[0.25, 0.5, 0.75].map((pos, i) => (
          <View
            key={`v-${i}`}
            style={[styles.gridV, { left: SCREEN_WIDTH * pos, backgroundColor: gridLineColor }]}
          />
        ))}
      </View>

      {/* Clean Top Brand Header */}
      <SafeAreaView edges={["top"]} style={styles.topHeader}>
        <View style={styles.logoRow}>
          <Image
            source={require("../../../assets/images/logo_dot.webp")}
            style={styles.logoIcon}
            contentFit="contain"
          />
          <Text style={[styles.logoText, { color: headlineColor }]}>GetAiPilot</Text>
        </View>
      </SafeAreaView>

      {/* Clean Minimal Center Stage */}
      <View style={styles.heroStage}>
        {/* Subtle Connection Arcs */}
        <View style={styles.svgOverlay} pointerEvents="none">
          <Svg width={SCREEN_WIDTH} height={260} viewBox={`0 0 ${SCREEN_WIDTH} 260`}>
            <Defs>
              <SvgLinearGradient id="emeraldArc" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
                <Stop offset="50%" stopColor="#34D399" stopOpacity="0.7" />
                <Stop offset="100%" stopColor="#10B981" stopOpacity="0.45" />
              </SvgLinearGradient>
            </Defs>
            <Path
              d={`M ${SCREEN_WIDTH * 0.28} 145 Q ${SCREEN_WIDTH * 0.32} 70 ${SCREEN_WIDTH * 0.45} 55`}
              stroke="url(#emeraldArc)"
              strokeWidth="2"
              fill="none"
              strokeDasharray="4 4"
            />
            <Path
              d={`M ${SCREEN_WIDTH * 0.55} 55 Q ${SCREEN_WIDTH * 0.68} 70 ${SCREEN_WIDTH * 0.72} 145`}
              stroke="url(#emeraldArc)"
              strokeWidth="2"
              fill="none"
              strokeDasharray="4 4"
            />
          </Svg>
        </View>

        {/* Soft Breathing Pedestal Aura */}
        <Animated.View
          style={[styles.pedestalAura, { opacity: pedestalPulse }]}
          pointerEvents="none"
        />

        {/* Grounded 3D Emerald Pedestal */}
        <View style={styles.pedestalContainer}>
          <Image
            source={require("../../../assets/images/referral-pedestal-only.png")}
            style={styles.pedestalImage}
            contentFit="contain"
          />
        </View>

        {/* Calm Supporting Avatars */}
        <View style={styles.topAvatarWrap}>
          <View style={[styles.avatarShadowCard, { shadowColor: cardShadowColor }]}>
            <Image
              source={require("../../../assets/images/referral-avatar-top.png")}
              style={styles.topAvatarImage}
              contentFit="contain"
            />
          </View>
        </View>

        <View style={styles.shareBadgeWrap}>
          <View style={styles.shareBadgeCircle}>
            <Share2 size={13} color="#FFFFFF" strokeWidth={2.5} />
          </View>
        </View>

        <View style={styles.aiBadgeWrap}>
          <View style={styles.aiBadgeCard}>
            <Text style={styles.aiBadgeText}>AI</Text>
          </View>
        </View>

        <View style={styles.leftAvatarWrap}>
          <View style={[styles.avatarShadowCard, { shadowColor: cardShadowColor }]}>
            <Image
              source={require("../../../assets/images/referral-avatar-left.png")}
              style={styles.sideAvatarImage}
              contentFit="contain"
            />
          </View>
        </View>

        <View style={styles.rightAvatarWrap}>
          <View style={[styles.avatarShadowCard, { shadowColor: cardShadowColor }]}>
            <Image
              source={require("../../../assets/images/referral-avatar-right.png")}
              style={styles.sideAvatarImage}
              contentFit="contain"
            />
          </View>
        </View>

        {/* Centerpiece: Calm Floating VIP Card & Minimal 3D Gift Box */}
        <View style={styles.centerGiftSuite}>
          <Animated.View
            style={[
              styles.luxuryGiftCardWrap,
              {
                transform: [{ translateY: cardFloat }, { rotate: "-6deg" }],
              },
            ]}
          >
            <View style={styles.luxuryGiftCard}>
              <Svg width={154} height={96} viewBox="0 0 154 96" style={StyleSheet.absoluteFill}>
                <Defs>
                  <SvgLinearGradient id="cardBg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor="#064E3B" stopOpacity="0.96" />
                    <Stop offset="50%" stopColor="#047857" stopOpacity="0.95" />
                    <Stop offset="100%" stopColor="#022C22" stopOpacity="0.98" />
                  </SvgLinearGradient>
                  <SvgLinearGradient id="goldBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.85" />
                    <Stop offset="50%" stopColor="#F59E0B" stopOpacity="0.95" />
                    <Stop offset="100%" stopColor="#D97706" stopOpacity="0.8" />
                  </SvgLinearGradient>
                </Defs>

                <Rect
                  x={1}
                  y={1}
                  width={152}
                  height={94}
                  rx={12}
                  fill="url(#cardBg)"
                  stroke="url(#goldBorderGrad)"
                  strokeWidth={1.5}
                />
                <Circle cx={140} cy={10} r={40} stroke="rgba(255,255,255,0.08)" strokeWidth={1} fill="none" />
                <Rect x={14} y={15} width={22} height={16} rx={3} fill="#F59E0B" />
              </Svg>

              <View style={styles.cardHeaderRow}>
                <View style={{ width: 22 }} />
                <View style={styles.cardBrandBadge}>
                  <Crown size={10} color="#FDE68A" />
                  <Text style={styles.cardBrandText}>VIP REWARD</Text>
                </View>
              </View>

              <View style={styles.cardCenterValueRow}>
                <View style={styles.cardValuePill}>
                  <Text style={styles.cardValueSymbol}>₹</Text>
                  <Text style={styles.cardValueNumber}>100</Text>
                  <Text style={styles.cardValueTier}>CASH</Text>
                </View>
              </View>

              <View style={styles.cardFooterRow}>
                <Text style={styles.cardHolderLabel}>GetAiPilot PASS</Text>
              </View>
            </View>
          </Animated.View>

          <AnimatedGiftBox
            size={128}
            isDark={isDark}
            showLightning={false}
            minimal={true}
            style={styles.giftBoxWrap}
          />
        </View>
      </View>

      {/* Bottom Headline & Minimal 3-Dot Loader */}
      <SafeAreaView edges={["bottom"]} style={styles.bottomSection}>
        <View style={styles.headlineWrap}>
          <Text style={[styles.headlineText, { color: headlineColor }]}>
            Good things grow
          </Text>
          <Text style={[styles.headlineText, { color: headlineColor }]}>
            when{" "}
            <Text style={[styles.headlineHighlight, { color: emeraldAccent }]}>
              shared.
            </Text>
          </Text>
        </View>

        <View style={styles.dotsRow}>
          {[dot1Y, dot2Y, dot3Y].map((dotY, idx) => (
            <Animated.View
              key={`dot-${idx}`}
              style={[
                styles.dot,
                {
                  backgroundColor: emeraldAccent,
                  transform: [{ translateY: dotY }],
                },
              ]}
            />
          ))}
        </View>

        <Text style={[styles.statusSubtitle, { color: subtitleColor }]}>
          Preparing your referral experience...
        </Text>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 9999,
  },
  gridH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
  },
  gridV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
  },
  topHeader: {
    alignItems: "center",
    width: "100%",
    paddingTop: 16,
    zIndex: 20,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoIcon: {
    width: 28,
    height: 28,
  },
  logoText: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  heroStage: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    marginTop: -10,
  },
  svgOverlay: {
    position: "absolute",
    top: 30,
    width: SCREEN_WIDTH,
    height: 260,
    zIndex: 5,
  },
  pedestalAura: {
    position: "absolute",
    bottom: 32,
    width: 185,
    height: 52,
    borderRadius: 75,
    backgroundColor: "rgba(16, 185, 129, 0.3)",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 6,
    zIndex: 2,
  },
  pedestalContainer: {
    position: "absolute",
    bottom: 22,
    width: 180,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
  },
  pedestalImage: {
    width: "100%",
    height: "100%",
  },
  centerGiftSuite: {
    position: "absolute",
    bottom: 42,
    width: 220,
    height: 190,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 8,
  },
  luxuryGiftCardWrap: {
    position: "absolute",
    top: 10,
    alignSelf: "center",
    zIndex: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  luxuryGiftCard: {
    width: 154,
    height: 96,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: "space-between",
    overflow: "hidden",
    position: "relative",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardBrandBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(251, 191, 36, 0.18)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.8,
    borderColor: "rgba(251, 191, 36, 0.4)",
  },
  cardBrandText: {
    color: "#FDE68A",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  cardCenterValueRow: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: -2,
  },
  cardValuePill: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
  },
  cardValueSymbol: {
    color: "#FBBF24",
    fontSize: 13,
    fontWeight: "900",
  },
  cardValueNumber: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  cardValueTier: {
    color: "#34D399",
    fontSize: 9,
    fontWeight: "800",
    marginLeft: 3,
    letterSpacing: 0.4,
  },
  cardFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardHolderLabel: {
    color: "rgba(255, 255, 255, 0.65)",
    fontSize: 8.5,
    fontWeight: "600",
    letterSpacing: 0.6,
  },
  giftBoxWrap: {
    position: "absolute",
    bottom: -4,
    zIndex: 7,
  },
  topAvatarWrap: {
    position: "absolute",
    top: 20,
    alignSelf: "center",
    width: 88,
    height: 98,
    zIndex: 10,
  },
  topAvatarImage: {
    width: "100%",
    height: "100%",
  },
  leftAvatarWrap: {
    position: "absolute",
    top: 95,
    left: SCREEN_WIDTH * 0.12,
    width: 90,
    height: 100,
    zIndex: 9,
  },
  rightAvatarWrap: {
    position: "absolute",
    top: 105,
    right: SCREEN_WIDTH * 0.12,
    width: 90,
    height: 100,
    zIndex: 9,
  },
  sideAvatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarShadowCard: {
    width: "100%",
    height: "100%",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  shareBadgeWrap: {
    position: "absolute",
    top: 48,
    left: SCREEN_WIDTH * 0.18,
    zIndex: 12,
  },
  shareBadgeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#059669",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  aiBadgeWrap: {
    position: "absolute",
    top: 50,
    right: SCREEN_WIDTH * 0.2,
    zIndex: 12,
  },
  aiBadgeCard: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  aiBadgeText: {
    color: "#059669",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  bottomSection: {
    width: "100%",
    alignItems: "center",
    paddingBottom: 38,
    paddingHorizontal: 24,
    zIndex: 20,
  },
  headlineWrap: {
    alignItems: "center",
    marginBottom: 24,
  },
  headlineText: {
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: -0.6,
    lineHeight: 38,
    textAlign: "center",
  },
  headlineHighlight: {
    fontWeight: "900",
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    letterSpacing: 0.2,
    textAlign: "center",
  },
});
