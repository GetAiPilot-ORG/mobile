import React, { useState } from 'react';
import {
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as Haptics from '@/utils/haptics';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
} from '@/theme';

const YOUTUBE_VIDEO_ID = 'VhEAp5c5hoY';
const YOUTUBE_PLAYLIST_ID = 'PLDj47nukHfiA';
const YOUTUBE_WATCH_URL = `https://www.youtube.com/watch?v=${YOUTUBE_VIDEO_ID}&list=${YOUTUBE_PLAYLIST_ID}`;
const YOUTUBE_THUMBNAIL_URL = `https://img.youtube.com/vi/${YOUTUBE_VIDEO_ID}/hqdefault.jpg`;
const YOUTUBE_EMBED_URL = `https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?list=${YOUTUBE_PLAYLIST_ID}&autoplay=1&rel=0&playsinline=1&modestbranding=1`;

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

interface BottomVideoPlayerCardProps {
  isDark: boolean;
}

/**
 * Rectangular 16:9 inline video player card rendered at the bottom of the dashboard.
 */
export const BottomVideoPlayerCard: React.FC<BottomVideoPlayerCardProps> = ({
  isDark,
}) => {
  const colors = getColors(isDark);
  const [isPlaying, setIsPlaying] = useState(false);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handlePlay = () => {
    triggerHaptic();
    setIsPlaying(true);
  };

  const handleStop = () => {
    triggerHaptic();
    setIsPlaying(false);
  };

  const handleOpenExternal = () => {
    triggerHaptic();
    Linking.openURL(YOUTUBE_WATCH_URL).catch(() => {});
  };

  return (
    <View style={styles.outerWrap}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? colors.card : '#FFFFFF',
            borderWidth: 0,
          },
          getPlatformCardShadow(isDark, 'sm'),
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text
              style={[styles.title, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              Product Walkthrough
            </Text>
            <Text
              style={[styles.subtitle, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              See how GetAiPilot automates leads, chats & sales
            </Text>
          </View>

          <View style={styles.headerActions}>
            {isPlaying ? (
              <Pressable
                cssInterop={false}
                onPress={handleStop}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Stop video playback"
                style={({ pressed }) => [
                  styles.actionPill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.1)'
                      : colors.surfaceSecondary,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Ionicons name="close" size={13} color={colors.textPrimary} />
              </Pressable>
            ) : null}

            <Pressable
              cssInterop={false}
              onPress={handleOpenExternal}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Open video in YouTube"
              style={({ pressed }) => [
                styles.actionPill,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : colors.surfaceSecondary,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text
                style={[styles.externalText, { color: colors.textSecondary }]}
              >
                YouTube
              </Text>
              <Ionicons
                name="open-outline"
                size={12}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.playerBox}>
          {isPlaying ? (
            Platform.OS === 'web' ? (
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
            )
          ) : (
            <Pressable
              cssInterop={false}
              onPress={handlePlay}
              accessibilityRole="button"
              accessibilityLabel="Play product walkthrough video"
              style={({ pressed }) => [
                styles.thumbnailPressable,
                { opacity: pressed ? 0.92 : 1 },
              ]}
            >
              <Image
                source={{ uri: YOUTUBE_THUMBNAIL_URL }}
                style={styles.thumbnailImage}
                resizeMode="cover"
              />
              <View style={styles.scrim} />
              <View style={styles.playOuter}>
                <View style={styles.playInner}>
                  <Ionicons
                    name="play"
                    size={22}
                    color="#FFFFFF"
                    style={styles.playIconOffset}
                  />
                </View>
              </View>
              <View style={styles.bottomBadge}>
                <Ionicons name="play-circle" size={13} color="#FFFFFF" />
                <Text style={styles.bottomBadgeText}>Tap to play</Text>
              </View>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.lg,
  },
  card: {
    borderRadius: HOME_RADIUS.card,
    padding: HOME_SPACING.md,
    gap: HOME_SPACING.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: HOME_SPACING.sm,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.pill,
  },
  externalText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  playerBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  webView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  thumbnailPressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
  },
  playOuter: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playInner: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconOffset: {
    marginLeft: 2,
  },
  bottomBadge: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  bottomBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
});
