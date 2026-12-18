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
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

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
      activeColor: '#7055E8',
      activeBgLight: 'rgba(112, 85, 232, 0.12)',
      activeBgDark: 'rgba(112, 85, 232, 0.22)',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: WhatsappIcon,
      activeColor: '#16A34A',
      activeBgLight: 'rgba(34, 197, 94, 0.12)',
      activeBgDark: 'rgba(34, 197, 94, 0.22)',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      icon: TelegramIcon,
      activeColor: '#0284C7',
      activeBgLight: 'rgba(14, 165, 233, 0.12)',
      activeBgDark: 'rgba(14, 165, 233, 0.22)',
    },
    {
      id: 'instagram',
      label: 'InstaPilot',
      icon: InstagramIcon,
      activeColor: '#DB2777',
      activeBgLight: 'rgba(236, 72, 153, 0.12)',
      activeBgDark: 'rgba(236, 72, 153, 0.22)',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      icon: Facebook01Icon,
      activeColor: '#2563EB',
      activeBgLight: 'rgba(59, 130, 246, 0.12)',
      activeBgDark: 'rgba(59, 130, 246, 0.22)',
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
  const horizontalPad = isCompact ? 12 : 16;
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
                      ? colors.inbox.chipActiveBg
                      : pressed
                        ? colors.inbox.rowPressedBg
                        : colors.inbox.chipInactiveBg,
                    borderWidth: isDark ? 0 : 1,
                    borderColor: isSelected
                      ? colors.inbox.chipActiveBg
                      : colors.inbox.chipInactiveBorder,
                  },
                ]}
              >
                {ch.icon ? (
                  <HugeiconsIcon
                    icon={ch.icon}
                    size={15}
                    color={isSelected ? colors.inbox.chipActiveText : colors.inbox.chipInactiveText}
                    strokeWidth={2}
                  />
                ) : null}

                <Text
                  style={[
                    styles.chipLabel,
                    {
                      color: isSelected
                        ? colors.inbox.chipActiveText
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
                        ? colors.inbox.chipActiveCountBg
                        : colors.inbox.chipInactiveCountBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      {
                        color: isSelected
                          ? colors.inbox.chipActiveText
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
                      borderWidth: isDark ? 0 : 1,
                      borderColor: isSelected
                        ? '#0284C7'
                        : colors.cardBorder,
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
    marginBottom: 8,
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
    borderRadius: HOME_RADIUS.large,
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


