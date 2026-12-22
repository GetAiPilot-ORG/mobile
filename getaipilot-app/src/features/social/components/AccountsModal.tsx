import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

interface AccountsModalProps {
  visible: boolean;
  accounts: any;
  onClose: () => void;
  onDisconnect?: (provider: string, accountId?: string) => Promise<void>;
  onOpenConnectModal?: () => void;
  isLoading?: boolean;
}

export const AccountsModal: React.FC<AccountsModalProps> = ({
  visible,
  accounts,
  onClose,
  onDisconnect,
  onOpenConnectModal,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const translateY = useRef(new Animated.Value(0)).current;
  const sheetHeight = useRef(new Animated.Value(0)).current;
  const isExpandedRef = useRef(isExpanded);
  isExpandedRef.current = isExpanded;
  const compactHeightRef = useRef(Math.round(windowHeight * 0.55));
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (visible) {
      setIsExpanded(false);
      translateY.setValue(0);
      sheetHeight.setValue(0);
    }
  }, [visible, translateY, sheetHeight]);

  const closeWithSlide = () => {
    Animated.timing(translateY, {
      toValue: windowHeight,
      duration: 200,
      useNativeDriver: false,
    }).start(() => {
      translateY.setValue(0);
      sheetHeight.setValue(0);
      setIsExpanded(false);
      onClose();
    });
  };

  const expandToFullScreen = () => {
    setIsExpanded(true);
    Animated.parallel([
      Animated.spring(sheetHeight, {
        toValue: windowHeight,
        damping: 22,
        stiffness: 240,
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 22,
        stiffness: 240,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const collapseToCompact = () => {
    Animated.parallel([
      Animated.spring(sheetHeight, {
        toValue: compactHeightRef.current,
        damping: 22,
        stiffness: 240,
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 22,
        stiffness: 240,
        useNativeDriver: false,
      }),
    ]).start(() => {
      setIsExpanded(false);
      sheetHeight.setValue(0);
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onPanResponderTerminationRequest: () => true,
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 6,
        onPanResponderGrant: () => {
          isDraggingRef.current = true;
        },
        onPanResponderMove: (_, gesture) => {
          const compactH = compactHeightRef.current;
          if (isExpandedRef.current) {
            if (gesture.dy <= 0) {
              sheetHeight.setValue(windowHeight);
              translateY.setValue(0);
              return;
            }
            const nextH = windowHeight - gesture.dy;
            if (nextH >= compactH) {
              sheetHeight.setValue(nextH);
              translateY.setValue(0);
            } else {
              sheetHeight.setValue(compactH);
              translateY.setValue(compactH - nextH);
            }
            return;
          }

          // Compact mode
          if (gesture.dy < 0) {
            // Dragging UP: grow height from the bottom edge (never detach from bottom)
            translateY.setValue(0);
            sheetHeight.setValue(Math.min(windowHeight, compactH + Math.abs(gesture.dy)));
          } else {
            // Dragging DOWN: slide down to dismiss
            sheetHeight.setValue(0);
            translateY.setValue(gesture.dy);
          }
        },
        onPanResponderRelease: (_, gesture) => {
          isDraggingRef.current = false;
          const { dy, vy } = gesture;

          // Swipe up -> expand to full screen
          if (dy < -45 || vy < -0.5) {
            if (Platform.OS !== 'web') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            expandToFullScreen();
            return;
          }

          // Swipe down when expanded -> collapse or close if strong swipe
          if (isExpandedRef.current) {
            if (dy > 200 || vy > 1.2) {
              closeWithSlide();
              return;
            }
            if (dy > 55 || vy > 0.45) {
              if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              collapseToCompact();
              return;
            }
            expandToFullScreen();
            return;
          }

          // Swipe down when compact -> close modal
          if (dy > 75 || vy > 0.6) {
            if (Platform.OS !== 'web') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            closeWithSlide();
            return;
          }

          collapseToCompact();
        },
        onPanResponderTerminate: () => {
          isDraggingRef.current = false;
          if (isExpandedRef.current) {
            expandToFullScreen();
          } else {
            collapseToCompact();
          }
        },
      }),
    [windowHeight]
  );

  if (!visible) return null;

  // Flatten accounts from groups or list
  const accountList: any[] = [];
  if (Array.isArray(accounts)) {
    accountList.push(...accounts);
  } else if (accounts && typeof accounts === 'object') {
    Object.entries(accounts).forEach(([key, val]) => {
      if (Array.isArray(val)) {
        accountList.push(...val);
      } else if (val && typeof val === 'object' && (val as any).connected) {
        accountList.push({ ...(val as any), provider: key });
      }
    });
  }

  const getProviderIcon = (provider: string) => {
    const p = (provider || '').toLowerCase();
    if (p.includes('instagram')) return { icon: 'logo-instagram' as const, color: '#EC4899' };
    if (p.includes('threads')) return { icon: 'at-circle' as const, color: '#1C1A25' };
    if (p.includes('youtube')) return { icon: 'logo-youtube' as const, color: '#EF4444' };
    if (p.includes('facebook')) return { icon: 'logo-facebook' as const, color: '#6C55C5' };
    if (p.includes('twitter') || p.includes('x')) return { icon: 'logo-twitter' as const, color: '#38BDF8' };
    if (p.includes('linkedin')) return { icon: 'logo-linkedin' as const, color: '#0A66C2' };
    if (p.includes('bluesky')) return { icon: 'cloudy' as const, color: '#0285FF' };
    if (p.includes('mastodon')) return { icon: 'logo-mastodon' as const, color: '#6364FF' };
    if (p.includes('reddit')) return { icon: 'logo-reddit' as const, color: '#FF4500' };
    if (p.includes('google')) return { icon: 'business-outline' as const, color: '#4285F4' };
    if (p.includes('pinterest')) return { icon: 'logo-pinterest' as const, color: '#E60023' };
    return { icon: 'globe-outline' as const, color: '#8E8E93' };
  };

  const handleDisconnectPress = (acc: any, username: string, provider: string) => {
    const accountId = acc.id || acc.accountId || acc.account_id || acc.pageId || acc.page_id;
    const targetKey = accountId || provider;

    const executeDisconnect = async () => {
      if (!onDisconnect) return;
      try {
        setDisconnectingId(targetKey);
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
        await onDisconnect(provider, accountId);
      } catch (err: any) {
        Alert.alert('Disconnect Failed', err?.message || 'Could not disconnect channel. Please try again.');
      } finally {
        setDisconnectingId(null);
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Are you sure you want to disconnect ${username} (${provider.toUpperCase()})?`)) {
        executeDisconnect();
      }
    } else {
      Alert.alert(
        'Disconnect Channel',
        `Are you sure you want to disconnect ${username} (${provider.toUpperCase()})?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Disconnect', style: 'destructive', onPress: executeDisconnect },
        ]
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View
          onLayout={(e) => {
            if (!isExpandedRef.current && !isDraggingRef.current) {
              const h = e.nativeEvent.layout.height;
              if (h > 100) compactHeightRef.current = h;
            }
          }}
          style={[
            styles.modalCard,
            isDark ? styles.modalCardDark : styles.modalCardLight,
            { paddingBottom: Math.max(insets.bottom, 20) },
            { minHeight: sheetHeight },
            isExpanded && {
              height: windowHeight,
              maxHeight: '100%',
              borderTopLeftRadius: 0,
              borderTopRightRadius: 0,
              paddingTop: Math.max(insets.top, 12),
            },
            { transform: [{ translateY }] },
          ]}
        >
          {/* Drag Handle + Header (Swipe up to expand, swipe down to collapse/close) */}
          <View {...panResponder.panHandlers}>
            <Pressable
              cssInterop={false}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                if (isExpanded) {
                  collapseToCompact();
                } else {
                  expandToFullScreen();
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={isExpanded ? 'Collapse channels sheet' : 'Expand channels sheet to full screen'}
              style={styles.dragHandleTouch}
            >
              <View
                style={[
                  styles.dragHandle,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : '#D5D1E3' },
                ]}
              />
            </Pressable>

            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={[styles.iconWrap, { backgroundColor: isDark ? 'rgba(108, 85, 197, 0.15)' : '#F5F3FB' }]}>
                  <Ionicons name="link-outline" size={18} color="#6C55C5" />
                </View>
                <Text style={[styles.title, isDark ? styles.textLight : styles.textDark]}>
                  Connected Channels
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                  onClose();
                }}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color={isDark ? '#ACA6BB' : '#696575'} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={[styles.scrollBody, isExpanded && { flex: 1, maxHeight: undefined }]}
            showsVerticalScrollIndicator={false}
          >
            {accountList.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="cloud-offline-outline" size={40} color={isDark ? '#696575' : '#E9E6F2'} />
                <Text style={[styles.emptyText, isDark ? styles.textLight : styles.textDark]}>
                  No active channels connected
                </Text>
                <Text style={[styles.emptySub, { color: isDark ? '#8E8E93' : '#696575' }]}>
                  Connect your Instagram, Threads, YouTube, Facebook, LinkedIn or X channels to start broadcasting.
                </Text>
                {onOpenConnectModal && (
                  <Pressable
                    onPress={() => {
                      onClose();
                      onOpenConnectModal();
                    }}
                    style={[styles.emptyConnectBtn, { backgroundColor: colors.buttonPrimary }]}
                  >
                    <Ionicons name="add-circle-outline" size={18} color={colors.buttonPrimaryForeground} />
                    <Text style={[styles.emptyConnectBtnText, { color: colors.buttonPrimaryForeground }]}>Connect a Channel</Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <>
                {accountList.map((acc, index) => {
                  const isLive = acc.connected !== false;
                  const username = acc.username || acc.name || acc.channelTitle || 'Connected Account';
                  const provider = acc.provider || acc.platform || 'channel';
                  const followers = acc.followers || acc.subscriberCount;
                  const provInfo = getProviderIcon(provider);
                  const accountId = acc.id || acc.accountId || acc.account_id || acc.pageId || acc.page_id;
                  const targetKey = accountId || provider;
                  const isDisconnectingThis = disconnectingId === targetKey;

                  return (
                    <View
                      key={index}
                      style={[
                        styles.accountCard,
                        isDark ? styles.accountCardDark : styles.accountCardLight,
                      ]}
                    >
                      <View style={styles.cardLeft}>
                        {acc.profilePicture || acc.profile_picture_url || acc.thumbnailUrl ? (
                          <Image
                            source={{ uri: acc.profilePicture || acc.profile_picture_url || acc.thumbnailUrl }}
                            style={styles.avatar}
                          />
                        ) : (
                          <View style={[styles.avatarPlaceholder, { backgroundColor: provInfo.color }]}>
                            <Text style={styles.avatarInitial}>{username[0]?.toUpperCase()}</Text>
                          </View>
                        )}
                        <View style={styles.infoCol}>
                          <View style={styles.nameRow}>
                            <Text
                              style={[styles.accountName, isDark ? styles.textLight : styles.textDark]}
                              numberOfLines={1}
                            >
                              {username}
                            </Text>
                            <View
                              style={[
                                styles.liveDot,
                                { backgroundColor: isLive ? '#22C55E' : '#EF4444' },
                              ]}
                            />
                          </View>
                          <Text style={[styles.providerSubText, { color: isDark ? '#8E8E93' : '#696575' }]}>
                            {provider.charAt(0).toUpperCase() + provider.slice(1).toLowerCase()}
                            {followers != null ? ` · ${Number(followers).toLocaleString()} audience` : ''}
                          </Text>
                        </View>
                      </View>

                      {/* Disconnect Action Button */}
                      {onDisconnect && (
                        <Pressable
                          onPress={() => handleDisconnectPress(acc, username, provider)}
                          disabled={isDisconnectingThis}
                          style={[
                            styles.disconnectBtn,
                            isDisconnectingThis && { opacity: 0.6 },
                          ]}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel={`Disconnect ${username}`}
                        >
                          {isDisconnectingThis ? (
                            <ActivityIndicator size="small" color="#EF4444" />
                          ) : (
                            <View style={styles.disconnectInner}>
                              <Ionicons name="trash-outline" size={14} color="#EF4444" />
                              <Text style={styles.disconnectBtnText}>Disconnect</Text>
                            </View>
                          )}
                        </Pressable>
                      )}
                    </View>
                  );
                })}

                {/* In-Modal Connect Channel Prompt */}
                {onOpenConnectModal && (
                  <Pressable
                    onPress={() => {
                      onClose();
                      onOpenConnectModal();
                    }}
                    style={[
                      styles.addNewChannelRow,
                      { borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' },
                    ]}
                  >
                    <Ionicons name="add" size={18} color="#6C55C5" />
                    <Text style={styles.addNewChannelText}>Connect another channel</Text>
                  </Pressable>
                )}
              </>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={[styles.footer, { marginTop: 'auto' }]}>
            <Pressable
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                onClose();
              }}
              style={[styles.doneBtn, { backgroundColor: colors.buttonPrimary }]}
            >
              <Text style={[styles.doneBtnText, { color: colors.buttonPrimaryForeground }]}>Done</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: HOME_RADIUS.large,
    borderTopRightRadius: HOME_RADIUS.large,
    maxHeight: '85%',
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 6,
    borderWidth: 0,
    borderBottomWidth: 0,
  },
  dragHandleTouch: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
    paddingBottom: 12,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  modalCardDark: {
    backgroundColor: '#1C1A25',
    borderColor: '#2E2B3F',
  },
  modalCardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E9E6F2',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.button,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollBody: {
    maxHeight: 420,
  },
  emptyWrap: {
    paddingVertical: 36,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 6,
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 19,
  },
  emptyConnectBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#6C55C5',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.sm,
  },
  emptyConnectBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: HOME_RADIUS.large,
    marginBottom: 10,
  },
  accountCardDark: {
    backgroundColor: '#252230',
  },
  accountCardLight: {
    backgroundColor: '#F5F3FB',
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: HOME_RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  accountName: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  providerSubText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  disconnectBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  disconnectInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  disconnectBtnText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
  },
  addNewChannelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    borderStyle: 'dashed',
    marginTop: 6,
    marginBottom: 10,
  },
  addNewChannelText: {
    color: '#6C55C5',
    fontSize: 13.5,
    fontWeight: '600',
  },
  footer: {
    marginTop: 12,
    paddingTop: 8,
  },
  doneBtn: {
    backgroundColor: '#1C1A25',
    paddingVertical: 13,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  textLight: {
    color: '#F5F3FB',
  },
  textDark: {
    color: '#1C1A25',
  },
});
