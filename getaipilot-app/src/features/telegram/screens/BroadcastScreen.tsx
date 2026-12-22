import { ProductRow, useProductPalette } from "@/components/ProductUI";
import * as Haptics from '@/utils/haptics';
import React from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { ListCard, PrimaryButton, ScreenHeader } from '../components/ui';
import { TelegramToolKey } from '../types';
import { HOME_RADIUS } from '@/theme';

interface Props {
  chats?: any[];
  isBroadcasting?: boolean;
  onOpenModal: (key: TelegramToolKey) => void;
  summary?: any;
}

const SETUP_STEPS = [
  'Open @Gapbroadcastbot in Telegram and tap Start.',
  'Connect your bot or select your subscriber audience.',
  'Send formatted text, media, or inline CTA buttons to all subscribers.',
];

export const BroadcastScreen: React.FC<Props> = ({ summary }) => {
  const colors = useProductPalette();
  const telegramUserId = summary?.telegramUserId;

  const handleOpenBot = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    Linking.openURL('https://t.me/Gapbroadcastbot').catch(() => {});
  };

  return (
    <View style={{ gap: 14 }}>
      <ScreenHeader
        title="Broadcast"
        subtitle="Send mass announcements to your bot subscribers."
      />

      <ListCard>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>
          Setup Steps
        </Text>
        <View style={{ gap: 10 }}>
          {SETUP_STEPS.map((step, idx) => (
            <View key={idx} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: HOME_RADIUS.pill,
                  backgroundColor: `${colors.buttonPrimary}22`,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: 1,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.buttonPrimary }}>
                  {idx + 1}
                </Text>
              </View>
              <Text style={{ flex: 1, color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 }}>
                {step}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 4 }}>
          <PrimaryButton
            label="Open in Telegram"
            icon="open-outline"
            onPress={handleOpenBot}
          />
        </View>
      </ListCard>

      {telegramUserId ? (
        <ProductRow
          title="Telegram Connected"
          detail={`Account ID: ${String(telegramUserId)}`}
          icon="checkmark-circle-outline"
        />
      ) : null}
    </View>
  );
};
