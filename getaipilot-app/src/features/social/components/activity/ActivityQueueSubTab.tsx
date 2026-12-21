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
      {/* Compact Queue Header + Inline Quota + Schedule CTA */}
      <View
        style={[
          styles.compactQueueBar,
          {
            backgroundColor: isDark ? '#1C1A25' : '#F5F3FB',
            borderColor: isQueueFull ? '#ef4444' : isDark ? '#2E2B3F' : '#E9E3FA',
          },
        ]}
      >
        <View style={styles.compactQueueLeft}>
          <Text style={[styles.subTitle, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
            Broadcast Queue
          </Text>
          {!isUnlimitedQueue && (
            <Text
              style={[
                styles.compactQuotaText,
                { color: isQueueFull ? '#ef4444' : isDark ? '#ACA6BB' : '#696575' },
              ]}
            >
              {isQueueFull
                ? `Limit reached (${queueCounts.scheduled}/${queueLimit}) · ${planName}`
                : `${queueCounts.scheduled}/${queueLimit} scheduled · ${planName}`}
            </Text>
          )}
        </View>

        {isQueueFull ? (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/products/social/plans' as any);
            }}
            style={[styles.primaryActionBtn, { backgroundColor: colors.buttonPrimary }]}
          >
            <Text style={[styles.primaryActionBtnText, { color: colors.buttonPrimaryForeground }]}>Upgrade</Text>
          </Pressable>
        ) : (
          <Pressable onPress={handleSchedulePress} style={[styles.primaryActionBtn, { backgroundColor: colors.buttonPrimary }]}>
            <Ionicons name="calendar-outline" size={13} color={colors.buttonPrimaryForeground} />
            <Text style={[styles.primaryActionBtnText, { color: colors.buttonPrimaryForeground }]}>Schedule</Text>
          </Pressable>
        )}
      </View>

      {/* Clean Status Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statusFilterRow}
      >
        {[
          { key: 'ALL', label: 'All', count: queueCounts.all, color: '#6C55C5' },
          { key: 'scheduled', label: 'Scheduled', count: queueCounts.scheduled, color: '#6C55C5' },
          { key: 'sent', label: 'Published', count: queueCounts.sent, color: '#10B981' },
          { key: 'failed', label: 'Failed', count: queueCounts.failed, color: '#EF4444' },
        ].map((tab) => {
          const isSelected = queueStatusFilter === tab.key;
          return (
            <Pressable
              key={tab.key}
              cssInterop={false}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setQueueStatusFilter(tab.key as any);
              }}
              style={({ pressed }) => [
                styles.statusFilterChip,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? 'rgba(108, 85, 197, 0.22)'
                      : '#EDE9FE'
                    : isDark
                      ? '#252230'
                      : '#F5F3FB',
                  borderColor: 'transparent',
                  opacity: pressed ? 0.78 : 1,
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
              <Text
                style={[
                  styles.statusCountInline,
                  {
                    color: isSelected ? tab.color : isDark ? '#696575' : '#948EA5',
                  },
                ]}
              >
                {tab.count}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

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
        <View
          style={[
            styles.queueList,
            {
              backgroundColor: colors.card,
              borderColor: colors.cardBorder,
            },
          ]}
        >
          {filteredQueueList.map((item: any, idx: number) => {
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
                cssInterop={false}
                onPress={() => onSelectPost(item)}
                style={({ pressed }) => [
                  styles.card,
                  {
                    borderTopWidth: idx > 0 ? 1 : 0,
                    borderTopColor: colors.cardBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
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
                  ) : (
                    <View
                      style={[
                        styles.queueThumbContainer,
                        {
                          backgroundColor: isDark ? '#252230' : '#F5F3FB',
                          justifyContent: 'center',
                          alignItems: 'center',
                        },
                      ]}
                    >
                      <Ionicons
                        name={
                          isVideo
                            ? 'videocam-outline'
                            : channels.length > 0
                              ? getChannelMeta(channels[0]).icon
                              : 'document-text-outline'
                        }
                        size={18}
                        color={channels.length > 0 ? getChannelMeta(channels[0]).color : '#6C55C5'}
                      />
                    </View>
                  )}

                  <View style={styles.queueCaptionCol}>
                    <View style={styles.queueTopMetaRow}>
                      <Text
                        style={[styles.postFullCaption, { color: isDark ? '#F5F3FB' : '#1C1A25', flex: 1 }]}
                        numberOfLines={1}
                      >
                        {item.caption || 'No caption'}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: statusMeta.color }]}>
                          {statusMeta.label}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.queueBottomMetaRow}>
                      <View style={styles.channelsRow}>
                        {channels.slice(0, 2).map((ch: string, i: number) => {
                          const meta = getChannelMeta(ch);
                          return (
                            <View key={i} style={styles.chInline}>
                              <Ionicons name={meta.icon} size={11} color={meta.color} />
                              <Text style={[styles.chInlineText, { color: isDark ? '#ACA6BB' : '#696575' }]}>
                                {meta.name}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                      <Text style={[styles.scheduledTimeText, { color: isDark ? '#696575' : '#948EA5' }]} numberOfLines={1}>
                        · {timingText.replace(/^(Fires on|Published|Created):\s*/i, '')}
                      </Text>
                    </View>
                  </View>

                  <Ionicons name="chevron-forward" size={14} color={isDark ? '#696575' : '#ACA6BB'} />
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

                {/* Compact Contextual Actions (only when Retry / Watch / Cancel applies) */}
                {(Boolean(liveUrl) ||
                  (item.status === 'failed' && Boolean(onRetryPost)) ||
                  item.status === 'scheduled' ||
                  item.status === 'queued') && (
                  <View style={styles.cardFooter}>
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
                        style={[styles.actionLink, { borderColor: '#10B981', flexDirection: 'row', justifyContent: 'center' }]}
                      >
                        <Ionicons name="open-outline" size={12} color="#10B981" style={{ marginRight: 4 }} />
                        <Text style={[styles.actionLinkText, { color: '#10B981' }]}>Watch</Text>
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
                )}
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
    gap: 10,
  },
  compactQueueBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  compactQueueLeft: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  subTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  compactQuotaText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#6C55C5',
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 999,
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '600',
  },
  statusFilterRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  statusFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 28,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusFilterLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusCountInline: {
    fontSize: 11,
    fontWeight: '700',
  },
  card: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  queueTopMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  queueBottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  chInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  chInlineText: {
    fontSize: 11.5,
    fontWeight: '500',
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
    width: 46,
    height: 46,
    borderRadius: 10,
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
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 100,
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
