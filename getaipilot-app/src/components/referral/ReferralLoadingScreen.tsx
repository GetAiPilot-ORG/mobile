import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Crown, Gift, Sparkles, Wallet } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getColors, useTheme } from "../../theme";

interface ReferralLoadingScreenProps {
  isDark?: boolean;
}

/**
 * Simplified, brand-forward referral loading screen designed to highlight the
 * ₹100 cash & 5% welcome discount referral offer cleanly without heavy clipart.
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
  const emerald = isDark ? "#34D399" : "#059669";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={
          isDark
            ? ["#161028", "#0E1A18", colors.background]
            : ["#F2ECFF", "#ECFDF5", colors.background]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Top Brand Header */}
      <SafeAreaView edges={["top"]} style={styles.topHeader}>
        <View style={styles.brandRow}>
          <Image
            source={require("../../../assets/images/logo_dot.webp")}
            style={styles.logoIcon}
            contentFit="contain"
          />
          <Text style={[styles.brandName, { color: colors.text }]}>
            GetAiPilot
          </Text>
        </View>
        <View
          style={[
            styles.partnerPill,
            {
              backgroundColor: isDark
                ? "rgba(16, 185, 129, 0.14)"
                : "rgba(5, 150, 105, 0.10)",
              borderColor: isDark
                ? "rgba(52, 211, 153, 0.28)"
                : "rgba(5, 150, 105, 0.22)",
            },
          ]}
        >
          <Text style={[styles.partnerPillText, { color: emerald }]}>
            PARTNER REWARDS
          </Text>
        </View>
      </SafeAreaView>

      {/* Center Referral Offer Showcase */}
      <View style={styles.centerStage}>
        <LinearGradient
          colors={
            isDark
              ? ["#065F46", "#064E3B", "#022C22"]
              : ["#059669", "#047857", "#065F46"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.rewardCard}
        >
          {/* Card Top Row */}
          <View style={styles.cardTopRow}>
            <View style={styles.cardTag}>
              <Crown size={13} color="#FDE68A" />
              <Text style={styles.cardTagText}>REFERRAL BONUS</Text>
            </View>
            <View style={styles.friendOffBadge}>
              <Text style={styles.friendOffText}>FRIEND GETS 5% OFF</Text>
            </View>
          </View>

          {/* Hero Reward Amount */}
          <View style={styles.amountBlock}>
            <View style={styles.amountRow}>
              <Text style={styles.currencySymbol}>₹</Text>
              <Text style={styles.amountValue}>100</Text>
              <View style={styles.cashTag}>
                <Text style={styles.cashTagText}>CASH</Text>
              </View>
            </View>
            <Text style={styles.amountCaption}>
              Earned on every friend who subscribes
            </Text>
          </View>

          {/* Card Footer */}
          <View style={styles.cardFooter}>
            <Text style={styles.cardFooterText}>Instant UPI Payout</Text>
            <Text style={styles.cardFooterDot}>•</Text>
            <Text style={styles.cardFooterText}>Unlimited Invites</Text>
          </View>
        </LinearGradient>

        {/* 3 Compact Value Highlights */}
        <View style={styles.highlightsRow}>
          {[
            { icon: Gift, label: "₹100 / invite", color: emerald },
            { icon: Sparkles, label: "5% off for friends", color: isDark ? "#C4B5FD" : "#6D28D9" },
            { icon: Wallet, label: "Fast UPI payout", color: isDark ? "#FCD34D" : "#B45309" },
          ].map((item) => {
            const IconComp = item.icon;
            return (
              <View
                key={item.label}
                style={[
                  styles.highlightTile,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.cardBorder,
                  },
                ]}
              >
                <IconComp size={15} color={item.color} />
                <Text
                  numberOfLines={1}
                  style={[styles.highlightLabel, { color: colors.text }]}
                >
                  {item.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Bottom Headline & Loader */}
      <SafeAreaView edges={["bottom"]} style={styles.bottomSection}>
        <Text style={[styles.headline, { color: colors.text }]}>
          Share GetAiPilot.{"\n"}
          <Text style={{ color: emerald }}>Earn every time.</Text>
        </Text>

        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={emerald} />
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
    paddingHorizontal: 20,
    zIndex: 9999,
  },
  topHeader: {
    alignItems: "center",
    paddingTop: 14,
    gap: 10,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoIcon: {
    width: 26,
    height: 26,
  },
  brandName: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  partnerPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  partnerPillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  centerStage: {
    width: "100%",
    alignItems: "center",
    gap: 14,
  },
  rewardCard: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(253, 230, 138, 0.38)",
    shadowColor: "#047857",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 6,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  cardTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  cardTagText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  friendOffBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  friendOffText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  amountBlock: {
    marginVertical: 20,
    gap: 4,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  currencySymbol: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: "800",
    color: "#A7F3D0",
    marginRight: 2,
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 48,
    lineHeight: 52,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -1.5,
  },
  cashTag: {
    marginLeft: 8,
    marginBottom: 8,
    backgroundColor: "rgba(253, 230, 138, 0.20)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cashTagText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#FDE68A",
    letterSpacing: 0.8,
  },
  amountCaption: {
    fontSize: 13,
    fontWeight: "500",
    color: "#D1FAE5",
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255, 255, 255, 0.22)",
    gap: 8,
  },
  cardFooterText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#ECFDF5",
  },
  cardFooterDot: {
    fontSize: 12,
    color: "#A7F3D0",
  },
  highlightsRow: {
    flexDirection: "row",
    width: "100%",
    maxWidth: 340,
    gap: 8,
  },
  highlightTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 5,
  },
  highlightLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    textAlign: "center",
  },
  bottomSection: {
    alignItems: "center",
    paddingBottom: 26,
    gap: 14,
  },
  headline: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.5,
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
