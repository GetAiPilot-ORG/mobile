import React from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "@/utils/haptics";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { getColors, HOME_RADIUS, HOME_SPACING, getHomeCardStyle } from "@/theme";

interface FiveProductsSectionProps {
  isDark: boolean;
  onOpen: (route: string) => void;
  sectionHeader?: React.ReactNode;
  activeSubscriptions?: {
    telegram?: boolean;
    whatsapp?: boolean;
    voice?: boolean;
    crm?: boolean;
    social?: boolean;
  };
}

interface ProductEngine {
  id: string;
  name: string;
  badge: string;
  image: any;
  route: string;
  accent: string;
  gradientLight: readonly [string, string];
  gradientDark: readonly [string, string];
  borderLight: string;
  borderDark: string;
}

const FIVE_PRODUCTS: ProductEngine[] = [
  {
    id: "telegram",
    name: "Telegram",
    badge: "Bot Hub",
    image: require("../../../assets/images/products/telegram.png"),
    route: "/products/telegram",
    accent: "#0284C7",
    gradientLight: ["#FFFFFF", "#FFFFFF"],
    gradientDark: ["#000000", "#0A0A0C"],
    borderLight: "#000000",
    borderDark: "#26262A",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    badge: "Inbox",
    image: require("../../../assets/images/products/whatsapp.png"),
    route: "/products/whatsapp",
    accent: "#10B981",
    gradientLight: ["#FFFFFF", "#FFFFFF"],
    gradientDark: ["#000000", "#0A0A0C"],
    borderLight: "#000000",
    borderDark: "#26262A",
  },
  {
    id: "social",
    name: "Social",
    badge: "Schedule",
    image: require("../../../assets/images/products/social.png"),
    route: "/products/social",
    accent: "#EC4899",
    gradientLight: ["#FFFFFF", "#FFFFFF"],
    gradientDark: ["#000000", "#0A0A0C"],
    borderLight: "#000000",
    borderDark: "#26262A",
  },
  {
    id: "voice",
    name: "Voice AI",
    badge: "Calling",
    image: require("../../../assets/images/products/voice.png"),
    route: "/products/voice",
    accent: "#8B5CF6",
    gradientLight: ["#FFFFFF", "#FFFFFF"],
    gradientDark: ["#000000", "#0A0A0C"],
    borderLight: "#000000",
    borderDark: "#26262A",
  },
  {
    id: "crm",
    name: "CRM",
    badge: "Pipelines",
    image: require("../../../assets/images/products/crm.png"),
    route: "/products/crm",
    accent: "#F59E0B",
    gradientLight: ["#FFFFFF", "#FFFFFF"],
    gradientDark: ["#000000", "#0A0A0C"],
    borderLight: "#000000",
    borderDark: "#26262A",
  },
];

export function FiveProductsSection({
  isDark,
  onOpen,
  sectionHeader,
}: FiveProductsSectionProps) {
  const { width: windowWidth } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  // Prominent 3D icon size scaled cleanly for 5 items inside one unified card
  const innerWidth = windowWidth - HOME_SPACING.md * 2 - 20;
  const iconSize = Math.min(50, Math.max(38, Math.round((innerWidth / 5) * 0.68)));

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(style);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header aligned to 16px margin */}
      {sectionHeader && (
        <View style={styles.headerContainer}>{sectionHeader}</View>
      )}

      {/* Single Unified Container View for all 5 AI Products */}
      <View
        style={[
          styles.singleCard,
          {
            backgroundColor: getColors(isDark).card,
            borderWidth: isDark ? 1 : 0,
            borderColor: isDark ? getColors(isDark).cardBorder : "transparent",
          },
          getHomeCardStyle(isDark, "sm"),
        ]}
      >
        <LinearGradient
          colors={[getColors(isDark).card, getColors(isDark).surfaceSecondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        <LinearGradient
          colors={
            isDark
              ? ["rgba(167, 139, 250, 0.16)", "transparent"]
              : ["rgba(255, 255, 255, 0.75)", "transparent"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 0.5 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        <View style={styles.rowContainer}>
          {FIVE_PRODUCTS.map((item) => (
            <Pressable
              key={item.id}
              cssInterop={false}
              onPress={() => {
                triggerHaptic();
                onOpen(item.route);
              }}
              accessibilityRole="button"
              accessibilityLabel={item.name}
              style={({ pressed }) => [
                styles.productItem,
                {
                  transform: [{ scale: pressed && !reducedMotion ? 0.96 : 1 }],
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <View style={styles.iconContainer}>
                <Image
                  source={item.image}
                  style={{ width: iconSize, height: iconSize }}
                  resizeMode="contain"
                />
              </View>

              <Text
                style={[
                  styles.productName,
                  { color: getColors(isDark).textPrimary },
                ]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: HOME_SPACING.md,
  },
  headerContainer: {
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.xxs,
  },
  singleCard: {
    marginHorizontal: HOME_SPACING.md,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 0,
    paddingHorizontal: 10,
    paddingVertical: 12,
    overflow: "hidden",
    position: "relative",
  },
  rowContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 2,
  },
  productItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: HOME_RADIUS.sm,
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  productName: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: -0.2,
    textAlign: "center",
    includeFontPadding: false,
  },
});
