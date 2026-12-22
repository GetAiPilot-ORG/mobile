import React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { useChatTheme } from '../theme/ChatThemeContext';

interface ChatHeaderProps {
  name: string;
  phoneOrHandle?: string;
  avatarUrl?: string | null;
  isVerified?: boolean;
  safeTopInset?: number;
  onBack: () => void;
  onPressProfile?: () => void;
  onOpenOverflow: () => void;
}

/**
 * Platform-themed conversation header reading strictly from useChatTheme(),
 * with an always-visible "<Platform> · <handle/phone>" subtitle so agents never confuse channels.
 */
export const ChatHeader: React.FC<ChatHeaderProps> = ({
  name,
  phoneOrHandle,
  avatarUrl,
  isVerified = false,
  safeTopInset = 0,
  onBack,
  onPressProfile,
  onOpenOverflow,
}) => {
  const theme = useChatTheme();
  const h = theme.header;
  const [avatarError, setAvatarError] = React.useState(false);

  React.useEffect(() => {
    setAvatarError(false);
  }, [avatarUrl]);

  const showAvatarImage =
    typeof avatarUrl === 'string' && avatarUrl.trim().length > 0 && !avatarError;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const initial = (name.trim().charAt(0) || '?').toUpperCase();
  const subtitle = phoneOrHandle
    ? `${theme.platformLabel} · ${phoneOrHandle}`
    : theme.platformLabel;

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingTop: safeTopInset,
          backgroundColor: h.bg,
          borderBottomColor: h.borderColor,
        },
      ]}
    >
      <View style={styles.row}>
        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            onBack();
          }}
          accessibilityRole="button"
          accessibilityLabel="Back to inbox"
          hitSlop={6}
          style={({ pressed }) => [
            styles.iconBtn,
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <Ionicons name="chevron-back" size={22} color={h.iconColor} />
        </Pressable>

        <Pressable
          cssInterop={false}
          onPress={onPressProfile}
          disabled={!onPressProfile}
          style={styles.profilePressable}
        >
          <View
            style={[
              styles.avatar,
              {
                width: h.avatarSize,
                height: h.avatarSize,
                borderRadius: h.avatarSize / 2,
                backgroundColor: h.avatarBg,
                overflow: 'hidden',
              },
            ]}
          >
            {showAvatarImage ? (
              <Image
                source={{ uri: avatarUrl! }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <Text
                style={[styles.avatarText, { color: h.avatarTextColor }]}
                maxFontSizeMultiplier={1.2}
              >
                {initial}
              </Text>
            )}
          </View>

          <View style={styles.centerCol}>
            <View style={styles.identityLine}>
              <Text
                style={[styles.name, { color: h.titleColor }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {name}
              </Text>
              {h.showsVerifiedBadge && isVerified ? (
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={theme.systemBanner.accentColor}
                  accessibilityLabel="Verified contact"
                />
              ) : null}
            </View>

            <Text
              style={[styles.subtitle, { color: h.subtitleColor }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {subtitle}
            </Text>
          </View>
        </Pressable>

        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            onOpenOverflow();
          }}
          accessibilityRole="button"
          accessibilityLabel="Conversation actions"
          hitSlop={6}
          style={({ pressed }) => [
            styles.iconBtn,
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <Ionicons name="ellipsis-vertical" size={20} color={h.iconColor} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
  },
  row: {
    height: 60,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  profilePressable: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  centerCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: 1,
  },
  identityLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 0,
  },
  name: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
});
