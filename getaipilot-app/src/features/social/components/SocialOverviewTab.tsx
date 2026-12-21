import React, { useEffect, useState } from 'react';
import { Alert, Animated, Easing, Image, Linking, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ProductSection, ProductRow, ProductButton, ProductEmpty, useProductPalette } from '@/components/ProductUI';
import { useTheme, HOME_RADIUS } from '@/theme';
import { getPlatformCardShadow } from '@/theme/homeTokens';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { SocialScreenSkeleton } from '@/components/skeletonScreen';
import { openSocialHandoff, openUrlInAppBrowser } from '../utils/socialHandoff';
import { filterAndNormalizeChannels } from './activity/socialActivityHelpers';

interface SocialOverviewTabProps {
  overviewLoading: boolean;
  overviewRefetching?: boolean;
  overviewError?: any;
  onRetryOverview?: () => void;
  overviewData: any;
  statsData?: any;
  entitlementsData?: any;
  plansData?: any;
  plansLoading?: boolean;
  onRetryPlans?: () => void;
  connectedList: any[];
  postsList: any[];
  queueList: any[];
  totalSentCount: number;
  totalScheduledCount: number;
  computedSuccessRate: string;
  selectedRange: number;
  onChangeRange: (days: number) => void;
  onOpenCreateModal: () => void;
  onOpenAccountsModal: () => void;
  onOpenConnectModal: () => void;
  onNavigateToTab: (tab: 'overview' | 'trends' | 'inbox' | 'activity') => void;
  onSelectPost?: (post: any) => void;
  isLocked?: boolean;
}

const getProviderMeta = (provider: string) => {
  const p = (provider || '').toLowerCase();
  if (p.includes('instagram')) return { icon: 'logo-instagram' as const, color: '#EC4899', label: 'Instagram' };
  if (p.includes('threads')) return { icon: 'at-circle' as const, color: '#1C1A25', label: 'Threads' };
  if (p.includes('youtube')) return { icon: 'logo-youtube' as const, color: '#EF4444', label: 'YouTube' };
  if (p.includes('facebook')) return { icon: 'logo-facebook' as const, color: '#1877F2', label: 'Facebook' };
  if (p.includes('twitter') || p.includes('x')) return { icon: 'logo-twitter' as const, color: '#1DA1F2', label: 'X' };
  if (p.includes('linkedin')) return { icon: 'logo-linkedin' as const, color: '#0A66C2', label: 'LinkedIn' };
  if (p.includes('pinterest')) return { icon: 'logo-pinterest' as const, color: '#E60023', label: 'Pinterest' };
  if (p.includes('reddit')) return { icon: 'logo-reddit' as const, color: '#FF4500', label: 'Reddit' };
  return { icon: 'share-social-outline' as const, color: '#6C55C5', label: provider || 'Channel' };
};

const ChannelAvatar: React.FC<{ account: any; isDark: boolean }> = ({ account, isDark }) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const avatarUri = account.avatar || account.profilePicture || account.profile_picture_url || account.thumbnailUrl;
  const meta = getProviderMeta(account.provider || account.platform);

  return (
    <View
      style={{
        width: 38,
        height: 38,
        borderRadius: HOME_RADIUS.pill,
        backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.85)',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.9)',
      }}
    >
      {avatarUri && !imgFailed ? (
        <Image
          source={{ uri: avatarUri }}
          onError={() => setImgFailed(true)}
          style={{ width: 38, height: 38, borderRadius: HOME_RADIUS.pill }}
          resizeMode="cover"
        />
      ) : (
        <Ionicons
          name={meta.icon}
          size={21}
          color={isDark && meta.icon === 'at-circle' ? '#F0EEF8' : meta.color}
        />
      )}
    </View>
  );
};

const ChannelCard: React.FC<{
  account: any;
  toneBg: string;
  borderColor: string;
  isDark: boolean;
  textColor: string;
  textSecondaryColor: string;
  width?: number | string;
  flex?: number;
  onPress: () => void;
}> = ({ account, toneBg, borderColor, isDark, textColor, textSecondaryColor, width, flex, onPress }) => {
  const meta = getProviderMeta(account.provider || account.platform);
  const displayName = account.name || account.username || meta.label;
  const displayPlatform = account.provider || account.platform || meta.label;

  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${displayName}, ${displayPlatform}`}
      style={({ pressed }) => ({
        flex: flex,
        width: width,
        minWidth: 0,
        opacity: pressed ? 0.82 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View
        style={{
          position: 'relative',
          overflow: 'hidden',
          width: '100%',
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: toneBg,
          borderRadius: 14,
          borderWidth: 1,
          borderColor,
          paddingHorizontal: 12,
          paddingVertical: 11,
          gap: 10,
        }}
      >
        {/* Subtle platform watermark & tint blended into card background */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: -12,
            top: -12,
            width: 68,
            height: 68,
            borderRadius: 34,
            backgroundColor: meta.color,
            opacity: isDark ? 0.09 : 0.055,
          }}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 6,
            bottom: -6,
            opacity: isDark ? 0.09 : 0.065,
            transform: [{ rotate: '-10deg' }],
          }}
        >
          <Ionicons
            name={meta.icon}
            size={34}
            color={isDark && meta.icon === 'at-circle' ? '#F0EEF8' : meta.color}
          />
        </View>

        <ChannelAvatar account={account} isDark={isDark} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 13.5,
              fontWeight: '600',
              color: textColor,
              letterSpacing: -0.2,
            }}
          >
            {displayName}
          </Text>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 11,
              color: textSecondaryColor,
              textTransform: 'capitalize',
            }}
          >
            {meta.label}
          </Text>
        </View>
      </View>
    </Pressable>
  );
};

const ConnectCard: React.FC<{
  onPress: () => void;
  cardBg: string;
  borderSubtle: string;
  textSecondary: string;
  accentColor: string;
  width?: number | string;
  flex?: number;
}> = ({ onPress, cardBg, borderSubtle, textSecondary, accentColor, width, flex }) => {
  return (
    <Pressable
      cssInterop={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Connect another account"
      style={({ pressed }) => ({
        flex: flex,
        width: width,
        minWidth: 0,
        opacity: pressed ? 0.82 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View
        style={{
          width: '100%',
          flexDirection: 'row',
          backgroundColor: cardBg,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: borderSubtle,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingHorizontal: 12,
          paddingVertical: 18,
        }}
      >
        <Ionicons name="add-circle-outline" size={18} color={accentColor} />
        <Text style={{ color: textSecondary, fontSize: 12.5, fontWeight: '600' }}>Connect</Text>
      </View>
    </Pressable>
  );
};

export const SocialOverviewTab: React.FC<SocialOverviewTabProps> = ({
  overviewLoading, overviewError, onRetryOverview, overviewData, entitlementsData,
  connectedList, postsList, queueList, totalSentCount, totalScheduledCount,
  computedSuccessRate, selectedRange, onChangeRange, onOpenCreateModal,
  onOpenAccountsModal, onOpenConnectModal, onNavigateToTab, onSelectPost, isLocked = false,
}) => {
  const { isDark } = useTheme();
  const colors = useProductPalette();
  const { width, fontScale } = useWindowDimensions();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [tiltAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reducedMotion) return;
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(floatAnim, { toValue: -6, duration: 2400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(tiltAnim, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(floatAnim, { toValue: 2, duration: 2400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(tiltAnim, { toValue: -1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [floatAnim, tiltAnim, reducedMotion]);

  const heroRotateDeg = tiltAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-2.5deg', '2.5deg'],
  });

  const tones = [colors.pink, colors.lavender, colors.mint, colors.peach];
  const isCompact = connectedList.length <= 3 && width >= 340 && fontScale <= 1.2;
  const plan = entitlementsData?.plan?.name || 'Free';
  const limits = entitlementsData?.limits || {};
  const channelLimit = limits.social_accounts ?? entitlementsData?.maxChannels ?? 3;
  const historyLimit = limits.history_days ?? 7;
  const subscription = entitlementsData?.subscription;
  const iconFor = (provider: string): React.ComponentProps<typeof Ionicons>['name'] => ({
    instagram: 'logo-instagram', facebook: 'logo-facebook', youtube: 'logo-youtube',
    linkedin: 'logo-linkedin', threads: 'at-circle', x: 'logo-twitter', twitter: 'logo-twitter',
    pinterest: 'logo-pinterest', reddit: 'logo-reddit',
  }[provider?.toLowerCase()] as React.ComponentProps<typeof Ionicons>['name']) || 'share-social-outline';
  const connect = () => {
    if (connectedList.length >= channelLimit) {
      Alert.alert('Channel limit reached', 'Your ' + plan + ' plan supports ' + channelLimit + ' channels.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'View plans', onPress: () => router.push('/products/social/plans' as any) },
      ]);
      return;
    }
    onOpenConnectModal();
  };
  if (overviewLoading && !overviewData) return <SocialScreenSkeleton />;
  const hasPartialWorkspaceData = connectedList.length > 0 || postsList.length > 0 || queueList.length > 0;
  if (overviewError && !overviewData && !hasPartialWorkspaceData) {
    return (
      <ProductEmpty
        title="Couldn't load your workspace"
        description={overviewError.message || 'Check your connection and try again.'}
        action="Try again"
        onAction={onRetryOverview}
      />
    );
  }
  const activity = (overviewData?.operations?.recentActivity?.length ? overviewData.operations.recentActivity : postsList).slice(0, 4);
  const instagram = connectedList.filter((account) => (account.provider || account.platform) === 'instagram');
  const growth = overviewData?.instagramGrowth;
  return <View>
    {overviewError && !overviewData && hasPartialWorkspaceData ? (
      <View
        style={{
          marginBottom: 14,
          padding: 12,
          borderRadius: HOME_RADIUS.card,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>
            Live overview metrics unavailable
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary }} numberOfLines={2}>
            {overviewError.message || 'Check your connection and try again.'}
          </Text>
        </View>
        <Pressable
          cssInterop={false}
          onPress={onRetryOverview}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: HOME_RADIUS.sm,
            backgroundColor: colors.accent,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>Retry</Text>
        </Pressable>
      </View>
    ) : null}
    <View
      style={{
        position: 'relative',
        overflow: 'hidden',
        padding: 18,
        marginBottom: 16,
        borderRadius: 16,
        backgroundColor: isDark ? 'rgba(108, 85, 197, 0.12)' : '#F5F3FB',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(108, 85, 197, 0.25)' : '#E9E3FA',
      }}
    >
      {/* Minimalist subtle ambient glow */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -48,
          right: -36,
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: isDark ? 'rgba(108, 85, 197, 0.16)' : 'rgba(108, 85, 197, 0.07)',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: -56,
          right: 28,
          width: 110,
          height: 110,
          borderRadius: 55,
          backgroundColor: isDark ? 'rgba(108, 85, 197, 0.1)' : 'rgba(108, 85, 197, 0.045)',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 12,
          right: 24,
          opacity: isDark ? 0.08 : 0.055,
          transform: [{ rotate: '-12deg' }],
        }}
      >
        <Ionicons name="logo-instagram" size={34} color={isDark ? '#E9E6F2' : '#6C55C5'} />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 10,
          right: 18,
          opacity: isDark ? 0.07 : 0.05,
          transform: [{ rotate: '10deg' }],
        }}
      >
        <Ionicons name="logo-youtube" size={30} color={isDark ? '#E9E6F2' : '#6C55C5'} />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 18,
          right: 76,
          opacity: isDark ? 0.065 : 0.045,
          transform: [{ rotate: '-16deg' }],
        }}
      >
        <Ionicons name="paper-plane-outline" size={26} color={isDark ? '#E9E6F2' : '#6C55C5'} />
      </View>

      <View style={{ gap: 6 }}>
        <Text
          style={{
            fontSize: 22,
            lineHeight: 28,
            letterSpacing: -0.5,
            fontWeight: '700',
            color: colors.text,
          }}
        >
          Your content, your next chapter.
        </Text>
        <View style={{ marginTop: 8 }}>
          <ProductButton
            label="Create a post"
            icon="add-circle-outline"
            isLocked={isLocked}
            onPress={onOpenCreateModal}
          />
        </View>
      </View>
    </View>
    <View style={{ marginBottom: 16 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 8,
        }}
      >
        <Text
          style={{
            flex: 1,
            color: colors.text,
            fontSize: 17,
            lineHeight: 22,
            fontWeight: '600',
            letterSpacing: -0.25,
          }}
        >
          Your channels
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Manage your channels"
          onPress={onOpenAccountsModal}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4 }}
        >
          <Text style={{ fontSize: 13, fontWeight: '500', color: colors.link }}>Manage</Text>
          <Ionicons name="chevron-forward" size={13} color={colors.link} />
        </Pressable>
      </View>
      {!connectedList.length ? (
        <ProductEmpty
          title="Bring your channels together"
          description="Connect a social account to start publishing."
          action="Connect account"
          onAction={connect}
        />
      ) : isCompact ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {connectedList.map((account, index) => (
            <ChannelCard
              key={account.id || index}
              account={account}
              toneBg={tones[index % tones.length]}
              borderColor={colors.cardBorder}
              isDark={isDark}
              textColor={colors.text}
              textSecondaryColor={colors.textSecondary}
              flex={1}
              onPress={onOpenAccountsModal}
            />
          ))}
          {connectedList.length === 1 && connectedList.length < channelLimit && (
            <ConnectCard
              onPress={connect}
              cardBg={colors.card}
              borderSubtle={colors.cardBorder}
              textSecondary={colors.textSecondary}
              accentColor={colors.accent}
              flex={1}
            />
          )}
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -20 }}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 10, paddingBottom: 4 }}
        >
          {connectedList.map((account, index) => (
            <ChannelCard
              key={account.id || index}
              account={account}
              toneBg={tones[index % tones.length]}
              borderColor={colors.cardBorder}
              isDark={isDark}
              textColor={colors.text}
              textSecondaryColor={colors.textSecondary}
              width={164}
              onPress={onOpenAccountsModal}
            />
          ))}
          {connectedList.length < channelLimit && (
            <ConnectCard
              onPress={connect}
              cardBg={colors.card}
              borderSubtle={colors.cardBorder}
              textSecondary={colors.textSecondary}
              accentColor={colors.accent}
              width={116}
            />
          )}
        </ScrollView>
      )}
    </View>

    {/* At a Glance with inline segmented range control & compact stat tiles */}
    <View style={{ marginBottom: 16 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 8,
        }}
      >
        <Text
          style={{
            color: colors.text,
            fontSize: 17,
            lineHeight: 22,
            fontWeight: '600',
            letterSpacing: -0.25,
          }}
        >
          At a glance
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.card,
            borderRadius: HOME_RADIUS.pill,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            padding: 2,
            gap: 2,
          }}
        >
          {[7, 30, 90].map((days) => {
            const active = days === selectedRange;
            return (
              <Pressable
                cssInterop={false}
                key={days}
                onPress={() => {
                  if (days > historyLimit) {
                    Alert.alert(
                      'More history with an upgrade',
                      'Your current plan includes ' + historyLimit + ' days of history.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'View plans', onPress: () => router.push('/products/social/plans' as any) },
                      ]
                    );
                    return;
                  }
                  onChangeRange(days);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => ({
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: HOME_RADIUS.pill,
                  backgroundColor: active
                    ? isDark
                      ? 'rgba(108, 85, 197, 0.25)'
                      : '#F0EEF8'
                    : 'transparent',
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: active ? '700' : '500',
                    color: active ? colors.accent : colors.textSecondary,
                  }}
                >
                  {days}d
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'stretch',
          gap: 8,
        }}
      >
        {[
          {
            label: 'Published',
            value: totalSentCount,
            icon: 'checkmark-done-outline' as const,
            color: '#6C55C5',
            bgLight: '#F0EEF8',
            bgDark: 'rgba(108, 85, 197, 0.18)',
          },
          {
            label: 'Scheduled',
            value: totalScheduledCount,
            icon: 'time-outline' as const,
            color: '#F59E0B',
            bgLight: '#FFFBEB',
            bgDark: 'rgba(245, 158, 11, 0.16)',
          },
          {
            label: 'Success',
            value: computedSuccessRate,
            icon: 'trending-up-outline' as const,
            color: '#10B981',
            bgLight: '#ECFDF5',
            bgDark: 'rgba(16, 185, 129, 0.16)',
          },
        ].map((item) => (
          <View
            key={item.label}
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              paddingVertical: 11,
              paddingHorizontal: 10,
              gap: 6,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '500',
                  color: colors.textSecondary,
                }}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 7,
                  backgroundColor: isDark ? item.bgDark : item.bgLight,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name={item.icon} size={13} color={item.color} />
              </View>
            </View>
            <Text
              style={{
                fontSize: String(item.value).length > 6 ? 17 : 21,
                fontWeight: '700',
                color: colors.text,
                letterSpacing: -0.4,
              }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {item.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
    <View style={{ marginBottom: 16 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 8,
        }}
      >
        <Text
          style={{
            flex: 1,
            color: colors.text,
            fontSize: 17,
            lineHeight: 22,
            fontWeight: '600',
            letterSpacing: -0.25,
          }}
        >
          Your next post
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View all your next posts"
          onPress={() => onNavigateToTab('activity')}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4 }}
        >
          <Text style={{ fontSize: 13, fontWeight: '500', color: colors.link }}>View all</Text>
          <Ionicons name="chevron-forward" size={13} color={colors.link} />
        </Pressable>
      </View>

      {queueList.length ? (
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            overflow: 'hidden',
          }}
        >
          {queueList.slice(0, 3).map((post: any, idx: number) => {
            const postTitle = post.title || post.caption || post.content || 'Scheduled post';
            const scheduledRaw = post.scheduled_at || post.scheduledAt;
            const detailText = scheduledRaw
              ? new Date(scheduledRaw).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'In your publishing queue';
            const platformName = post.platform || (Array.isArray(post.platforms) ? post.platforms[0] : '');
            const pMeta = platformName ? getProviderMeta(platformName) : null;

            return (
              <Pressable
                key={post.id || idx}
                cssInterop={false}
                onPress={() => onNavigateToTab('activity')}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 11,
                  borderTopWidth: idx > 0 ? 1 : 0,
                  borderTopColor: colors.cardBorder,
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons
                    name={pMeta ? pMeta.icon : 'calendar-outline'}
                    size={16}
                    color={pMeta ? pMeta.color : '#F59E0B'}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 13.5,
                      fontWeight: '600',
                      color: colors.text,
                      letterSpacing: -0.2,
                    }}
                  >
                    {postTitle}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 11.5,
                      color: colors.textSecondary,
                    }}
                  >
                    {detailText}
                  </Text>
                </View>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 8,
                    backgroundColor: isDark ? 'rgba(108, 85, 197, 0.2)' : '#F0EEF8',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '600',
                      color: '#6C55C5',
                    }}
                  >
                    Queued
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <ProductEmpty
          title="Make space for your next idea"
          action="Create a post"
          onAction={onOpenCreateModal}
        />
      )}
    </View>
    <View style={{ marginBottom: 16 }}>
      <Text
        style={{
          color: colors.text,
          fontSize: 17,
          lineHeight: 22,
          fontWeight: '600',
          letterSpacing: -0.25,
          marginBottom: 8,
        }}
      >
        Keep creating
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[
          {
            title: 'Inspiration',
            subtitle: 'Trends',
            icon: 'flame-outline' as const,
            color: '#6C55C5',
            bgLight: '#F0EEF8',
            bgDark: 'rgba(108, 85, 197, 0.18)',
            onPress: () => onNavigateToTab('trends'),
          },
          {
            title: 'Your inbox',
            subtitle: 'Messages',
            icon: 'chatbubbles-outline' as const,
            color: '#0EA5E9',
            bgLight: '#F0F9FF',
            bgDark: 'rgba(14, 165, 233, 0.18)',
            onPress: () => onNavigateToTab('inbox'),
          },
          {
            title: 'Automations',
            subtitle: 'Auto-DM',
            icon: 'flash-outline' as const,
            color: '#F59E0B',
            bgLight: '#FFFBEB',
            bgDark: 'rgba(245, 158, 11, 0.16)',
            onPress: () => onNavigateToTab('activity'),
          },
        ].map((item) => (
          <Pressable
            key={item.title}
            cssInterop={false}
            onPress={item.onPress}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            style={({ pressed }) => ({
              flex: 1,
              minWidth: 0,
              backgroundColor: colors.card,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              paddingVertical: 11,
              paddingHorizontal: 10,
              gap: 8,
              opacity: pressed ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: isDark ? item.bgDark : item.bgLight,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name={item.icon} size={15} color={item.color} />
            </View>
            <View style={{ gap: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12.5,
                  fontWeight: '600',
                  color: colors.text,
                  letterSpacing: -0.2,
                }}
              >
                {item.title}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 11,
                  color: colors.textSecondary,
                }}
              >
                {item.subtitle}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
    {instagram.length > 0 && (
      <View style={{ marginBottom: 16 }}>
        <Text
          style={{
            color: colors.text,
            fontSize: 17,
            lineHeight: 22,
            fontWeight: '600',
            letterSpacing: -0.25,
            marginBottom: 8,
          }}
        >
          Instagram growth
        </Text>
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            overflow: 'hidden',
          }}
        >
          {instagram.map((account, idx) => {
            const followerCount = (
              account.followers ??
              growth?.summary?.totalFollowers ??
              0
            ).toLocaleString();
            return (
              <Pressable
                key={account.id || idx}
                cssInterop={false}
                onPress={onOpenAccountsModal}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 11,
                  borderTopWidth: idx > 0 ? 1 : 0,
                  borderTopColor: colors.cardBorder,
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: isDark ? 'rgba(236, 72, 153, 0.16)' : '#FDF2F8',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="logo-instagram" size={17} color="#EC4899" />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 13.5,
                      fontWeight: '600',
                      color: colors.text,
                      letterSpacing: -0.2,
                    }}
                  >
                    {account.username || account.name || 'Instagram'}
                  </Text>
                </View>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 8,
                    backgroundColor: isDark ? 'rgba(236, 72, 153, 0.16)' : '#FDF2F8',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '600', color: '#EC4899' }}>
                    {followerCount} followers
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
              </Pressable>
            );
          })}

          {(growth?.accounts || [])
            .flatMap((account: any) => account.topMedia || [])
            .slice(0, 3)
            .map((media: any, index: number) => {
              const thumbUri = media.thumbnail_url || media.media_url;
              return (
                <Pressable
                  key={media.id || index}
                  cssInterop={false}
                  disabled={!media.permalink}
                  onPress={media.permalink ? () => openUrlInAppBrowser(media.permalink) : undefined}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    borderTopWidth: 1,
                    borderTopColor: colors.cardBorder,
                    opacity: pressed && media.permalink ? 0.78 : 1,
                  })}
                >
                  {thumbUri ? (
                    <Image
                      source={{ uri: thumbUri }}
                      style={{ width: 34, height: 34, borderRadius: 9 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F5F3FB',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="image-outline" size={16} color={colors.textSecondary} />
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 13,
                        fontWeight: '500',
                        color: colors.text,
                        letterSpacing: -0.15,
                      }}
                    >
                      {media.caption || 'Instagram post'}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                        <Ionicons name="heart-outline" size={12} color={colors.textSecondary} />
                        <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                          {media.likes ?? 0}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                        <Ionicons name="chatbubble-outline" size={11} color={colors.textSecondary} />
                        <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                          {media.comments ?? 0}
                        </Text>
                      </View>
                    </View>
                  </View>
                  {Boolean(media.permalink) && (
                    <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
                  )}
                </Pressable>
              );
            })}
        </View>
      </View>
    )}
    {/* SECTION: Recent Activity */}
    <View style={{ marginBottom: 16 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 8,
        }}
      >
        <Text
          style={{
            flex: 1,
            color: colors.text,
            fontSize: 17,
            lineHeight: 22,
            fontWeight: '600',
            letterSpacing: -0.25,
          }}
        >
          Recent activity
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="See all recent activity"
          onPress={() => onNavigateToTab('activity')}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4 }}
        >
          <Text style={{ fontSize: 13, fontWeight: '500', color: colors.link }}>See all</Text>
          <Ionicons name="chevron-forward" size={13} color={colors.link} />
        </Pressable>
      </View>

      {!activity.length ? (
        <ProductEmpty
          title="A fresh page"
          description="Your published posts and queued broadcasts will appear here."
          action="Create first post"
          onAction={onOpenCreateModal}
        />
      ) : (
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            overflow: 'hidden',
          }}
        >
          {activity.map((post: any, index: number) => {
            const rawStatus = (post.status || 'published').toLowerCase();
            const isFailed = rawStatus === 'failed';
            const isScheduled = rawStatus === 'scheduled' || rawStatus === 'queued' || rawStatus === 'pending';
            const isSuccess = rawStatus === 'sent' || rawStatus === 'published' || rawStatus === 'completed' || rawStatus === 'success';

            const statusLabel = isSuccess ? 'Published' : isScheduled ? 'Scheduled' : isFailed ? 'Failed' : 'Pending';
            const statusBg = isSuccess
              ? isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5'
              : isScheduled
                ? isDark ? 'rgba(108, 85, 197, 0.2)' : '#F0EEF8'
                : isFailed
                  ? isDark ? 'rgba(220, 38, 38, 0.16)' : '#FEF2F2'
                  : isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB';
            const statusTextColor = isSuccess
              ? '#10B981'
              : isScheduled
                ? colors.accent
                : isFailed
                  ? '#EF4444'
                  : '#F59E0B';

            const channels: string[] = filterAndNormalizeChannels(
              post.selected_channels?.length
                ? post.selected_channels
                : post.channels?.length
                  ? post.channels
                  : post.platform
                    ? [post.platform]
                    : []
            );

            const mediaThumb =
              post.thumbnail_url ||
              post.thumbnailUrl ||
              post.media_urls?.[0] ||
              post.mediaUrls?.[0] ||
              (post.media_type === 'image' ? post.media_url : null) ||
              post.media_url ||
              post.mediaUrl;

            const timeStr = post.scheduled_for || post.scheduledAt || post.posted_at || post.postedAt || post.created_at || post.createdAt;
            const formattedTime = timeStr
              ? new Date(timeStr).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
              : null;

            return (
              <Pressable
                cssInterop={false}
                key={post.id || index}
                onPress={() => {
                  if (onSelectPost) {
                    onSelectPost(post);
                  } else {
                    onNavigateToTab('activity');
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={post.caption || post.title || 'Social post'}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 11,
                  borderTopWidth: index > 0 ? 1 : 0,
                  borderTopColor: colors.cardBorder,
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                {mediaThumb ? (
                  <Image
                    source={{ uri: mediaThumb }}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      backgroundColor: isDark ? '#1C1A25' : '#F0EEF8',
                    }}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      backgroundColor: isDark ? 'rgba(108, 85, 197, 0.16)' : '#F0EEF8',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons
                      name={channels.length > 0 ? iconFor((channels[0] || '').toLowerCase()) : 'share-social-outline'}
                      size={18}
                      color={colors.accent}
                    />
                  </View>
                )}

                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 13.5,
                      fontWeight: '600',
                      color: colors.text,
                      letterSpacing: -0.2,
                    }}
                  >
                    {post.caption || post.title || post.content || 'Untitled broadcast'}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {channels.slice(0, 2).map((ch, chIdx) => (
                      <Ionicons
                        key={chIdx}
                        name={iconFor((ch || '').toLowerCase())}
                        size={11}
                        color={colors.textSecondary}
                      />
                    ))}
                    {formattedTime && (
                      <Text style={{ fontSize: 11.5, color: colors.textSecondary }} numberOfLines={1}>
                        {formattedTime}
                      </Text>
                    )}
                  </View>
                </View>

                <View
                  style={{
                    backgroundColor: statusBg,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '600',
                      color: statusTextColor,
                      textTransform: 'capitalize',
                    }}
                  >
                    {statusLabel}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
              </Pressable>
            );
          })}
        </View>
      )}
    </View>

    {/* Compact Workspace / Plan Card */}
    <View
      style={{
        backgroundColor: isDark ? 'rgba(108, 85, 197, 0.1)' : '#F5F3FB',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(108, 85, 197, 0.22)' : '#E9E3FA',
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 12,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text
          numberOfLines={1}
          style={{
            color: colors.text,
            fontSize: 15,
            fontWeight: '700',
            letterSpacing: -0.25,
          }}
        >
          {plan} workspace
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 12,
            color: colors.textSecondary,
          }}
        >
          {connectedList.length}/{channelLimit} channels · {queueList.length}/{limits.scheduled_queue ?? 10} queued
        </Text>
        {subscription?.current_period_end && (
          <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
            Renews {new Date(subscription.current_period_end).toLocaleDateString()}
          </Text>
        )}
      </View>

      <Pressable
        cssInterop={false}
        onPress={() => router.push('/products/social/plans' as any)}
        accessibilityRole="button"
        accessibilityLabel="View plan"
        style={({ pressed }) => ({
          backgroundColor: colors.buttonPrimary,
          paddingHorizontal: 14,
          paddingVertical: 9,
          borderRadius: 10,
          opacity: pressed ? 0.82 : 1,
        })}
      >
        <Text
          style={{
            color: colors.buttonPrimaryForeground,
            fontSize: 12.5,
            fontWeight: '600',
          }}
        >
          View plan
        </Text>
      </Pressable>
    </View>
  </View>;
};
