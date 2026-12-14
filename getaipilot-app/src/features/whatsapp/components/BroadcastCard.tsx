import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useProductPalette } from '@/components/ProductUI';
import { WhatsAppBroadcast } from '../types';
import { HOME_RADIUS } from '@/theme';

interface BroadcastCardProps { broadcast: WhatsAppBroadcast; onPress?: (broadcast: WhatsAppBroadcast) => void; }

export const BroadcastCard: React.FC<BroadcastCardProps> = ({ broadcast, onPress }) => {
  const colors = useProductPalette();
  const cost = ((broadcast.actual_cost_paise ?? broadcast.estimated_cost_paise ?? 0) / 100).toFixed(2);
  const statusLabel = broadcast.status.replace(/_/g, ' ');
  return (
    <Pressable
      cssInterop={false}
      onPress={() => onPress?.(broadcast)}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={broadcast.name}
      style={({ pressed }) => ({
        backgroundColor: colors.card,
        borderRadius: HOME_RADIUS.sm,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 8,
        gap: 10,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: HOME_RADIUS.button, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="megaphone-outline" size={16} color={colors.text} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
            {broadcast.name}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 11 }} numberOfLines={1}>
            {statusLabel} · {broadcast.template_name}
          </Text>
        </View>
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary }}>₹{cost}</Text>
        <Ionicons name="chevron-forward" size={15} color={colors.iconSecondary} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border, gap: 12 }}>
        {[
          { label: 'Recipients', value: broadcast.recipients_count },
          { label: 'Delivered', value: broadcast.delivered_count },
          { label: 'Read', value: broadcast.read_count },
        ].map((item) => (
          <View key={item.label} style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{item.value.toLocaleString()}</Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>{item.label}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
};
