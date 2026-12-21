import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  Activity01Icon,
  Add01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  BubbleChatAddIcon,
  BubbleChatIcon,
  Calendar01Icon,
  Calendar03Icon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Copy01Icon,
  CreditCardIcon,
  Delete02Icon,
  File01Icon,
  Folder01Icon,
  GiftIcon,
  Home01Icon,
  HomeWifiIcon,
  Link01Icon,
  Mail01Icon,
  Message01Icon,
  PaintBrush01Icon,
  QrCode01Icon,
  Search01Icon,
  Share01Icon,
  ShieldCheckIcon,
  SmartPhone01Icon,
  TelescopeIcon,
  UserAdd01Icon,
  UserGroupIcon,
  UserIcon,
  VoiceToTextIcon,
} from '@/constants/icons';
import { useTheme, getColors, getDesignTokens } from '@/theme';

export type AppIconName =
  | 'activity'
  | 'add'
  | 'arrow-left'
  | 'arrow-right'
  | 'arrow-up-right'
  | 'chat'
  | 'chat-add'
  | 'calendar'
  | 'calendar-event'
  | 'close'
  | 'check-circle'
  | 'copy'
  | 'credit-card'
  | 'delete'
  | 'file'
  | 'folder'
  | 'gift'
  | 'home'
  | 'link'
  | 'mail'
  | 'message'
  | 'mic'
  | 'paintbrush'
  | 'qr'
  | 'search'
  | 'security'
  | 'share'
  | 'shield'
  | 'phone'
  | 'tools'
  | 'user-add'
  | 'users'
  | 'user'
  | 'wifi';

export type AppIconTone = 'neutral' | 'active' | 'danger' | 'success' | 'warning';

const ICON_MAP: Record<AppIconName, React.ComponentProps<typeof HugeiconsIcon>['icon']> = {
  activity: Activity01Icon,
  add: Add01Icon,
  'arrow-left': ArrowLeft01Icon,
  'arrow-right': ArrowRight01Icon,
  'arrow-up-right': ArrowUpRight01Icon,
  chat: BubbleChatIcon,
  'chat-add': BubbleChatAddIcon,
  calendar: Calendar01Icon,
  'calendar-event': Calendar03Icon,
  close: Cancel01Icon,
  'check-circle': CheckmarkCircle01Icon,
  copy: Copy01Icon,
  'credit-card': CreditCardIcon,
  delete: Delete02Icon,
  file: File01Icon,
  folder: Folder01Icon,
  gift: GiftIcon,
  home: Home01Icon,
  link: Link01Icon,
  mail: Mail01Icon,
  message: Message01Icon,
  mic: VoiceToTextIcon,
  paintbrush: PaintBrush01Icon,
  qr: QrCode01Icon,
  search: Search01Icon,
  security: ShieldCheckIcon,
  share: Share01Icon,
  shield: ShieldCheckIcon,
  phone: SmartPhone01Icon,
  tools: TelescopeIcon,
  'user-add': UserAdd01Icon,
  users: UserGroupIcon,
  user: UserIcon,
  wifi: HomeWifiIcon,
};

export interface AppIconProps {
  name?: AppIconName;
  icon?: React.ComponentProps<typeof HugeiconsIcon>['icon'];
  size?: number;
  tone?: AppIconTone;
  color?: string;
  strokeWidth?: number;
}

/**
 * Tier 2 Functional Icon: bare icon (20–24px, 1.5–1.75px stroke) with no tile,
 * border, background, or glow.
 */
export const AppIcon: React.FC<AppIconProps> = ({
  name = 'activity',
  icon,
  size = 20,
  tone = 'neutral',
  color,
  strokeWidth = 1.65,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const resolvedColor =
    color ??
    (tone === 'active'
      ? colors.accent
      : tone === 'danger'
      ? colors.iconDanger
      : tone === 'success'
      ? colors.iconSuccess
      : tone === 'warning'
      ? colors.iconWarning
      : colors.textSecondary);

  const resolvedIcon = icon ?? ICON_MAP[name] ?? Activity01Icon;

  return (
    <HugeiconsIcon
      icon={resolvedIcon}
      size={size}
      color={resolvedColor}
      strokeWidth={strokeWidth}
    />
  );
};

export interface IconProps {
  icon: LucideIcon;
  size?: number;
  strokeWidth?: number;
  active?: boolean;
  tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger';
  color?: string;
  modeOverride?: 'dark' | 'light';
}

/**
 * Bare Lucide icon wrapper: 20px, 1.5 stroke, neutral by default, brand only when active.
 */
export const Icon: React.FC<IconProps> = ({
  icon: LucideComponent,
  size = 20,
  strokeWidth = 1.5,
  active = false,
  tone = 'neutral',
  color,
  modeOverride,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : themeIsDark;
  const tokens = getDesignTokens(isDark);

  const resolvedColor =
    color ??
    (active || tone === 'brand'
      ? tokens.brand
      : tone === 'success'
        ? tokens.success
        : tone === 'warning'
          ? tokens.warning
          : tone === 'danger'
            ? tokens.danger
            : tokens.textSecondary);

  return (
    <LucideComponent
      size={size}
      strokeWidth={strokeWidth}
      color={resolvedColor}
    />
  );
};
