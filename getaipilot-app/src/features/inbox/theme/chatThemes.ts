import { getDesignTokens } from '@/theme';

export type ChatPlatform = 'whatsapp' | 'instagram' | 'telegram' | 'facebook';

export interface ChatTheme {
  id: ChatPlatform;
  mode: 'light' | 'dark';
  platformLabel: 'WhatsApp' | 'Instagram' | 'Telegram' | 'Messenger';

  wallpaper: {
    bg: string;
    pattern: 'doodle' | 'softPattern' | 'none';
    patternColor: string;
    patternOpacity: number;
  };

  header: {
    bg: string;
    borderColor: string;
    titleColor: string;
    subtitleColor: string;
    iconColor: string;
    avatarSize: number;
    avatarBg: string;
    avatarTextColor: string;
    showsVerifiedBadge: boolean;
  };

  bubble: {
    outgoingBg: string;
    outgoingGradient?: [string, string];
    fixedGradientToScreen?: boolean;
    incomingBg: string;
    incomingBorderColor?: string;
    outgoingText: string;
    incomingText: string;
    radius: number;
    groupedInnerRadius: number;
    hasTail: boolean;
    tailOnFirstOnly: boolean;
    maxWidthPercent: `${number}%`;
    paddingHorizontal: number;
    paddingVertical: number;
    showAvatarOnLastIncoming: boolean;
  };

  timestamp: {
    placement: 'inside' | 'hidden';
    colorOutgoing: string;
    colorIncoming: string;
    size: number;
  };

  ticks: {
    style: 'checks' | 'seenText' | 'circle';
    sentColor: string;
    deliveredColor: string;
    readColor: string;
    failedColor: string;
    seenLabel?: string;
  };

  dateSeparator: {
    bg: string;
    textColor: string;
    radius: number;
  };

  composer: {
    bg: string;
    borderColor: string;
    inputBg: string;
    inputBorderColor: string;
    inputTextColor: string;
    inputPlaceholderColor: string;
    inputRadius: number;
    placeholderText: string;
    iconColor: string;
    leftAction: 'emoji' | 'camera' | 'attach' | 'plus';
    rightActions: Array<'attach' | 'camera' | 'mic' | 'photo' | 'sticker' | 'emoji'>;
    sendButtonStyle: 'round' | 'text' | 'plainIcon';
    sendButtonBg: string;
    sendIconColor: string;
  };

  systemBanner: {
    bg: string;
    borderColor: string;
    textColor: string;
    mutedTextColor: string;
    accentColor: string;
    warningColor: string;
    dangerColor: string;
  };

  internalNote: {
    bg: string;
    borderColor: string;
    textColor: string;
    accentColor: string;
  };
}

function buildSharedProductOverlays(isDark: boolean) {
  const ds = getDesignTokens(isDark);
  return {
    systemBanner: {
      bg: ds.surface,
      borderColor: ds.border,
      textColor: ds.textPrimary,
      mutedTextColor: ds.textSecondary,
      accentColor: ds.brand,
      warningColor: ds.warning,
      dangerColor: ds.danger,
    },
    internalNote: {
      bg: isDark ? 'rgba(245, 165, 36, 0.12)' : 'rgba(245, 165, 36, 0.10)',
      borderColor: ds.warning,
      textColor: ds.textPrimary,
      accentColor: isDark ? '#FBBF24' : '#B45309',
    },
  };
}

export function getChatTheme(
  platform: ChatPlatform,
  isDark: boolean
): ChatTheme {
  const mode: 'light' | 'dark' = isDark ? 'dark' : 'light';
  const overlays = buildSharedProductOverlays(isDark);

  switch (platform) {
    case 'whatsapp':
      return {
        id: 'whatsapp',
        mode,
        platformLabel: 'WhatsApp',
        wallpaper: {
          bg: isDark ? '#0B141A' : '#EFEAE2',
          pattern: 'doodle',
          patternColor: isDark ? '#FFFFFF' : '#54656F',
          patternOpacity: 0.05,
        },
        header: {
          bg: isDark ? '#0B141A' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
          titleColor: isDark ? '#E9EDEF' : '#111B21',
          subtitleColor: isDark ? '#8696A0' : '#667781',
          iconColor: isDark ? '#E9EDEF' : '#111B21',
          avatarSize: 36,
          avatarBg: isDark ? '#2A3942' : '#E7F8F0',
          avatarTextColor: isDark ? '#FFFFFF' : '#008069',
          showsVerifiedBadge: true,
        },
        bubble: {
          outgoingBg: isDark ? '#005C4B' : '#D9FDD3',
          incomingBg: isDark ? '#202C33' : '#FFFFFF',
          outgoingText: isDark ? '#E9EDEF' : '#111B21',
          incomingText: isDark ? '#E9EDEF' : '#111B21',
          radius: 8,
          groupedInnerRadius: 6,
          hasTail: true,
          tailOnFirstOnly: true,
          maxWidthPercent: '80%',
          paddingHorizontal: 11,
          paddingVertical: 7,
          showAvatarOnLastIncoming: false,
        },
        timestamp: {
          placement: 'inside',
          colorOutgoing: isDark ? 'rgba(233,237,239,0.68)' : '#667781',
          colorIncoming: isDark ? 'rgba(233,237,239,0.62)' : '#667781',
          size: 11,
        },
        ticks: {
          style: 'checks',
          sentColor: isDark ? '#8696A0' : '#667781',
          deliveredColor: isDark ? '#8696A0' : '#667781',
          readColor: '#53BDEB',
          failedColor: overlays.systemBanner.dangerColor,
        },
        dateSeparator: {
          bg: isDark ? '#182229' : '#FFFFFF',
          textColor: isDark ? '#8696A0' : '#54656F',
          radius: 8,
        },
        composer: {
          bg: isDark ? '#1F2C34' : '#F0F2F5',
          borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
          inputBg: isDark ? '#2A3942' : '#FFFFFF',
          inputBorderColor: 'transparent',
          inputTextColor: isDark ? '#E9EDEF' : '#111B21',
          inputPlaceholderColor: isDark ? '#8696A0' : '#667781',
          inputRadius: 24,
          placeholderText: 'Message',
          iconColor: isDark ? '#8696A0' : '#54656F',
          leftAction: 'emoji',
          rightActions: ['attach', 'camera'],
          sendButtonStyle: 'round',
          sendButtonBg: '#00A884',
          sendIconColor: '#FFFFFF',
        },
        ...overlays,
      };

    case 'instagram':
      return {
        id: 'instagram',
        mode,
        platformLabel: 'Instagram',
        wallpaper: {
          bg: isDark ? '#000000' : '#FFFFFF',
          pattern: 'none',
          patternColor: 'transparent',
          patternOpacity: 0,
        },
        header: {
          bg: isDark ? '#000000' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)',
          titleColor: isDark ? '#F5F5F5' : '#111111',
          subtitleColor: isDark ? '#A8A8A8' : '#737373',
          iconColor: isDark ? '#F5F5F5' : '#111111',
          avatarSize: 34,
          avatarBg: isDark ? '#262626' : '#EFEFEF',
          avatarTextColor: isDark ? '#FFFFFF' : '#111111',
          showsVerifiedBadge: false,
        },
        bubble: {
          outgoingBg: '#7B3FF2',
          outgoingGradient: ['#7B3FF2', '#3797F0'],
          fixedGradientToScreen: true,
          incomingBg: isDark ? '#262626' : '#EFEFEF',
          outgoingText: '#FFFFFF',
          incomingText: isDark ? '#F5F5F5' : '#111111',
          radius: 22,
          groupedInnerRadius: 6,
          hasTail: false,
          tailOnFirstOnly: false,
          maxWidthPercent: '76%',
          paddingHorizontal: 14,
          paddingVertical: 10,
          showAvatarOnLastIncoming: false,
        },
        timestamp: {
          placement: 'hidden',
          colorOutgoing: 'rgba(255,255,255,0.8)',
          colorIncoming: isDark ? '#A8A8A8' : '#737373',
          size: 11,
        },
        ticks: {
          style: 'seenText',
          sentColor: isDark ? '#A8A8A8' : '#737373',
          deliveredColor: isDark ? '#A8A8A8' : '#737373',
          readColor: isDark ? '#A8A8A8' : '#737373',
          failedColor: overlays.systemBanner.dangerColor,
          seenLabel: 'Seen',
        },
        dateSeparator: {
          bg: 'transparent',
          textColor: isDark ? '#A8A8A8' : '#737373',
          radius: 999,
        },
        composer: {
          bg: isDark ? '#000000' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
          inputBg: isDark ? '#121212' : '#EFEFEF',
          inputBorderColor: isDark ? 'rgba(255,255,255,0.14)' : 'transparent',
          inputTextColor: isDark ? '#FFFFFF' : '#111111',
          inputPlaceholderColor: isDark ? '#8E8E8E' : '#737373',
          inputRadius: 24,
          placeholderText: 'Message…',
          iconColor: isDark ? '#F5F5F5' : '#111111',
          leftAction: 'camera',
          rightActions: ['mic', 'photo', 'sticker'],
          sendButtonStyle: 'text',
          sendButtonBg: 'transparent',
          sendIconColor: '#3797F0',
        },
        ...overlays,
      };

    case 'telegram':
      return {
        id: 'telegram',
        mode,
        platformLabel: 'Telegram',
        wallpaper: {
          bg: isDark ? '#0E1621' : '#CFE2C5',
          pattern: 'doodle',
          patternColor: isDark ? '#FFFFFF' : '#4E6B47',
          patternOpacity: isDark ? 0.05 : 0.1,
        },
        header: {
          bg: isDark ? '#17212B' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)',
          titleColor: isDark ? '#FFFFFF' : '#0F172A',
          subtitleColor: isDark ? '#7F91A4' : '#707579',
          iconColor: isDark ? '#FFFFFF' : '#0F172A',
          avatarSize: 36,
          avatarBg: isDark ? '#6C5CE7' : '#6C5CE7',
          avatarTextColor: '#FFFFFF',
          showsVerifiedBadge: false,
        },
        bubble: {
          outgoingBg: isDark ? '#2B5278' : '#EFFDDE',
          incomingBg: isDark ? '#182533' : '#FFFFFF',
          outgoingText: isDark ? '#F5F5F5' : '#000000',
          incomingText: isDark ? '#F5F5F5' : '#000000',
          radius: 14,
          groupedInnerRadius: 6,
          hasTail: true,
          tailOnFirstOnly: false,
          maxWidthPercent: '78%',
          paddingHorizontal: 12,
          paddingVertical: 8,
          showAvatarOnLastIncoming: false,
        },
        timestamp: {
          placement: 'inside',
          colorOutgoing: isDark ? '#8EAEC8' : '#5EA85C',
          colorIncoming: isDark ? '#6C7F92' : '#707579',
          size: 11,
        },
        ticks: {
          style: 'checks',
          sentColor: isDark ? '#8EAEC8' : '#5EA85C',
          deliveredColor: isDark ? '#8EAEC8' : '#5EA85C',
          readColor: isDark ? '#64B5F6' : '#4FAE4E',
          failedColor: overlays.systemBanner.dangerColor,
        },
        dateSeparator: {
          bg: isDark ? 'rgba(24,37,51,0.85)' : 'rgba(84,117,76,0.48)',
          textColor: '#FFFFFF',
          radius: 999,
        },
        composer: {
          bg: isDark ? '#17212B' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)',
          inputBg: isDark ? '#17212B' : '#FFFFFF',
          inputBorderColor: 'transparent',
          inputTextColor: isDark ? '#FFFFFF' : '#000000',
          inputPlaceholderColor: isDark ? '#6C7F92' : '#9AA0A6',
          inputRadius: 12,
          placeholderText: 'Message',
          iconColor: isDark ? '#7F91A4' : '#707579',
          leftAction: 'attach',
          rightActions: ['emoji'],
          sendButtonStyle: 'plainIcon',
          sendButtonBg: 'transparent',
          sendIconColor: isDark ? '#64B5F6' : '#2481CC',
        },
        ...overlays,
      };

    case 'facebook':
    default:
      return {
        id: 'facebook',
        mode,
        platformLabel: 'Messenger',
        wallpaper: {
          bg: isDark ? '#000000' : '#FFFFFF',
          pattern: 'none',
          patternColor: 'transparent',
          patternOpacity: 0,
        },
        header: {
          bg: isDark ? '#18191A' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
          titleColor: isDark ? '#E4E6EB' : '#050505',
          subtitleColor: isDark ? '#B0B3B8' : '#65676B',
          iconColor: '#0084FF',
          avatarSize: 36,
          avatarBg: isDark ? '#303030' : '#E4E6EB',
          avatarTextColor: isDark ? '#E4E6EB' : '#050505',
          showsVerifiedBadge: false,
        },
        bubble: {
          outgoingBg: '#0084FF',
          incomingBg: isDark ? '#303030' : '#E4E6EB',
          outgoingText: '#FFFFFF',
          incomingText: isDark ? '#E4E6EB' : '#050505',
          radius: 18,
          groupedInnerRadius: 4,
          hasTail: false,
          tailOnFirstOnly: false,
          maxWidthPercent: '76%',
          paddingHorizontal: 13,
          paddingVertical: 9,
          showAvatarOnLastIncoming: true,
        },
        timestamp: {
          placement: 'hidden',
          colorOutgoing: 'rgba(255,255,255,0.8)',
          colorIncoming: isDark ? '#B0B3B8' : '#65676B',
          size: 11,
        },
        ticks: {
          style: 'circle',
          sentColor: isDark ? '#B0B3B8' : '#65676B',
          deliveredColor: isDark ? '#B0B3B8' : '#65676B',
          readColor: '#0084FF',
          failedColor: overlays.systemBanner.dangerColor,
        },
        dateSeparator: {
          bg: 'transparent',
          textColor: isDark ? '#B0B3B8' : '#65676B',
          radius: 999,
        },
        composer: {
          bg: isDark ? '#18191A' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
          inputBg: isDark ? '#3A3B3C' : '#F0F2F5',
          inputBorderColor: 'transparent',
          inputTextColor: isDark ? '#E4E6EB' : '#050505',
          inputPlaceholderColor: isDark ? '#B0B3B8' : '#65676B',
          inputRadius: 20,
          placeholderText: 'Aa',
          iconColor: '#0084FF',
          leftAction: 'plus',
          rightActions: ['emoji'],
          sendButtonStyle: 'plainIcon',
          sendButtonBg: 'transparent',
          sendIconColor: '#0084FF',
        },
        ...overlays,
      };
  }
}
