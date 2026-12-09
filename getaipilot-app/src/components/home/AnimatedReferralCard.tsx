import { Ionicons } from '@expo/vector-icons';
import GiftIcon from '@hugeicons/core-free-icons/GiftIcon';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle } from 'react-native-svg';

interface AnimatedReferralCardProps {
  isDark: boolean;
  onPress?: () => void;
  referralCode?: string;
  onCopyCode?: () => void;
  onCopyLink?: () => void;
  onShare?: () => void;
  headline?: string;
  badgeText?: string;
  subtitle?: string;
  buttonText?: string;
  style?: any;
}

/**
 * Rich Referral Hero Card with luxury violet gradient backdrop, geometric accent rings,
 * ₹100 cash spotlight, integrated referral code dock, and high-contrast share CTA.
 */
export function AnimatedReferralCard({
  isDark,
  onPress,
  referralCode,
  onCopyCode,
  onCopyLink,
  onShare,
  headline = 'Invite Friends & Earn ₹100',
  badgeText = 'Give 5% OFF • Earn ₹100 Cash',
  subtitle = 'Friends get 5% off GAP Pro plans. You earn flat ₹100 cash on every subscription.',
  buttonText = 'Share Referral Link',
  style,
}: AnimatedReferralCardProps) {
  const triggerLight = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handlePrimaryPress = () => {
    triggerLight();
    if (onShare) onShare();
    else if (onPress) onPress();
  };

  return (
    <View
      style={[
        styles.card,
        {
          borderColor: isDark
            ? 'rgba(192, 132, 252, 0.38)'
            : 'rgba(109, 40, 217, 0.35)',
        },
        style,
      ]}
    >
      {/* Rich Multi-Stop Royal Violet Gradient */}
      <LinearGradient
        colors={
          isDark
            ? ['#3B1976', '#24104C', '#14082C']
            : ['#6D28D9', '#5B21B6', '#3B0764']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient Top Specular Glow */}
      <LinearGradient
        colors={['rgba(255, 255, 255, 0.16)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 0.6 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Subtle Decorative Concentric Rings */}
      <Svg
        width="180"
        height="180"
        viewBox="0 0 180 180"
        style={styles.decoRings}
        pointerEvents="none"
      >
        <Circle
          cx="155"
          cy="25"
          r="52"
          stroke="rgba(255, 255, 255, 0.10)"
          strokeWidth="1.5"
          fill="none"
        />
        <Circle
          cx="155"
          cy="25"
          r="84"
          stroke="rgba(255, 255, 255, 0.07)"
          strokeWidth="1.5"
          fill="none"
        />
        <Circle
          cx="155"
          cy="25"
          r="116"
          stroke="rgba(167, 139, 250, 0.08)"
          strokeWidth="1.5"
          fill="none"
        />
      </Svg>

      {/* Top Offer Row + Hero ₹100 Spotlight */}
      <View style={styles.topRow}>
        {Boolean(badgeText) ? (
          <View style={styles.offerBadge}>
            <HugeiconsIcon
              icon={GiftIcon}
              size={13}
              color="#FDE68A"
              strokeWidth={2.3}
            />
            <Text numberOfLines={1} style={styles.offerBadgeText}>
              {badgeText}
            </Text>
          </View>
        ) : (
          <View />
        )}

        <View style={styles.rewardSpotlight}>
          <Text style={styles.rewardAmount}>₹100</Text>
          <Text style={styles.rewardUnit}>CASH</Text>
        </View>
      </View>

      {/* Headline & Subtitle */}
      <View style={styles.copyBlock}>
        <Text style={styles.headline}>{headline}</Text>
        {Boolean(subtitle) && (
          <Text style={styles.subtitle}>{subtitle}</Text>
        )}
      </View>

      {/* Frosted Referral Code & Quick Copy Bar */}
      {Boolean(referralCode) && (
        <View style={styles.codeBox}>
          <View style={styles.codeLeft}>
            <Text style={styles.codeLabel}>YOUR REFERRAL CODE</Text>
            <Text numberOfLines={1} selectable style={styles.codeValue}>
              {referralCode}
            </Text>
          </View>

          <View style={styles.codeActions}>
            {Boolean(onCopyCode) && (
              <Pressable
                cssInterop={false}
                onPress={() => {
                  triggerLight();
                  onCopyCode?.();
                }}
                hitSlop={6}
                accessibilityLabel="Copy referral code"
                style={({ pressed }) => [
                  styles.smallActionBtn,
                  { opacity: pressed ? 0.72 : 1 },
                ]}
              >
                <Ionicons name="copy-outline" size={14} color="#FFFFFF" />
                <Text style={styles.smallActionText}>Code</Text>
              </Pressable>
            )}

            {Boolean(onCopyLink) && (
              <Pressable
                cssInterop={false}
                onPress={() => {
                  triggerLight();
                  onCopyLink?.();
                }}
                hitSlop={6}
                accessibilityLabel="Copy referral link"
                style={({ pressed }) => [
                  styles.smallActionBtn,
                  { opacity: pressed ? 0.72 : 1 },
                ]}
              >
                <Ionicons name="link-outline" size={15} color="#FFFFFF" />
                <Text style={styles.smallActionText}>Link</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* High-Contrast Primary Share CTA */}
      <Pressable
        cssInterop={false}
        onPress={handlePrimaryPress}
        accessibilityRole="button"
        accessibilityLabel={buttonText}
        style={({ pressed }) => [
          styles.ctaButton,
          { opacity: pressed ? 0.9 : 1 },
        ]}
      >
        <Ionicons name="share-social" size={16} color="#1E1038" />
        <Text style={styles.ctaButtonText}>{buttonText}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
    gap: 14,
    shadowColor: '#5B21B6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 5,
  },
  decoRings: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  offerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    flexShrink: 1,
  },
  offerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  rewardSpotlight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  rewardAmount: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  rewardUnit: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#A7F3D0',
    letterSpacing: 0.6,
  },
  copyBlock: {
    gap: 5,
  },
  headline: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.45,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18.5,
    color: 'rgba(237, 233, 254, 0.88)',
  },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    gap: 10,
  },
  codeLeft: {
    flex: 1,
    minWidth: 0,
  },
  codeLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#C4B5FD',
    letterSpacing: 0.8,
  },
  codeValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1.6,
    marginTop: 2,
  },
  codeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.20)',
  },
  smallActionText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  ctaButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13.5,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  ctaButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E1038',
    letterSpacing: -0.2,
  },
});
