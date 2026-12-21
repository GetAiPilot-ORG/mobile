import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HugeiconsIcon } from '@hugeicons/react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from '@/utils/haptics';
import { usePlatformSubscription } from '@/hooks/usePlatformSubscription';
import { FeaturePlanModal } from '@/components/FeaturePlanModal';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  TELEGRAM_FEATURES,
  TelegramCategory as FeatureCategory,
} from '../config/telegramFeatures';
import { TG_TOKENS, useTelegramTheme } from '../theme/telegramTokens';
import {
  GroupedList,
  PrimaryButton,
  ScreenHeader,
  SegmentedTabs,
} from '../components/ui';
import { TelegramToolKey } from '../types';

type TelegramCategory = 'all' | FeatureCategory;

const CATEGORIES: { key: TelegramCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'automation', label: 'Automation' },
  { key: 'monetization', label: 'Monetize' },
  { key: 'growth', label: 'Growth' },
];

interface OverviewScreenProps {
  summary: any;
  realRevenue: number;
  deepLinksCount: number;
  botsList: any[];
  botsTargetTab?: string;
  chats: any[];
  forwardRules: any[];
  subManagerPages: any[];
  subPlans: any[];
  isRefetching: boolean;
  onRefresh: () => void;
  onNavigate: (tab: string) => void;
  onOpenModal: (
    key: TelegramToolKey | 'sub_manager_create' | 'tracker_connect' | 'tracker_links'
  ) => void;
}

const FeatureRowItem: React.FC<{
  title: string;
  description: string;
  icon: any;
  category: FeatureCategory;
  isLocked: boolean;
  onPress: () => void;
}> = ({ title, description, icon, category, isLocked, onPress }) => {
  const { colors } = useTelegramTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const tint = colors.categoryTint[category];

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        cssInterop={false}
        onPressIn={() => {
          if (!reducedMotion) scale.value = withTiming(0.98, { duration: 90 });
        }}
        onPressOut={() => {
          if (!reducedMotion) scale.value = withTiming(1, { duration: 120 });
        }}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={styles.featureRow}
      >
        <View style={[styles.iconTile, { backgroundColor: tint.bg }]}>
          <HugeiconsIcon
            icon={icon}
            size={20}
            color={tint.icon}
            strokeWidth={1.75}
          />
        </View>

        <View style={styles.rowTextWrap}>
          <View style={styles.rowTitleLine}>
            <Text
              style={[styles.rowTitle, { color: colors.textPrimary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
            >
              {title}
            </Text>
            {isLocked ? (
              <Ionicons
                name="lock-closed-outline"
                size={13}
                color={colors.textMuted}
              />
            ) : null}
          </View>
          <Text
            style={[styles.rowDesc, { color: colors.textSecondary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.25}
          >
            {description}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.textMuted}
        />
      </Pressable>
    </Animated.View>
  );
};

export const OverviewScreen: React.FC<OverviewScreenProps> = ({
  realRevenue,
  deepLinksCount,
  botsList,
  botsTargetTab = 'bots',
  chats,
  forwardRules,
  onNavigate,
  onOpenModal,
}) => {
  const { colors, cardShadow } = useTelegramTheme();
  const { hasTelegram } = usePlatformSubscription();
  const [selectedCategory, setSelectedCategory] =
    useState<TelegramCategory>('all');
  const [lockedModal, setLockedModal] = useState<{
    visible: boolean;
    title: string;
  } | null>(null);

  const filteredTools = TELEGRAM_FEATURES.filter((feature) =>
    selectedCategory === 'all' ? true : feature.category === selectedCategory
  );

  const gateAction = (title: string, action: () => void) => {
    if (!hasTelegram) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      setLockedModal({ visible: true, title });
      return;
    }
    action();
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title="Overview" />

      {/* 1. Revenue Hero Card with Channels, Bots, Links, and Rules below */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
          cardShadow,
        ]}
      >
        <Pressable
          cssInterop={false}
          onPress={() => onNavigate('sub_manager')}
          accessibilityRole="button"
          accessibilityLabel="Total revenue"
          style={styles.heroTop}
        >
          <Text
            style={[styles.caption, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={1.25}
          >
            Total revenue
          </Text>
          <Text
            style={[styles.heroNumber, { color: colors.textPrimary }]}
            maxFontSizeMultiplier={1.15}
          >
            ₹{Math.round(realRevenue).toLocaleString('en-IN')}
          </Text>
        </Pressable>

        <View
          style={[styles.fullDivider, { backgroundColor: colors.border }]}
        />

        <View style={styles.heroGridRow}>
          <Pressable
            cssInterop={false}
            onPress={() => onNavigate('bots')}
            style={styles.heroGridCell}
            accessibilityRole="button"
          >
            <Text
              style={[styles.caption, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.25}
            >
              Channels
            </Text>
            <Text
              style={[styles.subMetricValue, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.25}
            >
              {chats.length}
            </Text>
          </Pressable>

          <View
            style={[styles.verticalDivider, { backgroundColor: colors.border }]}
          />

          <Pressable
            cssInterop={false}
            onPress={() => onNavigate(botsTargetTab)}
            style={styles.heroGridCell}
            accessibilityRole="button"
          >
            <Text
              style={[styles.caption, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.25}
            >
              Bots
            </Text>
            <Text
              style={[styles.subMetricValue, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.25}
            >
              {botsList.length}
            </Text>
          </Pressable>
        </View>

        <View
          style={[styles.fullDivider, { backgroundColor: colors.border }]}
        />

        <View style={styles.heroGridRow}>
          <Pressable
            cssInterop={false}
            onPress={() => onNavigate('bots')}
            style={styles.heroGridCell}
            accessibilityRole="button"
          >
            <Text
              style={[styles.caption, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.25}
            >
              Links
            </Text>
            <Text
              style={[styles.subMetricValue, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.25}
            >
              {deepLinksCount}
            </Text>
          </Pressable>

          <View
            style={[styles.verticalDivider, { backgroundColor: colors.border }]}
          />

          <Pressable
            cssInterop={false}
            onPress={() => onNavigate('automations')}
            style={styles.heroGridCell}
            accessibilityRole="button"
          >
            <Text
              style={[styles.caption, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.25}
            >
              Rules
            </Text>
            <Text
              style={[styles.subMetricValue, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.25}
            >
              {forwardRules.length}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 2. Quick Actions (One solid purple button + 3 tonal actions) */}
      <View style={styles.sectionBlock}>
        <Text
          style={[styles.sectionHeading, { color: colors.textPrimary }]}
          maxFontSizeMultiplier={1.25}
        >
          Quick actions
        </Text>
        <View style={styles.quickActionsGrid}>
          <View style={styles.quickActionSlot}>
            <PrimaryButton
              label="Add rule"
              icon={hasTelegram ? 'add' : 'lock-closed-outline'}
              variant="solid"
              onPress={() =>
                gateAction('Auto Forward', () => onNavigate('automations'))
              }
            />
          </View>
          <View style={styles.quickActionSlot}>
            <PrimaryButton
              label="Create link"
              icon="link-outline"
              variant="tonal"
              onPress={() =>
                gateAction('Join Tracking', () => onOpenModal('tracker_links'))
              }
            />
          </View>
          <View style={styles.quickActionSlot}>
            <PrimaryButton
              label="New page"
              icon="card-outline"
              variant="tonal"
              onPress={() =>
                gateAction('Subscriptions', () =>
                  onOpenModal('sub_manager_create')
                )
              }
            />
          </View>
          <View style={styles.quickActionSlot}>
            <PrimaryButton
              label="Broadcast"
              icon="megaphone-outline"
              variant="tonal"
              onPress={() =>
                gateAction('Broadcast', () => onNavigate('broadcast'))
              }
            />
          </View>
        </View>
      </View>

      {/* 3. Tools grouped by category */}
      <View style={styles.sectionBlock}>
        <Text
          style={[styles.sectionHeading, { color: colors.textPrimary }]}
          maxFontSizeMultiplier={1.25}
        >
          Tools
        </Text>

        <SegmentedTabs
          items={CATEGORIES}
          activeKey={selectedCategory}
          onChange={setSelectedCategory}
        />

        <GroupedList
          items={filteredTools}
          keyExtractor={(item) => item.id}
          renderItem={(feature) => (
            <FeatureRowItem
              title={feature.title}
              description={feature.description}
              icon={feature.icon}
              category={feature.category}
              isLocked={!hasTelegram}
              onPress={() =>
                gateAction(feature.title, () => onNavigate(feature.route))
              }
            />
          )}
        />
      </View>

      <FeaturePlanModal
        visible={Boolean(lockedModal?.visible)}
        onClose={() => setLockedModal(null)}
        featureName={lockedModal?.title || 'Telegram Tool'}
        category="telegram"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: TG_TOKENS.spacing.xl,
  },
  card: {
    borderRadius: TG_TOKENS.radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroTop: {
    padding: TG_TOKENS.spacing.lg,
    gap: TG_TOKENS.spacing.xs,
  },
  heroNumber: {
    ...TG_TOKENS.type.hero,
  },
  caption: {
    ...TG_TOKENS.type.caption,
  },
  fullDivider: {
    height: 1,
  },
  heroGridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroGridCell: {
    flex: 1,
    paddingVertical: TG_TOKENS.spacing.md,
    paddingHorizontal: TG_TOKENS.spacing.lg,
    gap: 2,
  },
  verticalDivider: {
    width: 1,
    height: 32,
  },
  subMetricValue: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  sectionBlock: {
    gap: TG_TOKENS.spacing.md,
  },
  sectionHeading: {
    ...TG_TOKENS.type.section,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: TG_TOKENS.spacing.sm,
  },
  quickActionSlot: {
    width: '48.5%',
  },
  featureRow: {
    minHeight: 64,
    paddingHorizontal: TG_TOKENS.spacing.lg,
    paddingVertical: TG_TOKENS.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: TG_TOKENS.spacing.md,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: TG_TOKENS.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowTitle: {
    ...TG_TOKENS.type.body,
  },
  rowDesc: {
    ...TG_TOKENS.type.caption,
  },
});
