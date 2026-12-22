import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  WhatsappIcon,
  TelegramIcon,
  InstagramIcon,
  Facebook01Icon,
} from '@/constants/icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '@/utils/haptics';
import { useTheme, getColors, getPlatformCardShadow, HOME_RADIUS } from '@/theme';

export type ChannelFilterId = 'all' | 'whatsapp' | 'telegram' | 'instagram' | 'facebook';

interface ChannelChipsProps {
  selectedChannel: ChannelFilterId;
  onSelectChannel: (channel: ChannelFilterId) => void;
  channelCounts: {
    all: number;
    whatsapp: number;
    telegram: number;
    instagram: number;
    facebook: number;
  };
  telegramBots?: Array<{ id: string; name: string; count: number }>;
  selectedTelegramBot?: string;
  onSelectTelegramBot?: (botId: string) => void;
}

const CHANNELS: Array<{
  id: ChannelFilterId;
  label: string;
  icon: any;
  activeColor: string;
  activeBgLight: string;
  activeBgDark: string;
}> = [
    {
      id: 'all',
      label: 'All',
      icon: null,
      activeColor: '#7C5CFF',
      activeBgLight: 'rgba(109, 74, 255, 0.12)',
      activeBgDark: 'rgba(124, 92, 255, 0.22)',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: WhatsappIcon,
      activeColor: '#059669',
      activeBgLight: 'rgba(16, 185, 129, 0.12)',
      activeBgDark: 'rgba(52, 211, 153, 0.20)',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      icon: TelegramIcon,
      activeColor: '#0284C7',
      activeBgLight: 'rgba(2, 132, 199, 0.12)',
      activeBgDark: 'rgba(56, 189, 248, 0.20)',
    },
    {
      id: 'instagram',
      label: 'InstaPilot',
      icon: InstagramIcon,
      activeColor: '#DB2777',
      activeBgLight: 'rgba(219, 39, 119, 0.12)',
      activeBgDark: 'rgba(244, 114, 182, 0.20)',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      icon: Facebook01Icon,
      activeColor: '#2563EB',
      activeBgLight: 'rgba(37, 99, 235, 0.12)',
      activeBgDark: 'rgba(96, 165, 250, 0.20)',
    },
  ];

export const ChannelChips: React.FC<ChannelChipsProps> = ({
  selectedChannel,
  onSelectChannel,
  channelCounts,
  telegramBots = [],
  selectedTelegramBot = 'all',
  onSelectTelegramBot,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { width } = useWindowDimensions();
  const isCompact = width < 360;
  const horizontalPad = 12;
  const flatListRef = useRef<FlatList>(null);

  // Auto-scroll selected channel chip into view
  useEffect(() => {
    const index = CHANNELS.findIndex((c) => c.id === selectedChannel);
    if (index > 0 && flatListRef.current) {
      try {
        flatListRef.current.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0.3,
        });
      } catch { }
    }
  }, [selectedChannel]);

  return (
    <View style={styles.wrapper}>
      {/* Scrollable Channel Chips */}
      <View style={styles.scrollWrapper}>
        <FlatList<typeof CHANNELS[number]>
          ref={flatListRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          data={CHANNELS}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.contentContainer,
            { paddingLeft: horizontalPad, paddingRight: 36, gap: isCompact ? 6 : 8 },
          ]}
          onScrollToIndexFailed={() => { }}
          renderItem={({ item: ch }) => {
            const isSelected = selectedChannel === ch.id;
            const count = channelCounts[ch.id] || 0;

            const chipActiveBg = isDark ? ch.activeBgDark : ch.activeBgLight;
            const chipActiveColor = isDark
              ? ch.id === 'all'
                ? '#C4B5FD'
                : ch.id === 'whatsapp'
                  ? '#34D399'
                  : ch.id === 'telegram'
                    ? '#38BDF8'
                    : ch.id === 'instagram'
                      ? '#F472B6'
                      : '#60A5FA'
              : ch.activeColor;

            return (
              <Pressable
                cssInterop={false}
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    try {
                      Haptics.selectionAsync();
                    } catch { }
                  }
                  onSelectChannel(ch.id);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${ch.label} channel, ${count} conversations`}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: isSelected
                      ? chipActiveBg
                      : pressed
                        ? colors.inbox.rowPressedBg
                        : colors.card,
                    borderWidth: 0,
                  },
                  !isSelected && getPlatformCardShadow(isDark, 'sm'),
                ]}
              >
                {ch.icon ? (
                  <HugeiconsIcon
                    icon={ch.icon}
                    size={15}
                    color={isSelected ? chipActiveColor : colors.inbox.chipInactiveText}
                    strokeWidth={2}
                  />
                ) : null}

                <Text
                  style={[
                    styles.chipLabel,
                    {
                      color: isSelected
                        ? chipActiveColor
                        : colors.inbox.chipInactiveText,
                      fontWeight: isSelected ? '700' : '600',
                    },
                  ]}
                  maxFontSizeMultiplier={1.3}
                >
                  {ch.label}
                </Text>

                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(255,255,255,0.12)'
                          : 'rgba(255,255,255,0.75)'
                        : colors.inbox.chipInactiveCountBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      {
                        color: isSelected
                          ? chipActiveColor
                          : colors.inbox.chipInactiveCountText,
                      },
                    ]}
                    maxFontSizeMultiplier={1.3}
                  >
                    {count}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />

        {/* Right-edge fade to indicate horizontal scrollability */}
        <LinearGradient
          colors={['transparent', colors.inbox.fadeBg]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.rightFade}
          pointerEvents="none"
        />
      </View>

      {/* Secondary Telegram Chatbot Pills (if Telegram active and has bots) */}
      {selectedChannel === 'telegram' && telegramBots.length > 1 && onSelectTelegramBot && (
        <View style={styles.botRowWrapper}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={[
              { id: 'all', name: 'All Bots', count: channelCounts.telegram },
              ...telegramBots,
            ]}
            keyExtractor={(b) => b.id}
            contentContainerStyle={[
              styles.botScrollContent,
              { paddingLeft: horizontalPad, paddingRight: 24 },
            ]}
            renderItem={({ item: bot }) => {
              const isSelected = selectedTelegramBot === bot.id;
              return (
                <Pressable
                  onPress={() => onSelectTelegramBot(bot.id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.botChip,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(2, 132, 199, 0.25)'
                          : '#E0F2FE'
                        : colors.card,
                      borderWidth: 0,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.botName,
                      { color: isSelected ? '#0284C7' : colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {bot.name}
                  </Text>
                  <View
                    style={[
                      styles.botCountBadge,
                      {
                        backgroundColor: isSelected
                          ? '#0284C7'
                          : isDark
                            ? 'rgba(255, 255, 255, 0.1)'
                            : 'rgba(0, 0, 0, 0.06)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.botCountText,
                        { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {bot.count}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 4,
  },
  scrollWrapper: {
    position: 'relative',
  },
  contentContainer: {
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 36,
    gap: 8,
  },
  chip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: HOME_RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chipLabel: {
    fontSize: 13,
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: HOME_RADIUS.button,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 11.5,
    fontWeight: '700',
    includeFontPadding: false,
  },
  rightFade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 32,
  },
  botRowWrapper: {
    marginTop: 8,
  },
  botScrollContent: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingRight: 24,
    gap: 6,
  },
  botChip: {
    height: 32,
    paddingHorizontal: 10,
    borderRadius: HOME_RADIUS.large,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  botName: {
    fontSize: 12,
    fontWeight: '600',
    maxWidth: 160,
    includeFontPadding: false,
  },
  botCountBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: HOME_RADIUS.button,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botCountText: {
    fontSize: 11,
    fontWeight: '700',
    includeFontPadding: false,
  },
});


