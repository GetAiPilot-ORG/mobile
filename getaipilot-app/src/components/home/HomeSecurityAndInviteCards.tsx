import {
  ArrowRight01Icon,
  GiftIcon,
  ShieldCheckIcon,
} from '@/constants/icons';
import { HOME_RADIUS, HOME_SPACING } from '@/theme/homeTokens';
import { HugeiconsIcon } from '@hugeicons/react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { soundService } from '../../services/soundFeedbackService';

interface HomeSecurityAndInviteCardsProps {
  isDark: boolean;
  activeDeviceCount: number;
  isLoadingDevices: boolean;
  onOpenSecurity: () => void;
  onOpenReferral: () => void;
}

/**
 * Twin static cards for the home screen:
 * 1. Security & Device Sentinel (256-bit encryption badge, live device count)
 * 2. Invite Friends & Earn Rewards (₹100 cash referral card)
 */
export function HomeSecurityAndInviteCards({
  isDark,
  activeDeviceCount,
  isLoadingDevices,
  onOpenSecurity,
  onOpenReferral,
}: HomeSecurityAndInviteCardsProps) {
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
      {/* ========================================================
          CARD 1: SECURITY & DEVICE SENTINEL
         ======================================================== */}
      <View style={styles.cardWrapper}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSecurityPress}
          accessibilityRole="button"
          accessibilityLabel="Security and Active Devices"
          style={[
            styles.twinCard,
            {
              borderColor: isDark
                ? 'rgba(34, 197, 94, 0.32)'
                : 'rgba(34, 197, 94, 0.22)',
              shadowColor: '#22C55E',
              shadowOpacity: isDark ? 0.28 : 0.08,
            },
          ]}
        >
          {/* Cyber Emerald Background Gradient */}
          <LinearGradient
            colors={
              isDark
                ? ['#0D2419', '#071A12', '#03100A']
                : ['#F2FBF6', '#E6F8EE', '#D9F5E4']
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
            {/* Shield Badge */}
            <View style={styles.badgeWrapper}>
              <View
                style={[
                  styles.shieldIconBadge,
                  {
                    backgroundColor: isDark
                      ? 'rgba(34, 197, 94, 0.18)'
                      : '#FFFFFF',
                    borderColor: isDark
                      ? 'rgba(34, 197, 94, 0.35)'
                      : 'rgba(34, 197, 94, 0.22)',
                  },
                ]}
              >
                <HugeiconsIcon
                  icon={ShieldCheckIcon}
                  size={20}
                  color={isDark ? '#4ADE80' : '#16A34A'}
                  strokeWidth={2.2}
                />
              </View>

              {/* Solid Green Live Status Dot */}
              <View style={styles.liveStatusDot} />
            </View>

            {/* Micro Protected Pill */}
            <View
              style={[
                styles.microPill,
                {
                  backgroundColor: isDark
                    ? 'rgba(34, 197, 94, 0.16)'
                    : 'rgba(34, 197, 94, 0.12)',
                  borderColor: isDark
                    ? 'rgba(34, 197, 94, 0.38)'
                    : 'rgba(34, 197, 94, 0.28)',
                },
              ]}
            >
              <Text
                style={[
                  styles.microPillText,
                  { color: isDark ? '#4ADE80' : '#15803D' },
                ]}
              >
                SECURE
              </Text>
            </View>
          </View>

          {/* Middle Body: Title & Telemetry with WCAG AA High Contrast */}
          <View style={styles.cardBody}>
            <Text
              numberOfLines={1}
              style={[
                styles.cardTitle,
                { color: isDark ? '#FFFFFF' : '#0F291E' },
              ]}
            >
              Security
            </Text>
            <Text
              numberOfLines={2}
              style={[
                styles.cardSubtitle,
                { color: isDark ? '#A7F3D0' : '#2D5A42' },
              ]}
            >
              {deviceSubtitle}
            </Text>
          </View>

          {/* Bottom Footer Row: Encryption Chip & Arrow Button */}
          <View style={styles.cardFooterRow}>
            <View
              style={[
                styles.techChip,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.07)'
                    : 'rgba(0, 0, 0, 0.04)',
                },
              ]}
            >
              <Text
                style={[
                  styles.techChipText,
                  { color: isDark ? 'rgba(255, 255, 255, 0.75)' : '#2D5A42' },
                ]}
              >
                256-bit AES
              </Text>
            </View>

            <View
              style={[
                styles.actionCircleBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.1)'
                    : '#FFFFFF',
                  borderColor: isDark
                    ? 'rgba(255, 255, 255, 0.15)'
                    : 'rgba(34, 197, 94, 0.2)',
                },
              ]}
            >
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={13}
                color={isDark ? '#4ADE80' : '#16A34A'}
                strokeWidth={2.4}
              />
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* ========================================================
          CARD 2: INVITE FRIENDS & EARN REWARDS
         ======================================================== */}
      <View style={styles.cardWrapper}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleReferralPress}
          accessibilityRole="button"
          accessibilityLabel="Invite friends and earn ₹100 cash rewards"
          style={[
            styles.twinCard,
            {
              // Enhanced noticeable gradient border and glow
              borderColor: isDark
                ? 'rgba(192, 132, 252, 0.52)'
                : 'rgba(147, 51, 234, 0.42)',
              borderWidth: 0.1,
              shadowColor: '#A855F7',
              shadowOpacity: isDark ? 0.46 : 0.18,
              shadowRadius: 16,
              elevation: 5,
            },
          ]}
        >
          {/* Royal Violet / Amethyst Background Gradient */}
          <LinearGradient
            colors={
              isDark
                ? ['#25123E', '#1A0A30', '#100520']
                : ['#FAF5FF', '#F3E8FF', '#E9D5FF']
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
            <View style={styles.badgeWrapper}>
              <View
                style={[
                  styles.moneyIconBadge,
                  {
                    backgroundColor: isDark
                      ? 'rgba(168, 85, 247, 0.22)'
                      : '#FFFFFF',
                    borderColor: isDark
                      ? 'rgba(192, 132, 252, 0.52)'
                      : 'rgba(147, 51, 234, 0.40)',
                  },
                ]}
              >
                <HugeiconsIcon
                  icon={GiftIcon}
                  size={20}
                  color={isDark ? '#C084FC' : '#7C3AED'}
                  strokeWidth={2.2}
                />
              </View>
            </View>

            {/* Micro Reward Pill */}
            <View
              style={[
                styles.microPill,
                {
                  backgroundColor: isDark
                    ? 'rgba(245, 158, 11, 0.20)'
                    : 'rgba(245, 158, 11, 0.16)',
                  borderColor: isDark
                    ? 'rgba(245, 158, 11, 0.48)'
                    : 'rgba(245, 158, 11, 0.38)',
                },
              ]}
            >
              <Text
                style={[
                  styles.microPillText,
                  { color: isDark ? '#FDE68A' : '#B45309' },
                ]}
              >
                EARN ₹100 CASH
              </Text>
            </View>
          </View>

          {/* Middle Body: Title & Reward Promise with WCAG AA Contrast */}
          <View style={styles.cardBody}>
            <Text
              numberOfLines={1}
              style={[
                styles.cardTitle,
                { color: isDark ? '#FFFFFF' : '#1A0E2E' },
              ]}
            >
              Invite friends
            </Text>
            <Text
              numberOfLines={2}
              style={[
                styles.cardSubtitle,
                { color: isDark ? '#DDD6FE' : '#4C3B68' },
              ]}
            >
              Share link & earn ₹100 cash every referral
            </Text>
          </View>

          {/* Bottom Footer Row: Bonus Chip & Arrow Button */}
          <View style={styles.cardFooterRow}>
            <View
              style={[
                styles.techChip,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(0, 0, 0, 0.04)',
                },
              ]}
            >
              <Text
                style={[
                  styles.techChipText,
                  { color: isDark ? 'rgba(255, 255, 255, 0.78)' : '#4C3B68' },
                ]}
              >
                ₹100 Cash
              </Text>
            </View>

            <View
              style={[
                styles.actionCircleBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : '#FFFFFF',
                  borderColor: isDark
                    ? 'rgba(255, 255, 255, 0.18)'
                    : 'rgba(147, 51, 234, 0.25)',
                },
              ]}
            >
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={13}
                color={isDark ? '#C084FC' : '#7C3AED'}
                strokeWidth={2.4}
              />
            </View>
          </View>
        </TouchableOpacity>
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
    paddingHorizontal: HOME_SPACING.md, // 16px normalized
  },
  cardWrapper: {
    flex: 1,
  },
  twinCard: {
    flex: 1,
    borderRadius: HOME_RADIUS.medium, // 16px normalized
    borderWidth: 0.1,
    padding: 15,
    minHeight: 164,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 4,
  },
  securityWatermark: {
    position: 'absolute',
    right: -10,
    bottom: -12,
    opacity: 0.08,
    transform: [{ rotate: '-12deg' }],
  },
  referralWatermark: {
    position: 'absolute',
    right: -12,
    bottom: -12,
    opacity: 0.12,
    transform: [{ rotate: '15deg' }],
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  liveStatusDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22C55E',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  moneyIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  microPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.8,
  },
  microPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  cardBody: {
    gap: 3,
    marginVertical: 8,
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  techChip: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 7,
  },
  techChipText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  actionCircleBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
});
