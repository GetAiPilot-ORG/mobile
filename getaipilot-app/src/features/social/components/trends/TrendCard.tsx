import React, { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  Activity01Icon,
  ArrowUpRight01Icon,
  BrowserIcon,
  BubbleChatIcon,
  CheckmarkCircle01Icon,
  Edit02Icon,
  Folder01Icon,
  Forward01Icon,
  InstagramIcon,
  Search01Icon,
  ShuffleIcon,
  TelescopeIcon,
} from '@/constants/icons';
import * as Haptics from '@/utils/haptics';
import { getColors, HOME_RADIUS } from '@/theme';
import { TrendItem } from '../../types';
import { PinterestBrandIcon, YouTubeShortsBrandIcon } from './PlatformBrandIcons';
import { formatCompact, getBestMediaUrl, getPlatformMeta } from './trendUtils';

interface TrendCardProps {
  trend: TrendItem;
  index: number;
  isSaved: boolean;
  onToggleSave: (trend: TrendItem) => void;
  onPressCard: (trend: TrendItem) => void;
  onUseIdea: (trend: TrendItem) => void;
  onRemix?: (trend: TrendItem) => void;
  isDark: boolean;
}

function getPlatformIcon(platformRaw: string = '') {
  const p = (platformRaw || '').toLowerCase();
  if (p.includes('instagram')) return InstagramIcon;
  if (p.includes('google_trends') || p.includes('trend')) return Activity01Icon;
  if (p.includes('gnews') || p.includes('news')) return BrowserIcon;
  if (p.includes('youtube') || p.includes('pexels')) return Forward01Icon;
  return TelescopeIcon;
}

export const TrendCard: React.FC<TrendCardProps> = ({
  trend,
  index,
  isSaved,
  onToggleSave,
  onPressCard,
  onUseIdea,
  onRemix,
  isDark,
}) => {
  const [imgError, setImgError] = useState(false);
  const colors = getColors(isDark);
  const rawPlatform = (trend.source_platform || trend.platform || '').toLowerCase();
  const isGoogleTrend = rawPlatform === 'google_trends';
  const platform = getPlatformMeta(rawPlatform);
  const platformIcon = getPlatformIcon(rawPlatform);

  const views = trend.metrics?.views;
  const likes = trend.metrics?.likes;
  const comments = trend.metrics?.comments;
  const saves = trend.metrics?.saves;
  const searchVolume = trend.metrics?.searchVolume;
  const duration = trend.metrics?.duration || (trend.duration ? `${trend.duration}s` : null);
  const sourceName = trend.metrics?.source || trend.creator;
  const mediaUrl = getBestMediaUrl(trend);
  const rank = trend.metrics?.rank ?? index + 1;
  const isShort =
    Boolean(trend.is_short) ||
    String(trend.source_url || '').includes('/shorts/');
  const isVideo =
    trend.content_type === 'video' ||
    trend.content_type === 'reel_video' ||
    Boolean(trend.video_url) ||
    rawPlatform === 'youtube';

  const primaryTag =
    Array.isArray(trend.niche_tags) && trend.niche_tags.length > 0
      ? trend.niche_tags[0]
      : null;

  // Dedicated high-contrast Search Surge card for Google Trends (mirrors web TrendFeedPage)
  if (isGoogleTrend) {
    const relatedList = Array.isArray(trend.related_queries)
      ? trend.related_queries
      : Array.isArray(trend.niche_tags)
        ? trend.niche_tags
        : [];

    return (
      <View
        style={[
          styles.searchSurgeCard,
          {
            backgroundColor: isDark ? '#1C1A25' : '#F5F3FB',
            borderColor: isDark ? 'rgba(108, 85, 197, 0.32)' : '#E9E3FA',
          },
        ]}
      >
        <View style={styles.searchSurgeHeader}>
          <Pressable
            cssInterop={false}
            onPress={() => onPressCard(trend)}
            style={styles.searchSurgeHeaderClick}
          >
            <View
              style={[
                styles.searchSurgeBadge,
                {
                  backgroundColor: isDark ? 'rgba(108, 85, 197, 0.22)' : '#EDE9FE',
                },
              ]}
            >
              <HugeiconsIcon icon={Activity01Icon} size={11} color="#6C55C5" />
              <Text style={[styles.searchSurgeBadgeText, { color: isDark ? '#C4B5FD' : '#55419F' }]}>
                Search Surge
              </Text>
            </View>
          </Pressable>
          <Pressable
            cssInterop={false}
            hitSlop={8}
            onPress={() => onToggleSave(trend)}
            accessibilityRole="button"
            accessibilityLabel={isSaved ? 'Remove from saved' : 'Save idea'}
            style={[
              styles.surgeSaveBtn,
              {
                backgroundColor: isSaved
                  ? colors.buttonPrimary
                  : isDark
                    ? 'rgba(255,255,255,0.12)'
                    : '#FFFFFF',
              },
            ]}
          >
            <HugeiconsIcon
              icon={isSaved ? CheckmarkCircle01Icon : Folder01Icon}
              size={13}
              color={isSaved ? colors.buttonPrimaryForeground : isDark ? '#FFFFFF' : '#6C55C5'}
            />
          </Pressable>
        </View>

        <Pressable
          cssInterop={false}
          onPress={() => onPressCard(trend)}
          style={({ pressed }) => [
            styles.surgeBodyClick,
            { opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text
            style={[
              styles.searchSurgeTitle,
              { color: isDark ? '#F5F3FB' : '#1C1A25' },
            ]}
            numberOfLines={2}
          >
            {trend.title || trend.caption || 'Trending Search'}
          </Text>
        </Pressable>

        <View style={styles.searchSurgeFooter}>
          {Boolean(searchVolume) ? (
            <View style={styles.searchVolumeRow}>
              <HugeiconsIcon icon={Search01Icon} size={11} color="#10B981" />
              <Text style={styles.searchVolumeText}>
                {Number.isFinite(Number(searchVolume))
                  ? `${formatCompact(Number(searchVolume))} searches`
                  : `${String(searchVolume)} searches`}
              </Text>
            </View>
          ) : (
            <View />
          )}
          <Pressable
            cssInterop={false}
            hitSlop={6}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              if (onRemix) {
                onRemix(trend);
              } else {
                onUseIdea(trend);
              }
            }}
            style={({ pressed }) => [styles.inlineRemixLink, { opacity: pressed ? 0.65 : 1 }]}
          >
            <Text style={styles.inlineRemixText}>Remix</Text>
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={11} color="#6C55C5" />
          </Pressable>
        </View>
      </View>
    );
  }

  const hasPositive = (val: unknown): val is number =>
    val != null && Number.isFinite(Number(val)) && Number(val) > 0;

  const rawTitle = (trend.title || trend.caption || 'Trending idea').trim();
  const strippedTitle = rawTitle.replace(/(?:\s+#[^\s#]+){2,}$/g, '').trim();
  const displayTitle = strippedTitle.length >= 6 ? strippedTitle : rawTitle;
  const cardHeight = index % 3 === 0 ? 248 : index % 2 === 0 ? 196 : 220;

  const primaryMetric =
    hasPositive(views)
      ? { icon: TelescopeIcon, val: formatCompact(Number(views)) }
      : hasPositive(likes)
        ? { icon: Activity01Icon, val: formatCompact(Number(likes)) }
        : hasPositive(comments)
          ? { icon: BubbleChatIcon, val: formatCompact(Number(comments)) }
          : hasPositive(saves)
            ? { icon: Folder01Icon, val: formatCompact(Number(saves)) }
            : hasPositive(searchVolume)
              ? { icon: Search01Icon, val: formatCompact(Number(searchVolume)) }
              : null;

  const secondaryMetric =
    hasPositive(views) && hasPositive(likes)
      ? { icon: Activity01Icon, val: formatCompact(Number(likes)) }
      : hasPositive(views) && hasPositive(comments)
        ? { icon: BubbleChatIcon, val: formatCompact(Number(comments)) }
        : hasPositive(likes) && hasPositive(saves)
          ? { icon: Folder01Icon, val: formatCompact(Number(saves)) }
          : null;

  return (
    <View style={[styles.cardOuter, { height: cardHeight, backgroundColor: isDark ? '#1C1A25' : '#1E1B29' }]}>
      <Pressable
        cssInterop={false}
        onPress={() => onPressCard(trend)}
        accessibilityRole="button"
        accessibilityLabel={trend.title || trend.caption || 'Open trend details'}
        style={({ pressed }) => [
          styles.fullCardPress,
          { opacity: pressed ? 0.92 : 1 },
        ]}
      >
        {mediaUrl && !imgError ? (
          <Image
            source={{ uri: mediaUrl }}
            style={styles.thumbnailImage}
            resizeMode="cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <View style={styles.thumbnailFallback}>
            {rawPlatform.includes('pinterest') ? (
              <PinterestBrandIcon size={34} />
            ) : rawPlatform.includes('youtube') ? (
              <YouTubeShortsBrandIcon size={34} />
            ) : (
              <HugeiconsIcon icon={platformIcon} size={32} color={platform.color} />
            )}
          </View>
        )}

        {/* Smooth Multi-Step Bottom Scrim for Crisp White Typography */}
        <View pointerEvents="none" style={styles.scrimTopFade} />
        <View pointerEvents="none" style={styles.scrimBottomDark} />

        {/* Top-Left: Subtle Frosted Platform Pill */}
        <View style={styles.platformBadgeFloating}>
          {rawPlatform.includes('pinterest') ? (
            <PinterestBrandIcon size={11} />
          ) : rawPlatform.includes('youtube') ? (
            <YouTubeShortsBrandIcon size={11} />
          ) : (
            <HugeiconsIcon icon={platformIcon} size={11} color="#FFFFFF" />
          )}
          <Text style={styles.platformBadgeFloatingText}>
            {rawPlatform.includes('pinterest')
              ? 'Pinterest'
              : isShort
                ? 'Shorts'
                : platform.label}
          </Text>
        </View>

        {/* Bottom Overlay Content: Title + Metrics (inside card Pressable) */}
        <View style={styles.overlayBody}>
          <Text style={styles.overlayTitleText} numberOfLines={2}>
            {displayTitle}
          </Text>

          <View style={[styles.overlayFooterRow, { paddingRight: 78 }]}>
            <View style={[styles.metricsGroup, { flexShrink: 1, minWidth: 0 }]}>
              {primaryMetric?.val ? (
                <>
                  <View style={styles.metricItem}>
                    <HugeiconsIcon
                      icon={primaryMetric.icon}
                      size={11}
                      color="rgba(255,255,255,0.78)"
                    />
                    <Text style={styles.overlayMetricText}>{primaryMetric.val}</Text>
                  </View>
                  {secondaryMetric?.val && (
                    <View style={styles.metricItem}>
                      <HugeiconsIcon
                        icon={secondaryMetric.icon}
                        size={11}
                        color="rgba(255,255,255,0.78)"
                      />
                      <Text style={styles.overlayMetricText}>{secondaryMetric.val}</Text>
                    </View>
                  )}
                </>
              ) : (
                <Text style={styles.overlayMetricText} numberOfLines={1}>
                  {sourceName || platform.label}
                </Text>
              )}
              {Boolean(duration) && (
                <Text style={styles.overlayDurationText}>· {duration}</Text>
              )}
            </View>
          </View>
        </View>
      </Pressable>

      {/* Bottom-Right: Sibling Remix Pill (never nested inside card Pressable) */}
      <Pressable
        cssInterop={false}
        hitSlop={6}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          if (onRemix) {
            onRemix(trend);
          } else {
            onUseIdea(trend);
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={`Remix idea: ${trend.title || ''}`}
        style={({ pressed }) => [
          styles.overlayRemixBtn,
          styles.overlayRemixBtnAbs,
          { opacity: pressed ? 0.75 : 1 },
        ]}
      >
        <Text style={styles.overlayRemixText}>Remix</Text>
        <HugeiconsIcon icon={ArrowUpRight01Icon} size={11} color="#FFFFFF" />
      </Pressable>

      {/* Top-Right: Frosted Save Button */}
      <Pressable
        cssInterop={false}
        hitSlop={8}
        onPress={() => onToggleSave(trend)}
        accessibilityRole="button"
        accessibilityLabel={isSaved ? 'Remove from saved' : 'Save idea'}
        style={({ pressed }) => [
          styles.saveBadgeFloating,
          {
            backgroundColor: isSaved ? '#6C55C5' : 'rgba(18, 17, 24, 0.55)',
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <HugeiconsIcon
          icon={isSaved ? CheckmarkCircle01Icon : Folder01Icon}
          size={12}
          color="#FFFFFF"
        />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  cardOuter: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  fullCardPress: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  scrimTopFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '34%',
    height: '26%',
    backgroundColor: 'rgba(16, 15, 24, 0.25)',
  },
  scrimBottomDark: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '38%',
    backgroundColor: 'rgba(16, 15, 24, 0.78)',
  },
  overlayBody: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 12,
    gap: 6,
  },
  overlayTitleText: {
    fontSize: 13,
    lineHeight: 17.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  overlayFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  overlayMetricText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.82)',
  },
  overlayDurationText: {
    fontSize: 10,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.65)',
  },
  overlayRemixBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  overlayRemixBtnAbs: {
    position: 'absolute',
    right: 12,
    bottom: 11,
  },
  overlayRemixText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  thumbnailWrapper: {
    width: '100%',
    height: 156,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  thumbPressArea: {
    width: '100%',
    height: '100%',
  },
  searchSurgeHeaderClick: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  surgeBodyClick: {
    gap: 8,
  },
  cardInfoPressArea: {
    gap: 6,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLeftOverlays: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  platformBadgeText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  formatBadgeFloating: {
    backgroundColor: 'rgba(112, 85, 232, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.button,
  },
  formatBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bookmarkBtnFloating: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBadgeFloating: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  platformBadgeFloating: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(18, 17, 24, 0.58)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  platformBadgeFloatingText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveBadgeFloating: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  rankBadgeFloating: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.sm,
  },
  rankBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardBody: {
    paddingHorizontal: 4,
    paddingTop: 7,
    paddingBottom: 4,
    gap: 4,
  },
  matchedTopicChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
  },
  matchedTopicText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  creatorText: {
    fontSize: 10.5,
    fontWeight: '400',
  },
  creatorBold: {
    fontWeight: '600',
  },
  titleText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 2,
  },
  metricsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 0,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metricText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  tagPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 7,
    flexShrink: 1,
    minWidth: 0,
  },
  tagPillText: {
    fontSize: 9.5,
    fontWeight: '600',
  },
  inlineRemixLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(108, 85, 197, 0.1)',
  },
  inlineRemixText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#6C55C5',
  },
  searchSurgeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 2,
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  remixBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 30,
    borderRadius: 999,
    backgroundColor: '#6C55C5',
  },
  remixBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  useIdeaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 0,
  },
  useIdeaBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6C55C5',
    letterSpacing: -0.1,
  },
  // Google Trends Search Surge card
  searchSurgeCard: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  searchSurgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  searchSurgeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: HOME_RADIUS.button,
  },
  searchSurgeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B9A8FF',
  },
  searchSurgeRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  surgeRankPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
  },
  surgeRankText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#34D399',
  },
  surgeSaveBtn: {
    width: 24,
    height: 24,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchedTopicChipDark: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(167, 139, 250, 0.16)',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: HOME_RADIUS.sm,
  },
  matchedTopicTextDark: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#E9E3FA',
  },
  searchSurgeTitle: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '700',
    color: '#F5F3FB',
  },
  searchVolumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  searchVolumeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#34D399',
  },
  surgeTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  surgeTagChip: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
  },
  surgeTagText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#E9E6F2',
  },
  surgeRemixBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3.5,
    height: 27,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  surgeRemixBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  surgeUseBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3.5,
    height: 27,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(199,210,254,0.25)',
  },
  surgeUseBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#F0EEF8',
  },
});
