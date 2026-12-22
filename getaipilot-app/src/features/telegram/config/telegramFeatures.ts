import { ProductTabItem } from '@/components/ProductFloatingBottomBar';
import {
  BotMessageSquareIcon,
  CheckmarkCircle01Icon,
  CrownIcon,
  File01Icon,
  Forward01Icon,
  Megaphone01Icon,
  SmileIcon,
  UserAdd01Icon,
} from '@/constants/icons';
import { TelegramToolKey } from '../types';

export type TelegramCategory = 'automation' | 'monetization' | 'growth';

export type TelegramFeatureRoute =
  | 'automations'
  | 'auto_approve'
  | 'reactions'
  | 'chatbot'
  | 'sub_manager'
  | 'report_bot'
  | 'bots'
  | 'broadcast';

export type TelegramBottomTabKey =
  | 'hub'
  | 'cat_automation'
  | 'cat_monetization'
  | 'cat_growth';

export type TelegramScreenKey = TelegramBottomTabKey | TelegramFeatureRoute;

export interface TelegramFeatureConfig {
  id: TelegramToolKey;
  title: string;
  description: string;
  icon: any;
  route: TelegramFeatureRoute;
  category: TelegramCategory;
  tone: 'mint' | 'lavender' | 'peach' | 'pink';
}

export const TELEGRAM_FEATURES: TelegramFeatureConfig[] = [
  {
    id: 'autoforward',
    title: 'Auto Forward',
    description: 'Mirror messages across Telegram channels.',
    icon: Forward01Icon,
    route: 'automations',
    category: 'automation',
    tone: 'mint',
  },
  {
    id: 'auto_approve',
    title: 'Auto Approve',
    description: 'Accept channel join requests automatically.',
    icon: CheckmarkCircle01Icon,
    route: 'auto_approve',
    category: 'automation',
    tone: 'lavender',
  },
  {
    id: 'reactions',
    title: 'Auto Reactions',
    description: 'Boost engagement with automated post reactions.',
    icon: SmileIcon,
    route: 'reactions',
    category: 'automation',
    tone: 'peach',
  },
  {
    id: 'chatbot',
    title: 'AI ChatBot',
    description: 'Deploy AI-powered auto-replies and flows.',
    icon: BotMessageSquareIcon,
    route: 'chatbot',
    category: 'automation',
    tone: 'pink',
  },
  {
    id: 'sub_manager',
    title: 'Subscriptions',
    description: 'Monetize VIP channels with paid plans.',
    icon: CrownIcon,
    route: 'sub_manager',
    category: 'monetization',
    tone: 'lavender',
  },
  {
    id: 'report_bot',
    title: 'Report Bot',
    description: 'Generate SEBI research PDFs from trading calls.',
    icon: File01Icon,
    route: 'report_bot',
    category: 'monetization',
    tone: 'peach',
  },
  {
    id: 'tracker',
    title: 'Join Tracking',
    description: 'Track channel joins and invite link conversions.',
    icon: UserAdd01Icon,
    route: 'bots',
    category: 'growth',
    tone: 'mint',
  },
  {
    id: 'broadcast',
    title: 'Broadcast',
    description: 'Send mass announcements to bot subscribers.',
    icon: Megaphone01Icon,
    route: 'broadcast',
    category: 'growth',
    tone: 'pink',
  },
];

export const TELEGRAM_BOTTOM_TABS: ProductTabItem[] = [
  {
    key: 'hub',
    label: 'Overview',
    activeIcon: 'grid',
    inactiveIcon: 'grid-outline',
  },
  {
    key: 'cat_automation',
    label: 'Automation',
    activeIcon: 'git-compare',
    inactiveIcon: 'git-compare-outline',
  },
  {
    key: 'cat_monetization',
    label: 'Monetize',
    activeIcon: 'card',
    inactiveIcon: 'card-outline',
  },
  {
    key: 'cat_growth',
    label: 'Growth',
    activeIcon: 'trending-up',
    inactiveIcon: 'trending-up-outline',
  },
];

export const CATEGORY_HUB_META: Record<
  TelegramCategory,
  { title: string; subtitle: string; tabKey: TelegramBottomTabKey }
> = {
  automation: {
    title: 'Automation',
    subtitle: 'Route messages, auto-approve members, and run AI replies.',
    tabKey: 'cat_automation',
  },
  monetization: {
    title: 'Monetize',
    subtitle: 'Manage paid community subscriptions and SEBI reports.',
    tabKey: 'cat_monetization',
  },
  growth: {
    title: 'Growth',
    subtitle: 'Track invite links and broadcast to your subscribers.',
    tabKey: 'cat_growth',
  },
};

export function getCategoryTabForRoute(
  route: string
): TelegramBottomTabKey {
  if (route === 'cat_automation' || route === 'cat_monetization' || route === 'cat_growth') {
    return route;
  }
  const feature = TELEGRAM_FEATURES.find((f) => f.route === route);
  if (!feature) return 'hub';
  return CATEGORY_HUB_META[feature.category].tabKey;
}

export function getTitleForScreen(route: TelegramScreenKey): string {
  if (route === 'hub') return 'Telegram';
  if (route === 'cat_automation') return 'Automation';
  if (route === 'cat_monetization') return 'Monetize';
  if (route === 'cat_growth') return 'Growth';
  const feature = TELEGRAM_FEATURES.find((f) => f.route === route);
  return feature?.title || 'Telegram';
}
