import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { openAuthenticatedTemplate } from '@/lib/template-deep-link';
import { HugeiconsIcon } from '@hugeicons/react-native';
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon';
import { soundService } from '../../services/soundFeedbackService';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getColors, HOME_SPACING, HOME_RADIUS, getHomeCardStyle } from '@/theme';

const darkThemeTokens = getColors(true);
const DARK_CARD_GRADIENT = [darkThemeTokens.card, darkThemeTokens.surfaceSecondary] as const;

interface ToolItem {
  id: string;
  name: string;
  desc: string;
  category: string;
  badge: string;
  icon: keyof typeof Ionicons.glyphMap;
  image?: any;
  route: string;
  gradientLight: readonly [string, string];
  gradientDark: readonly [string, string];
  borderColorLight: string;
  borderColorDark: string;
  accentLight: string;
  accentDark: string;
  badgeBgLight: string;
  badgeBgDark: string;
}

const TOOLS_CONFIG: ToolItem[] = [
  {
    id: 'qr',
    name: 'QR Generator',
    desc: 'Custom branded vectors & trackable logos',
    category: 'BRANDING',
    badge: 'FREE',
    icon: 'qr-code',
    image: require('../../../assets/icons/QR-code.webp'),
    route: '/tools/qr-code',
    gradientLight: ['#FFFFFF', '#FFFFFF'] as const,
    gradientDark: DARK_CARD_GRADIENT,
    borderColorLight: 'rgba(15, 23, 42, 0.08)',
    borderColorDark: darkThemeTokens.cardBorder,
    accentLight: '#7E22CE',
    accentDark: '#C084FC',
    badgeBgLight: 'rgba(147, 51, 234, 0.12)',
    badgeBgDark: 'rgba(192, 132, 252, 0.22)',
  },
  {
    id: 'links',
    name: 'Link Shortener',
    desc: 'Custom slugs with real-time click analytics',
    category: 'ANALYTICS',
    badge: 'POPULAR',
    icon: 'link',
    image: require('../../../assets/icons/link-shortner.webp'),
    route: '/tools/link-shortener',
    gradientLight: ['#FFFFFF', '#FFFFFF'] as const,
    gradientDark: DARK_CARD_GRADIENT,
    borderColorLight: 'rgba(15, 23, 42, 0.08)',
    borderColorDark: darkThemeTokens.cardBorder,
    accentLight: '#0284C7',
    accentDark: '#38BDF8',
    badgeBgLight: 'rgba(2, 132, 199, 0.12)',
    badgeBgDark: 'rgba(56, 189, 248, 0.22)',
  },
  {
    id: 'bio',
    name: 'Bio Builder',
    desc: 'Mobile bio link landing pages & templates',
    category: 'PAGES',
    badge: 'FREE',
    icon: 'phone-portrait',
    image: require('../../../assets/icons/bio-template.webp'),
    route: '/tools/bio-templates',
    gradientLight: ['#FFFFFF', '#FFFFFF'] as const,
    gradientDark: DARK_CARD_GRADIENT,
    borderColorLight: 'rgba(15, 23, 42, 0.08)',
    borderColorDark: darkThemeTokens.cardBorder,
    accentLight: '#DB2777',
    accentDark: '#F472B6',
    badgeBgLight: 'rgba(236, 72, 153, 0.12)',
    badgeBgDark: 'rgba(244, 114, 182, 0.22)',
  },
  {
    id: 'forms',
    name: 'QuickForms',
    desc: 'High-converting conversational intake funnels',
    category: 'CONVERSIONS',
    badge: 'NEW',
    icon: 'document-text',
    image: require('../../../assets/icons/quick-form.webp'),
    route: '/tools/quick-forms',
    gradientLight: ['#FFFFFF', '#FFFFFF'] as const,
    gradientDark: DARK_CARD_GRADIENT,
    borderColorLight: 'rgba(15, 23, 42, 0.08)',
    borderColorDark: darkThemeTokens.cardBorder,
    accentLight: '#059669',
    accentDark: '#34D399',
    badgeBgLight: 'rgba(16, 185, 129, 0.12)',
    badgeBgDark: 'rgba(52, 211, 153, 0.22)',
  },
  {
    id: 'file-linker',
    name: 'File Linker',
    desc: 'Instant shareable links for PDFs, docs & media',
    category: 'SHARING',
    badge: 'FREE',
    icon: 'folder-open',
    image: require('../../../assets/icons/file-linker.webp'),
    route: '/tools/file-linker',
    gradientLight: ['#FFFFFF', '#FFFFFF'] as const,
    gradientDark: DARK_CARD_GRADIENT,
    borderColorLight: 'rgba(15, 23, 42, 0.08)',
    borderColorDark: darkThemeTokens.cardBorder,
    accentLight: '#D97706',
    accentDark: '#FBBF24',
    badgeBgLight: 'rgba(217, 119, 6, 0.12)',
    badgeBgDark: 'rgba(251, 191, 36, 0.22)',
  },
];

const CARD_GAP = HOME_SPACING.sm; // 12px

interface AnimatedCreateSectionProps {
  isDark: boolean;
  onOpen: (route: string) => void;
  sectionHeader: React.ReactNode;
}

export function AnimatedCreateSection({
  isDark,
  onOpen,
  sectionHeader,
}: AnimatedCreateSectionProps) {
  const { width: windowWidth } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isUserDragging = useRef(false);
  const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerWidthRef = useRef(windowWidth);
  const contentWidthRef = useRef(0);

  // Compact card width so ~2 cards are visible in the carousel
  const cardWidth = Math.min(220, Math.max(185, Math.round(windowWidth * 0.56)));
  const snapInterval = cardWidth + CARD_GAP;

  const getMaxScrollX = () => {
    const fallbackContentWidth =
      TOOLS_CONFIG.length * cardWidth +
      (TOOLS_CONFIG.length - 1) * CARD_GAP +
      HOME_SPACING.md * 2;
    const cw = contentWidthRef.current > 0 ? contentWidthRef.current : fallbackContentWidth;
    const vw = containerWidthRef.current > 0 ? containerWidthRef.current : windowWidth;
    return Math.max(1, cw - vw);
  };

  const getTargetX = (index: number) => {
    const maxScrollX = getMaxScrollX();
    if (index >= TOOLS_CONFIG.length - 1) return maxScrollX;
    return Math.min(maxScrollX, Math.max(0, Math.round((index / Math.max(1, TOOLS_CONFIG.length - 1)) * maxScrollX)));
  };

  // Subtle auto-sliding timer (every 4.5 seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      if (isUserDragging.current || !scrollViewRef.current) return;

      setActiveIndex((prev) => {
        const next = (prev + 1) % TOOLS_CONFIG.length;
        scrollViewRef.current?.scrollTo({
          x: getTargetX(next),
          animated: true,
        });
        return next;
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [snapInterval, windowWidth, cardWidth]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const layoutW = e.nativeEvent.layoutMeasurement?.width;
    const contentW = e.nativeEvent.contentSize?.width;
    if (layoutW) containerWidthRef.current = layoutW;
    if (contentW) contentWidthRef.current = contentW;

    const maxScrollX = getMaxScrollX();
    const ratio = Math.min(1, Math.max(0, offsetX / maxScrollX));
    const index = Math.round(ratio * (TOOLS_CONFIG.length - 1));
    if (index >= 0 && index < TOOLS_CONFIG.length && index !== activeIndex) {
      setActiveIndex(index);
    }
  };

  const handleScrollBeginDrag = () => {
    isUserDragging.current = true;
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
  };

  const handleScrollEndDrag = () => {
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => {
      isUserDragging.current = false;
    }, 3200);
  };

  const scrollToCard = (index: number) => {
    isUserDragging.current = true;
    setActiveIndex(index);
    scrollViewRef.current?.scrollTo({
      x: getTargetX(index),
      animated: true,
    });
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => {
      isUserDragging.current = false;
    }, 3200);
  };

  return (
    <View style={styles.container}>
      {/* Section Header aligned to 16px */}
      <View style={{ paddingHorizontal: HOME_SPACING.md }}>
        {sectionHeader}
      </View>

      {/* Horizontal Carousel with Snap Scrolling & Peek */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={snapInterval}
        decelerationRate="fast"
        snapToAlignment="start"
        onLayout={(e) => {
          containerWidthRef.current = e.nativeEvent.layout.width;
        }}
        onContentSizeChange={(w) => {
          contentWidthRef.current = w;
        }}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleScroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: HOME_SPACING.md },
        ]}
      >
        {TOOLS_CONFIG.map((tool, index) => {
          const accent = isDark ? tool.accentDark : tool.accentLight;
          const borderColor = isDark ? tool.borderColorDark : tool.borderColorLight;
          const gradientColors = isDark ? tool.gradientDark : tool.gradientLight;

          return (
            <Pressable
              key={tool.id}
              cssInterop={false}
              onPress={() => {
                soundService.play('pop');
                if (tool.id === 'bio') {
                  void openAuthenticatedTemplate('bio-builder');
                  return;
                }
                onOpen(tool.route);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${tool.name}: ${tool.desc}`}
              style={({ pressed }) => [
                styles.card,
                getHomeCardStyle(isDark, 'sm'),
                {
                  width: cardWidth,
                  transform: [{ scale: pressed && !reducedMotion ? 0.98 : 1 }],
                  opacity: pressed ? 0.85 : 1,
                  marginRight: index === TOOLS_CONFIG.length - 1 ? 0 : CARD_GAP,
                },
              ]}
            >
              {/* 1. Dynamic Gradient Surface */}
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* 2. Glass Specular Highlight */}
              <LinearGradient
                colors={
                  isDark
                    ? ['rgba(255, 255, 255, 0.1)', 'transparent']
                    : ['rgba(255, 255, 255, 0.72)', 'transparent']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 0.6, y: 0.55 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />

              {/* 3. Watermark 3D Graphic Asset in Corner */}
              <View style={styles.watermarkContainer} pointerEvents="none">
                {tool.image ? (
                  <Image source={tool.image} style={{ width: 50, height: 50 }} resizeMode="contain" />
                ) : (
                  <Ionicons name={tool.icon} size={52} color={accent} />
                )}
              </View>

              {/* 4. Card Content */}
              <View style={styles.cardContent}>
                {/* Top Row: Elevated Icon + Badge + Arrow */}
                <View style={styles.topRow}>
                  {/* Icon Badge */}
                  <View
                    style={[
                      styles.iconBadge,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255, 255, 255, 0.14)'
                          : '#FFFFFF',
                        borderColor: isDark
                          ? 'rgba(255, 255, 255, 0.18)'
                          : 'rgba(255, 255, 255, 0.9)',
                      },
                    ]}
                  >
                    <Ionicons name={tool.icon} size={16} color={accent} />
                  </View>

                  {/* Right: Unified Semantic Pill Badge + Mini Action Arrow */}
                  <View style={styles.topRightActions}>
                    {(() => {
                      const isFree = tool.badge.toUpperCase() === 'FREE';
                      const badgeBg = isFree
                        ? isDark
                          ? 'rgba(34, 197, 94, 0.16)'
                          : 'rgba(22, 163, 74, 0.12)'
                        : isDark
                          ? 'rgba(196, 181, 253, 0.16)'
                          : 'rgba(108, 85, 197, 0.12)';
                      const badgeBorder = isFree
                        ? isDark
                          ? 'rgba(74, 222, 128, 0.30)'
                          : 'rgba(22, 163, 74, 0.25)'
                        : isDark
                          ? 'rgba(196, 181, 253, 0.30)'
                          : 'rgba(108, 85, 197, 0.25)';
                      const badgeColor = isFree
                        ? isDark
                          ? '#4ADE80'
                          : '#15803D'
                        : isDark
                          ? '#C4B5FD'
                          : '#6C55C5';
                      return (
                        <View
                          style={[
                            styles.pillBadge,
                            {
                              backgroundColor: badgeBg,
                              borderColor: badgeBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.badgeText, { color: badgeColor }]}>
                            {tool.badge}
                          </Text>
                        </View>
                      );
                    })()}

                    <View
                      style={[
                        styles.actionArrow,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.12)'
                            : 'rgba(255, 255, 255, 0.75)',
                          borderColor: isDark
                            ? 'rgba(255, 255, 255, 0.16)'
                            : 'rgba(255, 255, 255, 0.9)',
                        },
                      ]}
                    >
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        size={12}
                        color={accent}
                        strokeWidth={2.4}
                      />
                    </View>
                  </View>
                </View>

                {/* Bottom: Typography with WCAG AA High Contrast Subtitle */}
                <View style={styles.textContainer}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.toolTitle,
                      { color: isDark ? '#FFFFFF' : '#1A1726' },
                    ]}
                  >
                    {tool.name}
                  </Text>
                  <Text
                    numberOfLines={2}
                    ellipsizeMode="tail"
                    style={[
                      styles.toolDesc,
                      { color: isDark ? '#C4BEDB' : '#4A4658' },
                    ]}
                  >
                    {tool.desc}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Pagination Indicator Dots Synced to Scroll Position */}
      <View style={styles.dotsRow}>
        {TOOLS_CONFIG.map((tool, idx) => {
          const isActive = idx === activeIndex;
          return (
            <Pressable
              key={tool.id}
              hitSlop={6}
              onPress={() => scrollToCard(idx)}
              accessibilityRole="button"
              accessibilityLabel={`Slide ${idx + 1} of ${TOOLS_CONFIG.length}`}
              style={[
                styles.dot,
                {
                  width: isActive ? 18 : 6,
                  backgroundColor: isActive
                    ? isDark
                      ? '#A78BFA'
                      : '#7C3AED'
                    : isDark
                      ? 'rgba(255, 255, 255, 0.22)'
                      : 'rgba(0, 0, 0, 0.16)',
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: HOME_SPACING.sm,
  },
  scrollContent: {
    paddingBottom: 4,
  },
  card: {
    height: 132,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  cardContent: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  watermarkContainer: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    opacity: 0.22,
    transform: [{ rotate: '-12deg' }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  actionArrow: {
    width: 22,
    height: 22,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  textContainer: {
    marginTop: 8,
    paddingRight: 72,
  },
  toolTitle: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
    letterSpacing: -0.25,
  },
  toolDesc: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: -0.1,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 4,
  },
  dot: {
    height: 5,
    borderRadius: 2.5,
  },
});
