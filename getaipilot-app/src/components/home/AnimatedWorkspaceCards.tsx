import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getColors, HOME_SPACING, HOME_RADIUS, getHomeCardStyle } from '@/theme';

interface AnimatedWorkspaceCardsProps {
  isDark: boolean;
  color: any;
  telemetry: {
    landingPagesCount?: number;
    pagesCount?: number;
    quickFormsCount?: number;
    shortLinksCount?: number;
  } | undefined;
  onOpen: (route: string) => void;
}

export const AnimatedWorkspaceCards: React.FC<AnimatedWorkspaceCardsProps> = ({
  isDark,
  color,
  telemetry,
  onOpen,
}) => {
  const reducedMotion = useReducedMotion();

  const pagesVal = telemetry?.pagesCount ?? telemetry?.landingPagesCount ?? 0;
  const formsVal = telemetry?.quickFormsCount ?? 0;
  const linksVal = telemetry?.shortLinksCount ?? 0;

  const themeColors = getColors(isDark);
  const darkSurface = [themeColors.card, themeColors.surfaceSecondary] as const;

  const items = [
    {
      label: 'Pages',
      value: pagesVal,
      subLine: pagesVal > 0 ? `${pagesVal} published` : '0 published',
      route: '/tools/my-designs',
      image: require('../../../assets/icons/my-design.webp'),
      gradientLight: ['#FFFFFF', '#FFFFFF'] as const,
      gradientDark: darkSurface,
      borderColorLight: 'rgba(15, 23, 42, 0.08)',
      borderColorDark: themeColors.cardBorder,
      accent: isDark ? '#C084FC' : '#7C3AED',
      labelColor: isDark ? '#E9D5FF' : '#5B21B6',
    },
    {
      label: 'Forms',
      value: formsVal,
      // For 0 Forms: "Tap to create your first form" in the accent color
      subLine: formsVal === 0 ? 'Create your first' : `${formsVal} active`,
      route: '/tools/quick-forms',
      image: require('../../../assets/icons/quick-form.webp'),
      gradientLight: ['#FFFFFF', '#FFFFFF'] as const,
      gradientDark: darkSurface,
      borderColorLight: 'rgba(15, 23, 42, 0.08)',
      borderColorDark: themeColors.cardBorder,
      accent: isDark ? '#FBBF24' : '#B45309',
      labelColor: isDark ? '#FEF3C7' : '#92400E',
    },
    {
      label: 'Links',
      value: linksVal,
      subLine: linksVal > 0 ? `${linksVal} live links` : '+1 this week',
      route: '/tools/link-shortener',
      image: require('../../../assets/icons/link-shortner.webp'),
      gradientLight: ['#FFFFFF', '#FFFFFF'] as const,
      gradientDark: darkSurface,
      borderColorLight: 'rgba(15, 23, 42, 0.08)',
      borderColorDark: themeColors.cardBorder,
      accent: isDark ? '#38BDF8' : '#0284C7',
      labelColor: isDark ? '#E0F2FE' : '#075985',
    },
  ];

  return (
    <View style={styles.row}>
      {items.map((item) => {
        const isZero = item.value === 0;

        return (
          <Pressable
            key={item.label}
            cssInterop={false}
            onPress={() => onOpen(item.route)}
            accessibilityRole="button"
            accessibilityLabel={`${isZero ? 'Create' : item.value} ${item.label}. ${item.subLine}`}
            style={({ pressed }) => [
              styles.card,
              getHomeCardStyle(isDark, 'sm'),
              {
                transform: [{ scale: pressed && !reducedMotion ? 0.98 : 1 }],
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            {/* 1. Rich Multi-Stop Gradient Background */}
            <LinearGradient
              colors={isDark ? item.gradientDark : item.gradientLight}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* 2. Specular Top Glass Highlight */}
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(255, 255, 255, 0.14)', 'transparent']
                  : ['rgba(255, 255, 255, 0.65)', 'transparent']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 0.6, y: 0.5 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />

            {/* 3. Subtle Tilted 3D Graphic Image in Corner */}
            <View style={styles.graphicWatermark} pointerEvents="none">
              <Image
                source={item.image}
                style={styles.watermarkImage}
                resizeMode="contain"
              />
            </View>

            {/* 4. Card Content */}
            <View style={styles.cardContent}>
              {/* Top Row: Big Metric or "+ Create" affordance for zero values */}
              <View style={styles.topRow}>
                {isZero ? (
                  <View
                    style={{
                      paddingHorizontal: HOME_SPACING.xs,
                      paddingVertical: 3,
                      borderRadius: HOME_RADIUS.pill,
                      backgroundColor: isDark ? `${item.accent}24` : `${item.accent}16`,
                      borderWidth: 1,
                      borderColor: isDark ? `${item.accent}44` : `${item.accent}30`,
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: item.accent,
                      }}
                    >
                      + Create
                    </Text>
                  </View>
                ) : (
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.metricText,
                      { color: color.text },
                    ]}
                  >
                    {item.value}
                  </Text>
                )}
                <View
                  style={[
                    styles.arrowBadge,
                    {
                      backgroundColor: isDark
                        ? `${item.accent}22`
                        : `${item.accent}18`,
                      borderColor: isDark
                        ? `${item.accent}4D`
                        : `${item.accent}40`,
                    },
                  ]}
                >
                  <Ionicons
                    name="arrow-up"
                    size={11}
                    color={item.accent}
                    style={{ transform: [{ rotate: '45deg' }] }}
                  />
                </View>
              </View>

              {/* Bottom: Accented Label & Small Secondary Line */}
              <View style={styles.bottomBlock}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.labelText,
                    { color: item.labelColor },
                  ]}
                >
                  {item.label}
                </Text>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.subLineText,
                    {
                      color: isZero
                        ? item.accent
                        : isDark
                        ? '#C4BEDB'
                        : '#4A4658',
                      fontWeight: isZero ? '700' : '500',
                    },
                  ]}
                >
                  {item.subLine}
                </Text>
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: HOME_SPACING.xs,
  },
  card: {
    flex: 1,
    minHeight: 82,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  graphicWatermark: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    opacity: 0.2,
    transform: [{ rotate: '-10deg' }],
  },
  watermarkImage: {
    width: 46,
    height: 46,
  },
  cardContent: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 11,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrowBadge: {
    width: 22,
    height: 22,
    borderRadius: HOME_RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  bottomBlock: {
    marginTop: 6,
  },
  metricText: {
    fontSize: 22,
    lineHeight: 25,
    fontWeight: '800',
    letterSpacing: -0.6,
    includeFontPadding: false,
  },
  labelText: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '700',
    marginTop: 2,
    letterSpacing: -0.1,
  },
  subLineText: {
    fontSize: 9.5,
    lineHeight: 13,
    marginTop: 2,
    letterSpacing: -0.1,
  },
});
