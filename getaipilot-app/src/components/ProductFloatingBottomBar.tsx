import { useReducedMotion } from '@/hooks/useReducedMotion';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutAnimation,
  LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from '@/utils/haptics';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { TabMotion, TabTransitionView } from './TabMotion';

export { TabTransitionView };

export type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

export interface ProductTabItem {
  key: string;
  label: string;
  activeIcon: IoniconsName;
  inactiveIcon: IoniconsName;
  badge?: number | string;
  description?: string;
}

export interface ProductFloatingBottomBarProps {
  items: ProductTabItem[];
  activeKey: string;
  onChangeTab: (key: string) => void;
  accentColor?: string;
  moreMenuTitle?: string;
  moreTabLabel?: string;
  moreTabActiveIcon?: IoniconsName;
  moreTabInactiveIcon?: IoniconsName;
  pinPrimaryTabs?: boolean;
}

const tabSpringAnimation = {
  duration: 180,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: {
    type: LayoutAnimation.Types.easeInEaseOut,
  },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

export const ProductFloatingBottomBar: React.FC<ProductFloatingBottomBarProps> = ({
  items,
  activeKey,
  onChangeTab,
  accentColor,
  moreMenuTitle = 'More Options',
  moreTabLabel = 'More',
  moreTabActiveIcon = 'apps',
  moreTabInactiveIcon = 'apps-outline',
  pinPrimaryTabs = false,
}) => {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const reducedMotion = useReducedMotion();

  const [isMoreModalVisible, setIsMoreModalVisible] = useState(false);
  const [slotsRowWidth, setSlotsRowWidth] = useState(0);
  const [pillTranslateX] = useState(() => new Animated.Value(0));
  const pillInitializedRef = useRef(false);

  // Bottom floating offset based on safe area + generous breathing margin
  const bottomOffset = Math.max(insets.bottom + 24, 38);
  const productColor = accentColor || colors.primary;
  const activeColor = isDark ? colors.textPrimary : productColor;
  const isHex6 = /^#[0-9A-Fa-f]{6}$/.test(productColor);
  const activePillBg = isHex6
    ? (isDark ? `${productColor}33` : `${productColor}1A`)
    : colors.accentSoft;
  const activePillBorder = isHex6
    ? `${productColor}${isDark ? '66' : '45'}`
    : productColor;

  const hasOverflow = items.length > 5;

  let visibleItems: (
    | ProductTabItem
    | {
      key: string;
      label: string;
      activeIcon: IoniconsName;
      inactiveIcon: IoniconsName;
      description?: string;
      badge?: number | string;
    }
  )[];
  let overflowItems: ProductTabItem[];

  const moreTabItem = {
    key: '__more__',
    label: moreTabLabel,
    activeIcon: moreTabActiveIcon as IoniconsName,
    inactiveIcon: moreTabInactiveIcon as IoniconsName,
    description: 'All additional tools and services',
  };

  if (hasOverflow) {
    const defaultPrimary = items.slice(0, 4);
    const activeItem = items.find((i) => i.key === activeKey);
    const isPrimaryActive = defaultPrimary.some((i) => i.key === activeKey);

    if (!pinPrimaryTabs && !isPrimaryActive && activeItem) {
      visibleItems = [...items.slice(0, 3), activeItem, moreTabItem];
      overflowItems = items.filter(
        (item) => !visibleItems.some((v) => v.key === item.key)
      );
    } else {
      visibleItems = [...defaultPrimary, moreTabItem];
      overflowItems = items.slice(4);
    }
  } else {
    visibleItems = items;
    overflowItems = [];
  }

  const isOverflowActive = overflowItems.some((item) => item.key === activeKey);

  const activeVisibleIndex = visibleItems.findIndex((item) =>
    item.key === '__more__' ? isOverflowActive : item.key === activeKey
  );
  const hasActiveMatch = activeVisibleIndex >= 0;
  const slotGap = 6;
  const slotCount = visibleItems.length;
  const slotWidth =
    slotsRowWidth > 0 && slotCount > 0
      ? (slotsRowWidth - slotGap * (slotCount - 1)) / slotCount
      : 0;

  useEffect(() => {
    if (slotWidth <= 0 || !hasActiveMatch) return;
    const targetX = activeVisibleIndex * (slotWidth + slotGap);

    if (!pillInitializedRef.current || reducedMotion) {
      pillTranslateX.setValue(targetX);
      pillInitializedRef.current = true;
      return;
    }

    Animated.spring(pillTranslateX, {
      toValue: targetX,
      tension: 220,
      friction: 24,
      useNativeDriver: true,
    }).start();
  }, [activeVisibleIndex, hasActiveMatch, slotWidth, reducedMotion, pillTranslateX]);

  const handleSlotsRowLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - slotsRowWidth) >= 0.5) {
      setSlotsRowWidth(w);
    }
  };

  const handleSelectOverflowItem = (key: string) => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setIsMoreModalVisible(false);
    if (!reducedMotion) LayoutAnimation.configureNext(tabSpringAnimation);
    onChangeTab(key);
  };

  const tabBarBackground = colors.card;

  const tabBarShadow = Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: isDark ? 0.65 : 0.20,
      shadowRadius: 16,
    },
    android: {
      elevation: isDark ? 14 : 10,
      shadowColor: '#000000',
    },
    web: {
      overflow: 'visible',
      boxShadow: isDark
        ? '0 0 28px rgba(0, 0, 0, 0.65)'
        : '0 0 24px rgba(0, 0, 0, 0.20)',
    } as ViewStyle,
    default: {},
  });

  return (
    <View style={styles.dockRoot} pointerEvents="box-none">
      <LinearGradient
        colors={
          isDark
            ? ['rgba(10, 11, 15, 0)', 'rgba(10, 11, 15, 0.88)', '#0A0B0F']
            : ['rgba(246, 247, 249, 0)', 'rgba(246, 247, 249, 0.88)', '#F6F7F9']
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: bottomOffset + 84,
        }}
        pointerEvents="none"
      />
      {/* Floating Pill Control Bar */}
      <View style={[styles.floatingWrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
        <View
          style={[
            styles.tabBarShadowWrapper,
            Platform.OS === 'android'
              ? { backgroundColor: tabBarBackground }
              : undefined,
            tabBarShadow,
          ]}
        >
          <View
            style={[
              styles.tabBarContainer,
              {
                backgroundColor: Platform.OS === 'android'
                  ? tabBarBackground
                  : isDark
                    ? 'rgba(19, 21, 28, 0.88)'
                    : 'rgba(255, 255, 255, 0.88)',
                borderWidth: 1,
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.06)'
                  : 'rgba(0, 0, 0, 0.08)',
                ...(Platform.OS === 'web'
                  ? ({
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                  } as any)
                  : {}),
              },
            ]}
          >
          <BlurView
            intensity={isDark ? 45 : 65}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <LinearGradient
            colors={
              isDark
                ? ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0.02)', 'transparent']
                : ['rgba(255, 255, 255, 0.72)', 'rgba(255, 255, 255, 0.18)', 'transparent']
            }
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View
            pointerEvents="none"
            style={[
              styles.glassTopRim,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.22)'
                  : 'rgba(255, 255, 255, 0.85)',
              },
            ]}
          />
          <View style={styles.slotsRow} onLayout={handleSlotsRowLayout}>
            {slotWidth > 0 && hasActiveMatch && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.slidingPill,
                  {
                    width: slotWidth,
                    backgroundColor: activePillBg,
                    borderWidth: 0,
                    transform: [{ translateX: pillTranslateX }],
                  },
                ]}
              />
            )}
            {visibleItems.map((item) => {
              const isMoreTab = item.key === '__more__';
              const isFocused = isMoreTab ? isOverflowActive : activeKey === item.key;
              const iconName = isFocused ? item.activeIcon : item.inactiveIcon;
              const displayLabel =
                isMoreTab && isOverflowActive
                  ? overflowItems.find((o) => o.key === activeKey)?.label || item.label
                  : item.label;

              const onPress = () => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }

                if (isMoreTab) {
                  setIsMoreModalVisible(true);
                } else {
                  if (!reducedMotion) LayoutAnimation.configureNext(tabSpringAnimation);
                  onChangeTab(item.key);
                }
              };

              return (
                <View key={item.key} style={styles.tabSlot}>
                  <TabMotion active={isFocused} style={styles.tabMotionFill}>
                    <Pressable
                      cssInterop={false}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isFocused }}
                      accessibilityLabel={item.label}
                      onPress={onPress}
                      style={({ pressed }) => [
                        styles.tabButton,
                        isFocused && slotWidth <= 0
                          ? [
                              styles.tabButtonActive,
                              {
                                backgroundColor: activePillBg,
                                borderColor: activePillBorder,
                              },
                            ]
                          : styles.tabButtonInactive,
                        pressed && { opacity: 0.78, transform: [{ scale: 0.96 }] },
                      ]}
                    >
                      <View style={styles.iconWrap}>
                        <Ionicons
                          name={iconName}
                          size={19}
                          color={isFocused ? activeColor : colors.textMuted}
                        />
                        {'badge' in item && item.badge ? (
                          <View
                            style={[
                              styles.badgeDot,
                              { backgroundColor: productColor },
                            ]}
                          >
                            <Text style={styles.badgeDotText}>
                              {item.badge}
                            </Text>
                          </View>
                        ) : isMoreTab && isOverflowActive ? (
                          <View
                            style={[
                              styles.moreActiveDot,
                              { backgroundColor: productColor },
                            ]}
                          />
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.tabLabel,
                          {
                            color: isFocused ? activeColor : colors.textMuted,
                            fontWeight: isFocused ? '700' : '500',
                          },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                        maxFontSizeMultiplier={1.25}
                      >
                        {displayLabel}
                      </Text>
                    </Pressable>
                  </TabMotion>
                </View>
              );
            })}
          </View>
        </View>
        </View>
      </View>

      {/* Pop-up Menu Modal for Overflow items (> 5 items) */}
      {hasOverflow && (
        <Modal
          visible={isMoreModalVisible}
          transparent
          animationType={reducedMotion ? "none" : "fade"}
          onRequestClose={() => setIsMoreModalVisible(false)}
        >
          <Pressable
            cssInterop={false}
            style={styles.modalOverlay}
            onPress={() => setIsMoreModalVisible(false)}
          >
            <Pressable
              cssInterop={false}
              onPress={(e) => e.stopPropagation()}
              style={[
                styles.modalContainer,
                {
                  bottom: bottomOffset + 68,
                  borderColor: isDark ? colors.cardBorder : 'rgba(0, 0, 0, 0.08)',
                },
              ]}
            >
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        backgroundColor: colors.card,
                      },
                    ]}
                  />

                  <View
                    style={[
                      styles.modalHeader,
                      {
                        borderBottomColor: isDark
                          ? colors.divider
                          : 'rgba(0, 0, 0, 0.06)',
                      },
                    ]}
                  >
                    <View style={styles.modalHeaderTitleRow}>
                      <View
                        style={[
                          styles.modalHeaderIconBox,
                          {
                            backgroundColor: isHex6 ? `${productColor}18` : colors.accentSoft,
                          },
                        ]}
                      >
                        <Ionicons name="grid" size={16} color={productColor} />
                      </View>
                      <Text
                        style={[
                          styles.modalHeaderTitle,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {moreMenuTitle}
                      </Text>
                    </View>
                    <Pressable
                      cssInterop={false}
                      onPress={() => setIsMoreModalVisible(false)}
                      style={styles.modalCloseButton}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel="Close menu"
                    >
                      <Ionicons
                        name="close"
                        size={18}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                  </View>

                  <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                    {overflowItems.map((item, idx) => {
                      const isItemActive = activeKey === item.key;
                      return (
                        <Pressable
                          key={item.key}
                          style={[
                            styles.modalItemRow,
                            isItemActive && {
                              backgroundColor: activePillBg,
                            },
                            idx < overflowItems.length - 1 && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: isDark
                                ? 'rgba(255, 255, 255, 0.06)'
                                : 'rgba(0, 0, 0, 0.05)',
                            },
                          ]}
                          onPress={() => handleSelectOverflowItem(item.key)}
                        >
                          <View
                            style={[
                              styles.modalItemIconBox,
                              {
                                backgroundColor: isItemActive
                                  ? (isDark ? 'rgba(0, 0, 0, 0.08)' : 'rgba(0, 0, 0, 0.08)')
                                  : isDark
                                    ? 'rgba(255, 255, 255, 0.06)'
                                    : 'rgba(0, 0, 0, 0.04)',
                              },
                            ]}
                          >
                            <Ionicons
                              name={isItemActive ? item.activeIcon : item.inactiveIcon}
                              size={18}
                              color={isItemActive ? activeColor : isDark ? '#ACA6BB' : '#64748B'}
                            />
                          </View>

                          <View style={styles.modalItemTextCol}>
                            <Text
                              style={[
                                styles.modalItemLabel,
                                {
                                  color: isItemActive
                                    ? activeColor
                                    : isDark
                                      ? '#FFFFFF'
                                      : '#0F172A',
                                },
                                isItemActive && { fontWeight: '700' },
                              ]}
                            >
                              {item.label}
                            </Text>
                            {item.description ? (
                              <Text
                                style={styles.modalItemDesc}
                                numberOfLines={1}
                              >
                                {item.description}
                              </Text>
                            ) : null}
                          </View>

                          {isItemActive ? (
                            <Ionicons
                              name="checkmark-circle"
                              size={18}
                              color={activeColor}
                            />
                          ) : (
                            <Ionicons
                              name="chevron-forward"
                              size={14}
                              color={isDark ? '#4B5563' : '#CBD5E1'}
                            />
                          )}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  dockRoot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  backdropWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  floatingWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 10000,
  },
  tabBarShadowWrapper: {
    width: '100%',
    maxWidth: 440,
    borderRadius: HOME_RADIUS.pill,
    overflow: 'visible',
  },
  tabBarContainer: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    height: 64,
    borderRadius: HOME_RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  glassTopRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    zIndex: 2,
  },
  slotsRow: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    gap: 6,
    zIndex: 3,
  },
  slidingPill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: HOME_RADIUS.pill,
  },
  tabSlot: {
    flex: 1,
    minWidth: 0,
    zIndex: 1,
  },
  tabMotionFill: {
    width: '100%',
  },
  tabButton: {
    width: '100%',
    minHeight: 48,
    height: 52,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    gap: 3,
  },
  tabButtonActive: {
    borderWidth: 1,
  },
  tabButtonInactive: {
    backgroundColor: 'transparent',
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: -0.1,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: -4,
    right: -9,
    borderRadius: HOME_RADIUS.sm,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDotText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  moreActiveDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.22)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContainer: {
    position: 'absolute',
    left: 20,
    right: 20,
    maxWidth: 380,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0,
    padding: 16,
    maxHeight: 340,
    overflow: 'hidden',

  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalHeaderIconBox: {
    width: 28,
    height: 28,
    borderRadius: HOME_RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalScroll: {
    flexGrow: 0,
    zIndex: 10,
  },
  modalItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: HOME_RADIUS.card,
    gap: 10,
  },
  modalItemIconBox: {
    width: 34,
    height: 34,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalItemTextCol: {
    flex: 1,
  },
  modalItemLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  modalItemDesc: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 2,
  },
});
