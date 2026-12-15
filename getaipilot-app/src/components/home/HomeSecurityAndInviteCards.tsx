import { HOME_RADIUS, HOME_SPACING, getHomeCardStyle } from '@/theme/homeTokens';
import { getColors } from '@/theme';
import * as Haptics from '@/utils/haptics';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
    marginBottom: 10,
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
    alignItems: 'center',
  },
});
