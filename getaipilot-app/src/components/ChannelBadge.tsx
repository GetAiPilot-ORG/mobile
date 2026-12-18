import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme, getColors } from '@/theme';

export type ChannelBadgeId =
  | 'telegram'
  | 'whatsapp'
  | 'voice'
  | 'crm'
  | 'social'
  | 'links'
  | 'forms'
  | 'events'
  | 'files'
  | 'qr'
  | 'network'
  | 'system';

const CHANNEL_ASSETS: Record<ChannelBadgeId, { asset: any; accentKey: 'telegram' | 'whatsapp' | 'voice' | 'crm' | 'social' | 'links' | 'forms' | 'system' }> = {
  telegram: {
    asset: require('../../assets/images/products/telegram.webp'),
    accentKey: 'telegram',
  },
  whatsapp: {
    asset: require('../../assets/images/products/whatsapp.webp'),
    accentKey: 'whatsapp',
  },
  voice: {
    asset: require('../../assets/images/products/voice.webp'),
    accentKey: 'voice',
  },
  crm: {
    asset: require('../../assets/images/products/crm.webp'),
    accentKey: 'crm',
  },
  social: {
    asset: require('../../assets/images/products/social.webp'),
    accentKey: 'social',
  },
  links: {
    asset: require('../../assets/icons/link-shortner.webp'),
    accentKey: 'links',
  },
  forms: {
    asset: require('../../assets/icons/quick-form.webp'),
    accentKey: 'forms',
  },
  events: {
    asset: require('../../assets/icons/event-links.webp'),
    accentKey: 'links',
  },
  files: {
    asset: require('../../assets/icons/file-linker.webp'),
    accentKey: 'links',
  },
  qr: {
    asset: require('../../assets/icons/QR-code.webp'),
    accentKey: 'links',
  },
  network: {
    asset: require('../../assets/images/network.webp'),
    accentKey: 'system',
  },
  system: {
    asset: require('../../assets/images/network.webp'),
    accentKey: 'system',
  },
};

export interface ChannelBadgeProps {
  channel: ChannelBadgeId;
  size?: number;
}

/**
 * The ONLY icon tile allowed across the app, reserved strictly for identifying
 * a channel or sub-product source. Fixed 40px, 12px radius, real brand asset.
 */
export const ChannelBadge: React.FC<ChannelBadgeProps> = ({
  channel,
  size = 40,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const entry = CHANNEL_ASSETS[channel] || CHANNEL_ASSETS.system;
  const accent = colors.activity.channelAccent[entry.accentKey];
  const radius = Math.round((size / 40) * 12);
  const imgSize = Math.round(size * 0.65);

  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: `${accent}1F`,
        },
      ]}
    >
      <Image
        source={entry.asset}
        style={{
          width: imgSize,
          height: imgSize,
          borderRadius: Math.round(imgSize * 0.25),
        }}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    overflow: 'hidden',
  },
});
