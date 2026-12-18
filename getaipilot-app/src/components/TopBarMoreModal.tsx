import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  ArrowRight01Icon,
  Cancel01Icon,
  CrownIcon,
  GiftIcon,
} from '@/constants/icons';
import * as Haptics from '@/utils/haptics';
import {
  getColors,
  getPlatformCardShadow,
  HOME_RADIUS,
  HOME_SPACING,
  useTheme,
} from '@/theme';

interface TopBarMoreModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenReferral: () => void;
  onOpenPlans: () => void;
  planName?: string;
  isPlanActive?: boolean;
}

export function TopBarMoreModal({
  visible,
  onClose,
  onOpenReferral,
  onOpenPlans,
  planName = 'Free',
  isPlanActive = false,
}: TopBarMoreModalProps) {
  const { isDark, setThemeMode, toggleTheme } = useTheme();
  const colors = getColors(isDark);
  const insets = useSafeAreaInsets();

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    }
  };

  const handleSelectTheme = async (targetDark: boolean) => {
    triggerHaptic();
    if (targetDark === isDark) return;
    await setThemeMode(targetDark ? 'dark' : 'light');
  };

  const handleQuickToggle = async () => {
    triggerHaptic();
    await toggleTheme();
  };

  const handlePlansPress = () => {
    triggerHaptic();
    onClose();
    onOpenPlans();
  };

  const handleReferralPress = () => {
    triggerHaptic();
    onClose();
    onOpenReferral();
  };

  const statusBarHeight =
    Platform.OS === 'android' ? StatusBar.currentHeight || 28 : 0;
  const topAnchorOffset = Math.max(insets.top, statusBarHeight) + 56;

  const referralTint = isDark ? '#C084FC' : '#7C3AED';
  const referralBg = isDark ? 'rgba(139, 92, 246, 0.12)' : '#F7F4FF';
  const referralBorder = isDark
    ? 'rgba(192, 132, 252, 0.24)'
    : 'rgba(124, 58, 237, 0.14)';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          { paddingTop: topAnchorOffset },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close menu modal"
        />

        {/* Right-Hand Half-Width Modal Panel */}
        <View
          style={[
            styles.modalCard,
            getPlatformCardShadow(isDark, 'md'),
            {
              backgroundColor: isDark ? '#11172A' : '#FFFFFF',
              borderWidth: 0,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              Menu
            </Text>

            <Pressable
              onPress={() => {
                triggerHaptic();
                onClose();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close menu"
              style={({ pressed }) => [
                styles.closeCircle,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : colors.surfaceSecondary,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <HugeiconsIcon
                icon={Cancel01Icon}
                size={14}
                color={colors.textPrimary}
                strokeWidth={2.2}
              />
            </Pressable>
          </View>

          <View
            style={[
              styles.separator,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : colors.divider,
              },
            ]}
          />

          {/* 1. Appearance Section (Icon-Only Light/Dark Toggle) */}
          <View
            style={[
              styles.themeCard,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.04)'
                  : colors.surfaceSecondary,
              },
            ]}
          >
            <Pressable
              onPress={handleQuickToggle}
              style={styles.themeLeftRow}
              accessibilityRole="button"
              accessibilityLabel="Toggle light or dark theme"
            >
              <Text
                numberOfLines={1}
                style={[styles.themeTitle, { color: colors.textPrimary }]}
              >
                Theme
              </Text>
            </Pressable>

            <View
              style={[
                styles.segmentWrap,
                {
                  backgroundColor: isDark ? '#070A14' : '#E9EAEF',
                },
              ]}
            >
              <Pressable
                onPress={() => handleSelectTheme(false)}
                accessibilityRole="button"
                accessibilityLabel="Light theme"
                style={[
                  styles.segmentIconBtn,
                  !isDark && {
                    backgroundColor: '#FFFFFF',
                    ...getPlatformCardShadow(false, 'sm'),
                  },
                ]}
              >
                <Ionicons
                  name="sunny"
                  size={15}
                  color={!isDark ? '#D97706' : colors.textTertiary}
                />
              </Pressable>

              <Pressable
                onPress={() => handleSelectTheme(true)}
                accessibilityRole="button"
                accessibilityLabel="Dark theme"
                style={[
                  styles.segmentIconBtn,
                  isDark && {
                    backgroundColor: '#2A1F4D',
                  },
                ]}
              >
                <Ionicons
                  name="moon"
                  size={14}
                  color={isDark ? '#FBBF24' : colors.textTertiary}
                />
              </Pressable>
            </View>
          </View>

          <View
            style={[
              styles.separator,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : colors.divider,
              },
            ]}
          />

          {/* 2. Plan & Subscription Section */}
          <Pressable
            onPress={handlePlansPress}
            accessibilityRole="button"
            accessibilityLabel={`Plan and subscription. Current plan ${planName}. Open plans`}
            style={({ pressed }) => [
              styles.planCard,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.04)'
                  : colors.surfaceSecondary,
              },
              pressed && { opacity: 0.86, transform: [{ scale: 0.985 }] },
            ]}
          >
            <View style={styles.planTopRow}>
              <View style={styles.planLabelRow}>
                <HugeiconsIcon
                  icon={CrownIcon}
                  size={14}
                  color={colors.accent}
                  strokeWidth={2.2}
                />
                <Text
                  numberOfLines={1}
                  style={[styles.planLabelText, { color: colors.textSecondary }]}
                >
                  Plan & Billing
                </Text>
              </View>

              <View
                style={[
                  styles.planStatusDot,
                  { backgroundColor: isPlanActive ? '#22C55E' : '#F59E0B' },
                ]}
              />
            </View>

            <View style={styles.planBodyRow}>
              <Text
                numberOfLines={1}
                style={[styles.planNameText, { color: colors.textPrimary }]}
              >
                {planName} Plan
              </Text>

              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={15}
                color={colors.textSecondary}
                strokeWidth={2.2}
              />
            </View>
          </Pressable>

          <View
            style={[
              styles.separator,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : colors.divider,
              },
            ]}
          />

          {/* 3. Minimal Referral Section (same icon-row pattern as Plan & Billing) */}
          <Pressable
            onPress={handleReferralPress}
            accessibilityRole="button"
            accessibilityLabel="Invite friends and earn ₹100 per referral"
            style={({ pressed }) => [
              styles.referralCard,
              {
                backgroundColor: referralBg,
                borderWidth: isDark ? 0 : 1,
                borderColor: isDark ? 'transparent' : referralBorder,
              },
              pressed && { opacity: 0.86, transform: [{ scale: 0.985 }] },
            ]}
          >
            <View style={styles.planTopRow}>
              <View style={styles.planLabelRow}>
                <HugeiconsIcon
                  icon={GiftIcon}
                  size={14}
                  color={referralTint}
                  strokeWidth={2.2}
                />
                <Text
                  numberOfLines={1}
                  style={[styles.planLabelText, { color: colors.textSecondary }]}
                >
                  Invite & Earn
                </Text>
              </View>

              <View
                style={[
                  styles.rewardPill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(245, 158, 11, 0.22)'
                      : '#FEF3C7',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rewardPillText,
                    { color: isDark ? '#FDE68A' : '#B45309' },
                  ]}
                >
                  ₹100
                </Text>
              </View>
            </View>

            <View style={styles.planBodyRow}>
              <Text
                numberOfLines={1}
                style={[styles.planNameText, { color: colors.textPrimary }]}
              >
                Earn per referral
              </Text>

              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={15}
                color={referralTint}
                strokeWidth={2.3}
              />
            </View>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingRight: HOME_SPACING.md,
  },
  modalCard: {
    width: '56%',
    minWidth: 214,
    maxWidth: 276,
    borderRadius: HOME_RADIUS.large,
    padding: HOME_SPACING.md,
    gap: HOME_SPACING.sm,
  },
  separator: {
    height: 1,
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingBottom: 2,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  closeCircle: {
    width: 28,
    height: 28,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: HOME_RADIUS.card,
  },
  themeLeftRow: {
    flex: 1,
    minWidth: 0,
  },
  themeTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.15,
  },
  segmentWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2.5,
    borderRadius: HOME_RADIUS.pill,
    gap: 2,
  },
  segmentIconBtn: {
    width: 30,
    height: 27,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planCard: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: HOME_RADIUS.card,
    gap: 6,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  planLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  planLabelText: {
    fontSize: 11,
    fontWeight: '600',
  },
  planStatusDot: {
    width: 7,
    height: 7,
    borderRadius: HOME_RADIUS.pill,
  },
  planBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  planNameText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  referralCard: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    gap: 6,
  },
  rewardPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.pill,
  },
  rewardPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
});
