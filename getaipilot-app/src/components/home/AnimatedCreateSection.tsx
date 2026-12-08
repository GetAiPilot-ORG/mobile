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
import { HOME_SPACING, HOME_RADIUS } from '@/theme/homeTokens';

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
  shadowColor: string;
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
    gradientLight: ['#F3E8FF', '#E9D5FF'] as const,
    gradientDark: ['#281442', '#180B28'] as const,
    borderColorLight: 'rgba(147, 51, 234, 0.25)',
    borderColorDark: 'rgba(192, 132, 252, 0.32)',
    accentLight: '#7E22CE',
    accentDark: '#C084FC',
    badgeBgLight: 'rgba(147, 51, 234, 0.12)',
    badgeBgDark: 'rgba(192, 132, 252, 0.22)',
    shadowColor: '#9333EA',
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
    gradientLight: ['#E0F2FE', '#BAE6FD'] as const,
    gradientDark: ['#082F49', '#041C2C'] as const,
    borderColorLight: 'rgba(2, 132, 199, 0.25)',
    borderColorDark: 'rgba(56, 189, 248, 0.32)',
    accentLight: '#0284C7',
    accentDark: '#38BDF8',
    badgeBgLight: 'rgba(2, 132, 199, 0.12)',
    badgeBgDark: 'rgba(56, 189, 248, 0.22)',
    shadowColor: '#0284C7',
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
    gradientLight: ['#FDF2F8', '#FBCFE8'] as const,
    gradientDark: ['#3D122B', '#240A1A'] as const,
    borderColorLight: 'rgba(236, 72, 153, 0.25)',
    borderColorDark: 'rgba(244, 114, 182, 0.32)',
    accentLight: '#DB2777',
    accentDark: '#F472B6',
    badgeBgLight: 'rgba(236, 72, 153, 0.12)',
    badgeBgDark: 'rgba(244, 114, 182, 0.22)',
    shadowColor: '#EC4899',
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
    gradientLight: ['#ECFDF5', '#A7F3D0'] as const,
    gradientDark: ['#063323', '#031F15'] as const,
    borderColorLight: 'rgba(16, 185, 129, 0.25)',
    borderColorDark: 'rgba(52, 211, 153, 0.32)',
    accentLight: '#059669',
    accentDark: '#34D399',
    badgeBgLight: 'rgba(16, 185, 129, 0.12)',
    badgeBgDark: 'rgba(52, 211, 153, 0.22)',
    shadowColor: '#10B981',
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
    gradientLight: ['#FEF3C7', '#FDE68A'] as const,
    gradientDark: ['#3B2305', '#211303'] as const,
    borderColorLight: 'rgba(217, 119, 6, 0.25)',
    borderColorDark: 'rgba(251, 191, 36, 0.32)',
    accentLight: '#D97706',
    accentDark: '#FBBF24',
    badgeBgLight: 'rgba(217, 119, 6, 0.12)',
    badgeBgDark: 'rgba(251, 191, 36, 0.22)',
    shadowColor: '#F59E0B',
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
                {
                  width: cardWidth,
                  borderColor: borderColor,
                  shadowColor: tool.shadowColor,
                  shadowOpacity: isDark ? 0.35 : 0.12,
                  transform: [{ scale: pressed && !reducedMotion ? 0.97 : 1 }],
                  opacity: pressed ? 0.92 : 1,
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

                  {/* Right: Pill Badge + Mini Action Arrow */}
                  <View style={styles.topRightActions}>
                    <View
                      style={[
                        styles.pillBadge,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.1)'
                            : 'rgba(255, 255, 255, 0.75)',
                          borderColor: isDark
                            ? 'rgba(255, 255, 255, 0.14)'
                            : 'rgba(255, 255, 255, 0.9)',
                        },
                      ]}
                    >
                      <Text style={[styles.badgeText, { color: accent }]}>
                        {tool.badge}
                      </Text>
                    </View>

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
    minHeight: 104,
    borderRadius: 18,
    borderWidth: 0.1,
    position: 'relative',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 3,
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
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pillBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    borderWidth: 0.8,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  actionArrow: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.8,
  },
  textContainer: {
    marginTop: 8,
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
