import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme, getColors, HOME_RADIUS } from '../../../theme';

interface HubProgressCardProps {
  total: number;
  completed: number;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const HubProgressCard: React.FC<HubProgressCardProps> = ({
  total,
  completed,
  onRefresh,
  isRefreshing,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const percentage = Math.round((completed / (total || 1)) * 100);

  const handleRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onRefresh();
  };

  return (
    <View
      className="p-3.5 mb-3.5"
      style={{
        backgroundColor: colors.card,
        borderColor: colors.cardBorder,
        borderWidth: 1,
        borderRadius: HOME_RADIUS.large,
      }}
    >
      <View className="flex-row justify-between items-center gap-2 mb-3">
        <View className="flex-1 flex-row items-center gap-2.5 min-w-0">
          <View
            className="w-9 h-9 bg-[#6C55C5]/10 justify-center items-center flex-shrink-0"
            style={{ borderRadius: HOME_RADIUS.button }}
          >
            <Ionicons name="apps" size={18} color="#6C55C5" />
          </View>
          <View className="flex-1 min-w-0">
            <Text
              className="text-sm font-bold tracking-tight"
              style={{ color: colors.text }}
              numberOfLines={1}
            >
              Connected Platforms Hub
            </Text>
            <Text className="text-[11px] text-[#64748B] mt-0.5" numberOfLines={1}>
              {completed}/{total} platform modules configured
            </Text>
          </View>
        </View>
        <Pressable
          className={`flex-row items-center gap-1 bg-[#6C55C5]/10 px-2 py-1.5 border border-[#6C55C5]/20 flex-shrink-0 active:opacity-70 ${
            isRefreshing ? 'opacity-60' : ''
          }`}
          style={{ borderRadius: HOME_RADIUS.sm }}
          onPress={handleRefresh}
          disabled={isRefreshing}
          hitSlop={6}
        >
          <Ionicons name="refresh" size={12} color="#6C55C5" />
          <Text className="text-[11px] font-bold text-[#6C55C5]">
            {isRefreshing ? 'Checking...' : 'Refresh'}
          </Text>
        </Pressable>
      </View>

      <View
        className="mt-0.5 p-2.5"
        style={{ backgroundColor: colors.backgroundSecondary, borderRadius: HOME_RADIUS.card }}
      >
        <View className="flex-row justify-between items-center mb-1.5">
          <Text className="text-[10px] font-bold  text-[#64748B]">
            SETUP PROGRESS
          </Text>
          <Text
            className="text-[11px] font-bold"
            style={{ color: percentage === 100 ? '#10B981' : '#6C55C5' }}
          >
            {completed}/{total} Completed ({percentage}%)
          </Text>
        </View>
        <View
          className="h-1.5 overflow-hidden"
          style={{ backgroundColor: colors.card, borderRadius: HOME_RADIUS.pill }}
        >
          <View
            className="h-full"
            style={{
              width: `${percentage}%`,
              backgroundColor: percentage === 100 ? '#10B981' : '#6C55C5',
              borderRadius: HOME_RADIUS.pill,
            }}
          />
        </View>
      </View>
    </View>
  );
};
