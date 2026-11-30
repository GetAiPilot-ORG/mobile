import { useReducedMotion } from '@/hooks/useReducedMotion';
import React, { useState } from 'react';
import {
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme, getColors } from '@/theme';
import { TabMotion } from './TabMotion';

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

  // Bottom floating offset based on safe area
  const bottomOffset = Math.max(insets.bottom, 12);
  const activeColor = accentColor || colors.primary;
  const isHex6 = /^#[0-9A-Fa-f]{6}$/.test(activeColor);
  const activePillBg = isHex6 ? `${activeColor}${isDark ? '26' : '18'}` : colors.accentSoft;
  const activePillBorder = isHex6 ? `${activeColor}${isDark ? '55' : '38'}` : activeColor;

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

  const handleSelectOverflowItem = (key: string) => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setIsMoreModalVisible(false);
    if (!reducedMotion) LayoutAnimation.configureNext(tabSpringAnimation);
    onChangeTab(key);
  };

  return (
    <View style={styles.dockRoot} pointerEvents="box-none">
      {/* Floating Pill Control Bar */}
      <View style={[styles.floatingWrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
        <View
          style={[
            styles.tabBarContainer,
            {
              backgroundColor: isDark
                ? 'rgba(20, 19, 28, 0.94)'
                : 'rgba(255, 255, 255, 0.96)',
              borderWidth: 1,
              borderColor: isDark
                ? 'rgba(255, 255, 255, 0.12)'
                : 'rgba(15, 23, 42, 0.08)',
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: isDark ? 0.42 : 0.12,
              shadowRadius: 22,
              elevation: 10,
            },
          ]}
        >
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
                <TabMotion active={isFocused}>
                  <Pressable
                    cssInterop={false}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isFocused }}
                    accessibilityLabel={item.label}
                    onPress={onPress}
                    style={({ pressed }) => [
                      styles.tabButton,
                      isFocused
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
                            { backgroundColor: activeColor },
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
                            { backgroundColor: activeColor },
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

      {/* Pop-up Menu Modal for Overflow items (> 5 items) */}
      {hasOverflow && (
        <Modal
          visible={isMoreModalVisible}
          transparent
          animationType={reducedMotion ? "none" : "fade"}
          onRequestClose={() => setIsMoreModalVisible(false)}
        >
          <TouchableWithoutFeedback onPress={() => setIsMoreModalVisible(false)}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback>
                <View
                  style={[
                    styles.modalContainer,
                    {
                      bottom: bottomOffset + 68,
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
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
                          ? 'rgba(255, 255, 255, 0.08)'
                          : 'rgba(0, 0, 0, 0.06)',
                      },
                    ]}
                  >
                    <View style={styles.modalHeaderTitleRow}>
                      <View
                        style={[
                          styles.modalHeaderIconBox,
                          { backgroundColor: `${activeColor}18` },
                        ]}
                      >
                        <Ionicons name="grid" size={16} color={activeColor} />
                      </View>
                      <Text
                        style={[
                          styles.modalHeaderTitle,
                          { color: isDark ? '#FFFFFF' : '#0F172A' },
                        ]}
                      >
                        {moreMenuTitle}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setIsMoreModalVisible(false)}
                      style={styles.modalCloseButton}
                      hitSlop={8}
                    >
                      <Ionicons
                        name="close"
                        size={18}
                        color={isDark ? '#ACA6BB' : '#64748B'}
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
                              backgroundColor: `${activeColor}15`,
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
                                  ? `${activeColor}20`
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
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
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
    left: 12,
    right: 12,
    alignItems: 'center',
    zIndex: 10000,
  },
  tabBarContainer: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'center',
    height: 62,
    borderRadius: 31,
    paddingHorizontal: 6,
    paddingVertical: 5,
    overflow: 'hidden',
    gap: 4,
  },
  tabSlot: {
    flex: 1,
    minWidth: 0,
  },
  tabButton: {
    width: '100%',
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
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
    borderRadius: 8,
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
    backgroundColor: 'rgba(20, 19, 27, 0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContainer: {
    position: 'absolute',
    left: 20,
    right: 20,
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 0,
    padding: 16,
    maxHeight: 340,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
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
    borderRadius: 8,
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
    borderRadius: 12,
    gap: 10,
  },
  modalItemIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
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
