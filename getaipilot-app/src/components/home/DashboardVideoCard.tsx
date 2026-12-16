import React, { useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, {
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { WebView } from 'react-native-webview';
import * as Haptics from '@/utils/haptics';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
} from '@/theme';

const YOUTUBE_VIDEO_ID = 'Gog9ndw5vMQ';
const YOUTUBE_WATCH_URL = `https://www.youtube.com/watch?v=${YOUTUBE_VIDEO_ID}`;
const YOUTUBE_THUMBNAIL_URL = `https://img.youtube.com/vi/${YOUTUBE_VIDEO_ID}/hqdefault.jpg`;
const YOUTUBE_EMBED_URL = `https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&rel=0&playsinline=1&modestbranding=1`;

const EMBED_HTML = `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
      iframe { width: 100%; height: 100%; border: 0; }
    </style>
  </head>
  <body>
    <iframe
      src="${YOUTUBE_EMBED_URL}"
      title="What is GetAiPilot"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen
    ></iframe>
  </body>
</html>`;

const BANNER_HEIGHT = 128;
const CIRCLE_SIZE = 104;
const CIRCLE_RIGHT_INSET = 6;
const BAR_TOP = 10;
const BAR_BOTTOM = BANNER_HEIGHT - BAR_TOP;
const NOTCH_RADIUS = CIRCLE_SIZE / 2 + 6; // 6px curved gap hugging the video circle

interface DashboardVideoCardProps {
  isDark: boolean;
}

export const DashboardVideoCard: React.FC<DashboardVideoCardProps> = ({
  isDark,
}) => {
  const colors = getColors(isDark);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [bannerWidth, setBannerWidth] = useState(340);

  const handleOpenModal = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setIsVideoModalOpen(true);
  };

  const handleCloseModal = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setIsVideoModalOpen(false);
  };

  const handleOpenExternal = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    Linking.openURL(YOUTUBE_WATCH_URL).catch(() => {});
  };

  // Curvy concave SVG background geometry anchored to right-side circle
  const w = Math.max(260, bannerWidth);
  const h = BANNER_HEIGHT;
  const cy = h / 2;
  const cx = w - CIRCLE_SIZE / 2 - CIRCLE_RIGHT_INSET;
  const dy = cy - BAR_TOP;
  const dx = Math.sqrt(Math.max(0, NOTCH_RADIUS * NOTCH_RADIUS - dy * dy));
  const xMeet = Math.max(120, cx - dx);
  const leftR = 24;
  const rightCradleX = cx - 4;
  const rightR = 26;

  const leftBarPath = [
    `M ${leftR} ${BAR_TOP}`,
    `L ${xMeet} ${BAR_TOP}`,
    `A ${NOTCH_RADIUS} ${NOTCH_RADIUS} 0 0 0 ${xMeet} ${BAR_BOTTOM}`,
    `L ${leftR} ${BAR_BOTTOM}`,
    `Q 0 ${BAR_BOTTOM} 0 ${BAR_BOTTOM - leftR}`,
    `L 0 ${BAR_TOP + leftR}`,
    `Q 0 ${BAR_TOP} ${leftR} ${BAR_TOP}`,
    'Z',
  ].join(' ');

  const rightCradlePath = [
    `M ${rightCradleX} 0`,
    `L ${w - rightR} 0`,
    `Q ${w} 0 ${w} ${rightR}`,
    `L ${w} ${h - rightR}`,
    `Q ${w} ${h} ${w - rightR} ${h}`,
    `L ${rightCradleX} ${h}`,
    'Z',
  ].join(' ');

  const barStartColor = isDark ? '#202636' : '#EEF0FF';
  const barEndColor = isDark ? '#191D27' : '#FFFFFF';
  const cradleStartColor = isDark ? '#2B2445' : '#E3DFFC';
  const cradleEndColor = isDark ? '#1F2333' : '#F3F0FF';

  return (
    <View style={styles.outerWrap}>
      {/* Curvy Banner Bar with Right-Side Overlapping Video Circle */}
      <View
        style={styles.bannerWrapper}
        onLayout={(e) => {
          const measured = Math.round(e.nativeEvent.layout.width);
          if (measured > 200 && Math.abs(measured - bannerWidth) > 2) {
            setBannerWidth(measured);
          }
        }}
      >
        {/* Curvy SVG Backdrop */}
        <Svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          style={styles.svgBackdrop}
          pointerEvents="none"
        >
          <Defs>
            <SvgGradient id="curvyBarGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={barStartColor} />
              <Stop offset="1" stopColor={barEndColor} />
            </SvgGradient>
            <SvgGradient id="curvyCradleGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={cradleStartColor} />
              <Stop offset="1" stopColor={cradleEndColor} />
            </SvgGradient>
          </Defs>
          <Path d={rightCradlePath} fill="url(#curvyCradleGrad)" />
          <Path d={leftBarPath} fill="url(#curvyBarGrad)" />
        </Svg>

        {/* Left Text & Actions */}
        <View style={styles.bannerTouchArea}>
          <View style={styles.textBlock}>
            <Pressable
              cssInterop={false}
              onPress={handleOpenModal}
              accessibilityRole="button"
              accessibilityLabel="What is GetAiPilot? Watch video walkthrough"
              style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
            >
              <Text
                style={[styles.title, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                What is GetAiPilot?
              </Text>
              <Text
                style={[styles.subtitle, { color: colors.textSecondary }]}
                numberOfLines={2}
              >
                Watch how AI automates leads, chats & sales
              </Text>
            </Pressable>
            <View style={styles.actionsRow}>
              <Pressable
                cssInterop={false}
                onPress={handleOpenModal}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Watch video walkthrough"
                style={({ pressed }) => [
                  styles.watchPill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.18)'
                      : '#FEF2F2',
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Ionicons name="play" size={11} color="#EF4444" />
                <Text style={styles.watchPillText}>Watch Video</Text>
              </Pressable>

              <Pressable
                cssInterop={false}
                onPress={handleOpenExternal}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Open video in YouTube"
                style={({ pressed }) => [
                  styles.externalPill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(255, 255, 255, 0.85)',
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.externalPillText,
                    { color: colors.textSecondary },
                  ]}
                >
                  YouTube
                </Text>
                <Ionicons
                  name="open-outline"
                  size={11}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Right-Hand Overlapping Circular Video Thumbnail + YouTube Play Button */}
        <Pressable
          cssInterop={false}
          onPress={handleOpenModal}
          accessibilityRole="button"
          accessibilityLabel="Play What is GetAiPilot video"
          style={({ pressed }) => [
            styles.videoCircleWrap,
            {
              borderColor: colors.background,
              backgroundColor: isDark ? '#0B0D14' : '#111827',
              transform: [{ scale: pressed ? 0.95 : 1 }],
            },
            getPlatformCardShadow(isDark, 'md'),
          ]}
        >
          <Image
            source={{ uri: YOUTUBE_THUMBNAIL_URL }}
            style={styles.circleThumb}
            resizeMode="cover"
          />
          <View style={styles.circleScrim} />
          <View style={styles.playBadgeOuter}>
            <View style={styles.playBadgeInner}>
              <Ionicons
                name="play"
                size={19}
                color="#FFFFFF"
                style={styles.playIconOffset}
              />
            </View>
          </View>
        </Pressable>
      </View>

      {/* Simple Video Modal with Close Button */}
      <Modal
        visible={isVideoModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleCloseModal}
            accessibilityRole="button"
            accessibilityLabel="Close video modal"
          />

          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? '#15151C' : '#FFFFFF',
                borderWidth: isDark ? 1 : 0,
                borderColor: 'rgba(255, 255, 255, 0.1)',
              },
              getPlatformCardShadow(isDark, 'md'),
            ]}
          >
            <View style={styles.modalHeader}>
              <Text
                numberOfLines={1}
                style={[styles.modalTitle, { color: colors.textPrimary }]}
              >
                What is GetAiPilot?
              </Text>
              <Pressable
                onPress={handleCloseModal}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close video"
                style={({ pressed }) => [
                  styles.modalCloseBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.1)'
                      : colors.surfaceSecondary,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Ionicons name="close" size={18} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.playerFrame}>
              {Platform.OS === 'web' ? (
                React.createElement('iframe', {
                  src: YOUTUBE_EMBED_URL,
                  title: 'What is GetAiPilot',
                  allow:
                    'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
                  allowFullScreen: true,
                  style: {
                    width: '100%',
                    height: '100%',
                    border: 'none',
                  },
                })
              ) : (
                <WebView
                  source={{
                    html: EMBED_HTML,
                    baseUrl: 'https://www.getaipilot.in',
                  }}
                  style={styles.webView}
                  javaScriptEnabled
                  domStorageEnabled
                  allowsInlineMediaPlayback
                  mediaPlaybackRequiresUserAction={false}
                  allowsFullscreenVideo
                  scrollEnabled={false}
                />
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.lg,
  },
  bannerWrapper: {
    position: 'relative',
    height: BANNER_HEIGHT,
    justifyContent: 'center',
  },
  svgBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  bannerTouchArea: {
    marginTop: BAR_TOP,
    height: BAR_BOTTOM - BAR_TOP,
    paddingLeft: HOME_SPACING.md + 2,
    paddingRight: CIRCLE_SIZE + CIRCLE_RIGHT_INSET + 22,
    paddingVertical: 14,
    justifyContent: 'center',
  },
  textBlock: {
    gap: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.25,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  watchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  watchPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#EF4444',
  },
  externalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
  },
  externalPillText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  videoCircleWrap: {
    position: 'absolute',
    right: CIRCLE_RIGHT_INSET,
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 4,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleThumb: {
    width: '100%',
    height: '100%',
  },
  circleScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.24)',
  },
  playBadgeOuter: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadgeInner: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconOffset: {
    marginLeft: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: HOME_SPACING.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    borderRadius: HOME_RADIUS.large,
    padding: HOME_SPACING.sm,
    gap: HOME_SPACING.xs,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    flex: 1,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: HOME_RADIUS.card,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  webView: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
