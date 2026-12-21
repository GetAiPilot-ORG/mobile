import { HOME_RADIUS, HOME_SPACING, getHomeCardStyle } from '@/theme/homeTokens';
import { getColors } from '@/theme';
import { ShieldCheckIcon } from '@/constants/icons';
import * as Haptics from '@/utils/haptics';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { soundService } from '../../services/soundFeedbackService';
import { AppIcon } from '../AppIcon';
import { FeatureIcon } from '../FeatureIcon';
import { Pill } from '../Pill';

interface HomeSecurityAndInviteCardsProps {
  isDark: boolean;
  activeDeviceCount: number;
  isLoadingDevices: boolean;
  onOpenSecurity: () => void;
  onOpenReferral: () => void;
}

/**
 * Twin home cards:
 * 1. Security (Tier 1 FeatureIcon + sentence-case Pill)
 * 2. Invite friends (Tier 1 FeatureIcon + sentence-case Pill)
 */
export function HomeSecurityAndInviteCards({
  isDark,
  activeDeviceCount,
  isLoadingDevices,
  onOpenSecurity,
  onOpenReferral,
}: HomeSecurityAndInviteCardsProps) {
  const colors = getColors(isDark);

  const handleSecurityPress = () => {
    soundService.play('radar');
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onOpenSecurity();
  };

  const handleReferralPress = () => {
    soundService.play('success');
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onOpenReferral();
  };

  const deviceSubtitle = isLoadingDevices
    ? 'Checking devices…'
    : `${activeDeviceCount} signed-in device${activeDeviceCount === 1 ? '' : 's'}`;

  return (
    <View style={styles.gridRow}>
      {/* CARD 1: SECURITY */}
      <View style={styles.cardWrapper}>
        <Pressable
          cssInterop={false}
          onPress={handleSecurityPress}
          accessibilityRole="button"
          accessibilityLabel={`Security. ${deviceSubtitle}`}
          style={({ pressed }) => [
            styles.twinCard,
            getHomeCardStyle(isDark, 'sm'),
            { backgroundColor: colors.card },
            pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
          ]}
        >
          {/* Cyber Emerald Background Gradient */}
          <LinearGradient
            colors={
              isDark
                ? ['#0B2320', '#11192E', '#0D2622']
                : ['#FFFFFF', '#FFFFFF', '#FFFFFF']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Top Specular Gloss Reflection */}
          <LinearGradient
            colors={
              isDark
                ? ['rgba(255, 255, 255, 0.12)', 'transparent']
                : ['rgba(255, 255, 255, 0.85)', 'rgba(255, 255, 255, 0.1)', 'transparent']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 0.8, y: 0.6 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          {/* Subtle Background Shield Watermark */}
          <View style={styles.securityWatermark} pointerEvents="none">
            <HugeiconsIcon
              icon={ShieldCheckIcon}
              size={82}
              color={isDark ? '#22C55E' : '#16A34A'}
              strokeWidth={1.2}
            />
          </View>

          {/* Top Header Row: Icon Badge + Protected Pill */}
          <View style={styles.cardHeaderRow}>
            <FeatureIcon name="security" size={44} />
            <Pill label="Secure" tone="success" />
          </View>

          <View style={styles.cardBody}>
            <Text
              numberOfLines={1}
              style={[styles.cardTitle, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.3}
            >
              Security
            </Text>
            <Text
              numberOfLines={2}
              style={[styles.cardSubtitle, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.3}
            >
              {deviceSubtitle}
            </Text>
          </View>

          <View style={styles.cardFooterRow}>
            <AppIcon name="arrow-right" size={18} tone="neutral" />
          </View>
        </Pressable>
      </View>

      {/* CARD 2: INVITE FRIENDS */}
      <View style={styles.cardWrapper}>
        <Pressable
          cssInterop={false}
          onPress={handleReferralPress}
          accessibilityRole="button"
          accessibilityLabel="Invite friends. Share your link and earn per referral."
          style={({ pressed }) => [
            styles.twinCard,
            getHomeCardStyle(isDark, 'sm'),
            { backgroundColor: colors.card },
            pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
          ]}
        >
          {/* Royal Violet / Amethyst Background Gradient */}
          <LinearGradient
            colors={
              isDark
                ? ['#1C153C', '#12182F', '#231747']
                : ['#FFFFFF', '#FFFFFF', '#FFFFFF']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Top Specular Gloss Reflection */}
          <LinearGradient
            colors={
              isDark
                ? ['rgba(255, 255, 255, 0.15)', 'transparent']
                : ['rgba(255, 255, 255, 0.85)', 'rgba(255, 255, 255, 0.1)', 'transparent']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 0.8, y: 0.6 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          {/* Background Sparkles Watermark */}
          <View style={styles.referralWatermark} pointerEvents="none">
            <Svg width="72" height="72" viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z"
                fill={isDark ? '#A855F7' : '#9333EA'}
                opacity={0.14}
              />
            </Svg>
          </View>

          {/* Top Header Row: Gift Icon + Reward Pill */}
          <View style={styles.cardHeaderRow}>
            <FeatureIcon name="referral" size={44} />
            <Pill label="Earn ₹100" tone="brand" />
          </View>

          <View style={styles.cardBody}>
            <Text
              numberOfLines={1}
              style={[styles.cardTitle, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.3}
            >
              Invite friends
            </Text>
            <Text
              numberOfLines={2}
              style={[styles.cardSubtitle, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.3}
            >
              Share your link and earn per referral
            </Text>
          </View>

          <View style={styles.cardFooterRow}>
            <AppIcon name="arrow-right" size={18} tone="neutral" />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gridRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: HOME_SPACING.sm,
    width: '100%',
    paddingHorizontal: HOME_SPACING.md,
  },
  cardWrapper: {
    flex: 1,
  },
  twinCard: {
    flex: 1,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 0,
    padding: HOME_SPACING.md,
    minHeight: 156,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  badgeWrapper: {
    position: 'relative',
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldIconBadge: {
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveStatusDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: '#22C55E',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  moneyIconBadge: {
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  microPill: {
    paddingHorizontal: HOME_SPACING.xs,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.pill,
  },
  microPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  cardBody: {
    gap: 4,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  securityWatermark: {
    position: 'absolute',
    right: -12,
    bottom: -12,
    opacity: 0.14,
  },
  referralWatermark: {
    position: 'absolute',
    right: -8,
    bottom: -8,
  },
  actionCircleBtn: {
    width: 28,
    height: 28,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
  },
});
