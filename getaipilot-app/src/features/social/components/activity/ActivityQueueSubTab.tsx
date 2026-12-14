import {
  Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { useRouter } from 'expo-router';
import React,
  { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { filterAndNormalizeChannels, formatUserFriendlyError, getChannelMeta, getStatusMeta } from './socialActivityHelpers';
import { openSocialHandoff, openUrlInAppBrowser } from '../../utils/socialHandoff';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

export interface ActivityQueueSubTabProps {
  queueLoading: boolean;
  queueList: any[];
  onSelectPost: (post: any) => void;
  onCancelPost: (postId: string) => Promise<void>;
  onRetryPost?: (postId: string) => Promise<void>;
  entitlementsData?: any;
}

export const ActivityQueueSubTab: React.FC<ActivityQueueSubTabProps> = ({
  queueLoading,
  queueList,
  onSelectPost,
  onCancelPost,
  onRetryPost,
  entitlementsData,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const router = useRouter();
  const [queueStatusFilter, setQueueStatusFilter] = useState<'ALL' | 'scheduled' | 'sent' | 'failed'>('ALL');

  const rawQueueList = Array.isArray(queueList) ? queueList : (queueList as any)?.broadcasts || [];
  const queueCounts = {
    all: rawQueueList.length,
    scheduled: rawQueueList.filter((item: any) => {
      const s = (item.status || '').toLowerCase();
      return s === 'scheduled' || s === 'queued' || s === 'pending';
    }).length,
    sent: rawQueueList.filter((item: any) => {
      const s = (item.status || '').toLowerCase();
      return s === 'sent' || s === 'published' || s === 'partially_sent';
    }).length,
    failed: rawQueueList.filter((item: any) => (item.status || '').toLowerCase() === 'failed').length,
  };

  const filteredQueueList = rawQueueList.filter((item: any) => {
    if (queueStatusFilter === 'ALL') return true;
    const s = (item.status || '').toLowerCase();
    if (queueStatusFilter === 'scheduled') return s === 'scheduled' || s === 'queued' || s === 'pending';
    if (queueStatusFilter === 'sent') return s === 'sent' || s === 'published' || s === 'partially_sent';
    if (queueStatusFilter === 'failed') return s === 'failed';
    return true;
  });

  const queueLimit = entitlementsData?.limits?.scheduled_queue ?? 10;
  const isUnlimitedQueue = queueLimit >= 1000000;
  const isQueueFull = !isUnlimitedQueue && queueCounts.scheduled >= queueLimit;
  const planName = entitlementsData?.plan?.name || (queueLimit > 10 ? 'Growth' : 'Free');

  const handleSchedulePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isQueueFull) {
      Alert.alert(
        'Queue Limit Reached',
        `Your ${planName} plan allows up to ${queueLimit} scheduled posts in queue. Upgrade to Starter or Growth to schedule unlimited publications.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Upgrade Plan',
            onPress: () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/products/social/plans' as any);
            },
          },
        ]
      );
      return;
    }
    openSocialHandoff('schedule');
  };

  return (
    <View style={styles.subContent}>
      <View style={styles.headerActionRow}>
        <View style={styles.headerTextCol}>
          <Text style={[styles.subTitle, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
            Scheduled Broadcast Queue
          </Text>
          <Text style={[styles.subDesc, { color: isDark ? '#ACA6BB' : '#696575' }]}>
            Pending publications automatically firing across channels
          </Text>
        </View>
        <Pressable onPress={handleSchedulePress} style={[styles.primaryActionBtn, { backgroundColor: colors.buttonPrimary }]}>
          <Ionicons name="calendar-outline" size={14} color={colors.buttonPrimaryForeground} />
          <Text style={[styles.primaryActionBtnText, { color: colors.buttonPrimaryForeground }]}>Schedule</Text>
        </Pressable>
      </View>

      {/* Plan Queue Quota Banner */}
      {!isUnlimitedQueue && (
        <View
          style={[
            styles.queueQuotaBanner,
            {
              backgroundColor: isQueueFull
                ? isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2'
                : isDark ? 'rgba(108, 85, 197, 0.1)' : '#F5F3FB',
              borderColor: isQueueFull ? '#ef4444' : isDark ? '#55419F' : '#E9E3FA',
            },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <Ionicons
              name={isQueueFull ? 'alert-circle' : 'information-circle'}
              size={18}
              color={isQueueFull ? '#ef4444' : '#6C55C5'}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.queueQuotaTitle,
                  { color: isQueueFull ? '#ef4444' : isDark ? '#B9A8FF' : '#6C55C5' },
                ]}
              >
                {isQueueFull
                  ? `Plan Queue Limit Reached (${queueCounts.scheduled}/${queueLimit})`
                  : `Queue Quota: ${queueCounts.scheduled}/${queueLimit} scheduled posts`}
              </Text>
              <Text
                style={[
                  styles.queueQuotaSub,
                  { color: isQueueFull ? (isDark ? '#fca5a5' : '#b91c1c') : (isDark ? '#E9E6F2' : '#696575') },
                ]}
              >
                {isQueueFull
                  ? `Upgrade from ${planName} plan for unlimited scheduled broadcast queue.`
                  : `${planName} tier allows ${queueLimit} posts queued simultaneously.`}
              </Text>
            </View>
          </View>
          {isQueueFull && (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/products/social/plans' as any);
              }}
              style={[styles.queueUpgradeBtn, { backgroundColor: colors.buttonPrimary }]}
            >
              <Text style={[styles.queueUpgradeBtnText, { color: colors.buttonPrimaryForeground }]}>Upgrade</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Status Bar at Top of the List */}
      <View style={styles.statusFilterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusFilterRow}
        >
          {[
            { key: 'ALL', label: 'All', count: queueCounts.all, color: '#6C55C5' },
            { key: 'scheduled', label: 'Scheduled', count: queueCounts.scheduled, color: '#6C55C5' },
            { key: 'sent', label: 'Published', count: queueCounts.sent, color: '#22c55e' },
            { key: 'failed', label: 'Failed', count: queueCounts.failed, color: '#ef4444' },
          ].map((tab) => {
            const isSelected = queueStatusFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setQueueStatusFilter(tab.key as any);
                }}
                style={[
                  styles.statusFilterChip,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? 'rgba(236, 72, 153, 0.2)'
                        : 'rgba(236, 72, 153, 0.1)'
                      : isDark
                        ? '#252230'
                        : '#F0EEF8',
                    borderColor: isSelected ? tab.color : colors.cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusFilterLabel,
                    {
                      color: isSelected ? tab.color : isDark ? '#ACA6BB' : '#696575',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
                <View
                  style={[
                    styles.statusCountBadge,
                    {
                      backgroundColor: isSelected
                        ? tab.color
                        : isDark
                          ? 'rgba(148, 163, 184, 0.2)'
                          : 'rgba(148, 163, 184, 0.3)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusCountText,
                      {
                        color: isSelected ? '#ffffff' : isDark ? '#ACA6BB' : '#696575',
                      },
                    ]}
                  >
                    {tab.count}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {queueLoading ? (
        <ActivityIndicator size="large" color="#6C55C5" style={{ marginVertical: 40 }} />
      ) : filteredQueueList.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="calendar-outline" size={48} color={isDark ? '#696575' : '#ACA6BB'} />
          <Text style={[styles.emptyTitle, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
            {queueStatusFilter === 'ALL' ? 'Queue is Empty' : `No ${queueStatusFilter} posts`}
          </Text>
          <Text style={[styles.emptyDesc, { color: isDark ? '#696575' : '#ACA6BB' }]}>
            {queueStatusFilter === 'ALL'
              ? 'You have no scheduled social posts waiting in the queue. Plan your next broadcast in advance!'
              : `There are currently no broadcasts with status "${queueStatusFilter}".`}
          </Text>
          {queueStatusFilter !== 'ALL' ? (
            <Pressable
              onPress={() => setQueueStatusFilter('ALL')}
              style={[styles.emptyActionBtn, { backgroundColor: colors.buttonPrimary }]}
            >
              <Text style={[styles.emptyActionBtnText, { color: colors.buttonPrimaryForeground }]}>Show All Posts</Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => openSocialHandoff('schedule')} style={[styles.emptyActionBtn, { backgroundColor: colors.buttonPrimary }]}>
              <Text style={[styles.emptyActionBtnText, { color: colors.buttonPrimaryForeground }]}>Schedule a Post</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={styles.queueList}>
          {filteredQueueList.map((item: any) => {
            const channels = filterAndNormalizeChannels(item.selected_channels);
            const statusMeta = getStatusMeta(item.status);
            const mediaUri =
              item.thumbnail_url ||
              (item.media_type === 'image' ? item.media_url : null) ||
              item.media_urls?.[0];
            const isVideo = item.media_type === 'video' || item.video_filename != null;

            let timingText = 'Instant Broadcast';
            let timingIcon: any = 'flash-outline';
            let timingColor = '#8b5cf6';
            if (item.scheduled_for) {
              timingText = `Fires on: ${new Date(item.scheduled_for).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}`;
              timingIcon = 'alarm-outline';
              timingColor = '#6C55C5';
            } else if (item.posted_at) {
              timingText = `Published: ${new Date(item.posted_at).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}`;
              timingIcon = 'checkmark-done-circle-outline';
              timingColor = '#22c55e';
            } else if (item.created_at) {
              timingText = `Created: ${new Date(item.created_at).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}`;
              timingIcon = 'time-outline';
              timingColor = '#ACA6BB';
            }

            const liveUrl =
              item.youtube_url ||
              item.youtube_shorts_url ||
              item.instagram_url ||
              item.facebook_url ||
              item.x_url;

            const rawFailureReason =
              item.last_error ||
              item.youtube_error ||
              item.instagram_error ||
              item.facebook_error ||
              item.x_error ||
              item.error_message;

            const failureReason = formatUserFriendlyError(rawFailureReason);

            return (
              <Pressable
                key={item.id}
                onPress={() => onSelectPost(item)}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.cardBorder,
                  },
                ]}
              >
                {/* Header: Status at Top + Channels */}
                <View style={styles.cardHeader}>
                  <View style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}>
                    <Ionicons name={statusMeta.icon} size={12} color={statusMeta.color} />
                    <Text style={[styles.statusBadgeText, { color: statusMeta.color }]}>
                      {statusMeta.label}
                    </Text>
                  </View>
                  <View style={styles.channelsRow}>
                    {channels.map((ch: string, i: number) => {
                      const meta = getChannelMeta(ch);
                      return (
                        <View key={i} style={[styles.chBadge, { backgroundColor: meta.bg }]}>
                          <Ionicons name={meta.icon} size={12} color={meta.color} />
                          <Text style={[styles.chBadgeText, { color: meta.color }]}>{meta.name}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Middle Row: Media Thumbnail + Caption */}
                <View style={styles.queueBodyRow}>
                  {mediaUri ? (
                    <View style={styles.queueThumbContainer}>
                      <Image source={{ uri: mediaUri }} style={styles.queueThumb} resizeMode="cover" />
                      {isVideo && (
                        <View style={styles.queueVideoBadge}>
                          <Ionicons name="play" size={10} color="#ffffff" />
                        </View>
                      )}
                    </View>
                  ) : isVideo ? (
                    <View
                      style={[
                        styles.queueThumbContainer,
                        {
                          backgroundColor: isDark ? '#252230' : '#F0EEF8',
                          justifyContent: 'center',
                          alignItems: 'center',
                        },
                      ]}
                    >
                      <Ionicons name="videocam" size={20} color="#6C55C5" />
                    </View>
                  ) : null}

                  <View style={styles.queueCaptionCol}>
                    <Text
                      style={[styles.postFullCaption, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}
                      numberOfLines={3}
                    >
                      {item.caption || 'No caption'}
                    </Text>
                    <View style={styles.scheduledTimeRow}>
                      <Ionicons name={timingIcon} size={13} color={timingColor} />
                      <Text style={[styles.scheduledTimeText, { color: timingColor }]}>
                        {timingText}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Failure Banner if failed */}
                {item.status === 'failed' && failureReason && (
                  <View style={styles.queueErrorBanner}>
                    <Ionicons name="alert-circle" size={14} color="#ef4444" />
                    <Text style={styles.queueErrorText} numberOfLines={2}>
                      {failureReason}
                    </Text>
                  </View>
                )}

                {/* Footer Actions */}
                <View style={styles.cardFooter}>
                  <Pressable onPress={() => onSelectPost(item)} style={styles.actionLink}>
                    <Text style={styles.actionLinkText}>Details & Preview</Text>
                  </Pressable>

                  {item.status === 'failed' && onRetryPost && (
                    <Pressable
                      onPress={() => onRetryPost(item.id)}
                      style={[styles.actionLink, { borderColor: '#f59e0b' }]}
                    >
                      <Text style={[styles.actionLinkText, { color: '#f59e0b' }]}>Retry</Text>
                    </Pressable>
                  )}

                  {liveUrl && (
                    <Pressable
                      onPress={() => openUrlInAppBrowser(liveUrl)}
                      style={[styles.actionLink, { borderColor: '#22c55e', flexDirection: 'row', justifyContent: 'center' }]}
                    >
                      <Ionicons name="open-outline" size={13} color="#22c55e" style={{ marginRight: 4 }} />
                      <Text style={[styles.actionLinkText, { color: '#22c55e' }]}>Watch</Text>
                    </Pressable>
                  )}

                  {(item.status === 'scheduled' || item.status === 'queued') && (
                    <Pressable
                      onPress={() => onCancelPost(item.id)}
                      style={[styles.actionLink, { borderColor: '#ef4444' }]}
                    >
                      <Text style={[styles.actionLinkText, { color: '#ef4444' }]}>Cancel</Text>
                    </Pressable>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  subContent: {
    gap: 16,
  },
  headerActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 180,
  },
  subTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  subDesc: {
    fontSize: 13,
    marginTop: 2,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#6C55C5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.sm,
    alignSelf: 'center', minHeight: 44 },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  queueQuotaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    gap: 12,
    marginBottom: 10,
  },
  queueQuotaTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  queueQuotaSub: {
    fontSize: 13,
    marginTop: 2,
  },
  queueUpgradeBtn: {
    backgroundColor: '#6C55C5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
  },
  queueUpgradeBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  statusFilterContainer: {
    marginBottom: 10,
  },
  statusFilterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  statusFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  statusFilterLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: HOME_RADIUS.button,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCountText: {
    fontSize: 10,
    fontWeight: '800',
  },
  card: {
    borderRadius: HOME_RADIUS.large,
    padding: 16,
    borderWidth: 1,

    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6, borderRadius: HOME_RADIUS.large , borderWidth: 0 },
  channelsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  chBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(236, 72, 153, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.sm,
  },
  chBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6C55C5',
    textTransform: 'capitalize',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.sm,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  queueBodyRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    marginVertical: 4,
  },
  queueThumbContainer: {
    width: 64,
    height: 64,
    borderRadius: HOME_RADIUS.button,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#00000015',
  },
  queueThumb: {
    width: '100%',
    height: '100%',
  },
  queueVideoBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderRadius: HOME_RADIUS.sm,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueCaptionCol: {
    flex: 1,
    gap: 6,
  },
  queueErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    marginTop: 4,
  },
  queueErrorText: {
    fontSize: 11,
    color: '#ef4444',
    flex: 1,
    fontWeight: '600',
  },
  postFullCaption: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  scheduledTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  scheduledTimeText: {
    fontSize: 12,
    color: '#6C55C5',
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 4, borderRadius: HOME_RADIUS.large , borderWidth: 0 },
  actionLink: {
    flex: 1,
    minWidth: 110,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    borderColor: '#E9E6F2',
  },
  actionLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#696575',
  },
  queueList: {
    gap: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 18,
  },
  emptyActionBtn: {
    backgroundColor: '#6C55C5',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.button,
    marginTop: 8,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});
