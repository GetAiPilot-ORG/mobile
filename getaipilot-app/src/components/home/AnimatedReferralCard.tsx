import { Ionicons } from '@expo/vector-icons';
import GiftIcon from '@hugeicons/core-free-icons/GiftIcon';
import { HugeiconsIcon } from '@hugeicons/react-native';
import * as Haptics from '@/utils/haptics';
import { useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { getColors, HOME_RADIUS } from '@/theme';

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

const CARD_HEIGHT = 204;

/**
 * Stepped-notch pastel lavender referral card matching the modern fintech reference:
 * asymmetric stepped top/bottom silhouette, subtle contour lines, referral code row,
 * and a high-contrast pill CTA nestled in the bottom-right tab.
 */
export function AnimatedReferralCard({
  isDark,
  onPress,
  referralCode,
  onCopyCode,
  onCopyLink,
  onShare,
  headline = 'Earn ₹100 Cash',
  badgeText = 'Give 5% OFF • Partner Rewards',
  buttonText = 'Share Link',
  style,
}: AnimatedReferralCardProps) {
  const [cardWidth, setCardWidth] = useState(354);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 220 && Math.abs(w - cardWidth) > 2) {
      setCardWidth(w);
    }
  };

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

  const w = cardWidth;
  const h = CARD_HEIGHT;
  const r = 22;

  // Top step coordinates (higher on left, steps down smoothly to right shoulder)
  const tx1 = Math.round(w * 0.50);
  const topStepY = 22;
  // Bottom step coordinates (higher on left, steps down on right to hold pill button)
  const bx1 = Math.round(w * 0.45);
  const bx2 = bx1 + 32;
  const botLeftY = h - 28;

  const cardPath = [
    `M 0 ${r}`,
    `Q 0 0 ${r} 0`,
    `L ${tx1} 0`,
    `Q ${tx1 + 9} 0 ${tx1 + 15} 7`,
    `L ${tx1 + 23} ${topStepY - 7}`,
    `Q ${tx1 + 29} ${topStepY} ${tx1 + 38} ${topStepY}`,
    `L ${w - r} ${topStepY}`,
    `Q ${w} ${topStepY} ${w} ${topStepY + r}`,
    `L ${w} ${h - r}`,
    `Q ${w} ${h} ${w - r} ${h}`,
    `L ${bx2} ${h}`,
    `Q ${bx2 - 9} ${h} ${bx2 - 15} ${h - 7}`,
    `L ${bx1 + 14} ${botLeftY + 7}`,
    `Q ${bx1 + 8} ${botLeftY} ${bx1 - 2} ${botLeftY}`,
    `L ${r} ${botLeftY}`,
    `Q 0 ${botLeftY} 0 ${botLeftY - r}`,
    'Z',
  ].join(' ');

  // Subtle stepped contour lines on the right side
  const line1 = `M ${Math.round(w * 0.54)} ${Math.round(h * 0.54)} L ${Math.round(w * 0.77)} ${Math.round(h * 0.54)} Q ${Math.round(w * 0.82)} ${Math.round(h * 0.54)} ${Math.round(w * 0.82)} ${Math.round(h * 0.47)} L ${Math.round(w * 0.82)} ${Math.round(h * 0.39)} Q ${Math.round(w * 0.82)} ${Math.round(h * 0.32)} ${Math.round(w * 0.87)} ${Math.round(h * 0.32)} L ${w} ${Math.round(h * 0.32)}`;
  const line2 = `M ${Math.round(w * 0.58)} ${Math.round(h * 0.65)} L ${Math.round(w * 0.84)} ${Math.round(h * 0.65)} Q ${Math.round(w * 0.89)} ${Math.round(h * 0.65)} ${Math.round(w * 0.89)} ${Math.round(h * 0.58)} L ${Math.round(w * 0.89)} ${Math.round(h * 0.50)} Q ${Math.round(w * 0.89)} ${Math.round(h * 0.43)} ${Math.round(w * 0.94)} ${Math.round(h * 0.43)} L ${w} ${Math.round(h * 0.43)}`;
  const line3 = `M ${Math.round(w * 0.64)} ${Math.round(h * 0.76)} L ${Math.round(w * 0.90)} ${Math.round(h * 0.76)} Q ${Math.round(w * 0.95)} ${Math.round(h * 0.76)} ${Math.round(w * 0.95)} ${Math.round(h * 0.69)} L ${Math.round(w * 0.95)} ${Math.round(h * 0.58)} L ${w} ${Math.round(h * 0.58)}`;

  const colors = getColors(isDark);
  const primaryInk = colors.textPrimary;
  const secondaryInk = isDark ? colors.textSecondary : '#4E4863';
  const chipBg = isDark ? 'rgba(167, 139, 250, 0.16)' : 'rgba(255, 255, 255, 0.68)';
  const ctaBg = isDark ? colors.buttonPrimary : '#111114';
  const ctaText = isDark ? colors.buttonPrimaryForeground : '#FFFFFF';
  const contourColor = isDark ? 'rgba(167, 139, 250, 0.20)' : 'rgba(255, 255, 255, 0.58)';

  return (
    <View style={[styles.wrapper, style]} onLayout={handleLayout}>
      {/* Custom Stepped Card Backdrop & Contour Lines */}
      <Svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <SvgGradient id="refSteppedGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop
              offset="0"
              stopColor={isDark ? '#251B4D' : '#D9D0FF'}
            />
            <Stop
              offset="0.55"
              stopColor={isDark ? '#181D3A' : '#E7E1FF'}
            />
            <Stop
              offset="1"
              stopColor={isDark ? '#11172A' : '#F3F0FF'}
            />
          </SvgGradient>
        </Defs>

        <Path
          d={cardPath}
          fill="url(#refSteppedGrad)"
          stroke={isDark ? 'rgba(167, 139, 250, 0.28)' : 'rgba(108, 85, 197, 0.12)'}
          strokeWidth={1}
        />

        <Path d={line1} stroke={contourColor} strokeWidth="1.4" fill="none" />
        <Path d={line2} stroke={contourColor} strokeWidth="1.4" fill="none" />
        <Path d={line3} stroke={contourColor} strokeWidth="1.4" fill="none" />
      </Svg>

      {/* Main Content (Left & Upper Zone) */}
      <View style={styles.contentArea}>
        {/* Top Meta Label */}
        {Boolean(badgeText) && (
          <Text numberOfLines={1} style={[styles.topMeta, { color: secondaryInk }]}>
            {badgeText}
          </Text>
        )}

        {/* Hero Reward Title + Circular Accent Badge */}
        <View style={styles.heroRow}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.heroTitle, { color: primaryInk }]}
          >
            {headline}
          </Text>
          <View style={[styles.iconCircle, { backgroundColor: chipBg }]}>
            <HugeiconsIcon
              icon={GiftIcon}
              size={14}
              color={isDark ? '#C4B5FD' : '#5B21B6'}
              strokeWidth={2.2}
            />
          </View>
        </View>

        {/* Referral Code & Copy Controls */}
        {Boolean(referralCode) && (
          <View style={styles.codeSection}>
            <Text style={[styles.codeLabel, { color: secondaryInk }]}>
              Referral Code
            </Text>
            <View style={styles.codeRow}>
              <Text
                numberOfLines={1}
                selectable
                style={[styles.codeValue, { color: primaryInk }]}
              >
                {referralCode}
              </Text>

              <View style={styles.copyChips}>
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
                      styles.copyChip,
                      {
                        backgroundColor: chipBg,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="copy-outline"
                      size={12}
                      color={primaryInk}
                    />
                    <Text style={[styles.copyChipText, { color: primaryInk }]}>
                      Copy
                    </Text>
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
                      styles.copyChip,
                      {
                        backgroundColor: chipBg,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="link-outline"
                      size={13}
                      color={primaryInk}
                    />
                    <Text style={[styles.copyChipText, { color: primaryInk }]}>
                      Link
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Bottom-Left Subtle Caption */}
      <View style={styles.bottomLeftCaption} pointerEvents="none">
        <Text numberOfLines={1} style={[styles.bottomLeftText, { color: secondaryInk }]}>
          Instant UPI payout
        </Text>
      </View>

      {/* Bottom-Right Pill CTA Tucked Inside Stepped Tab */}
      <Pressable
        cssInterop={false}
        onPress={handlePrimaryPress}
        accessibilityRole="button"
        accessibilityLabel={buttonText}
        style={({ pressed }) => [
          styles.ctaPill,
          {
            width: Math.max(128, Math.round(w * 0.44)),
            backgroundColor: ctaBg,
            opacity: pressed ? 0.86 : 1,
          },
        ]}
      >
        <Ionicons name="share-social" size={14} color={ctaText} />
        <Text numberOfLines={1} style={[styles.ctaPillText, { color: ctaText }]}>
          {buttonText}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: CARD_HEIGHT,
    width: '100%',
    position: 'relative',
  },
  contentArea: {
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingRight: 24,
  },
  topMeta: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 5,
  },
  heroTitle: {
    fontSize: 23,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
    flexShrink: 1,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeSection: {
    marginTop: 18,
    gap: 3,
  },
  codeLabel: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  codeValue: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 1.2,
    flexShrink: 1,
  },
  copyChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  copyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.button,
  },
  copyChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bottomLeftCaption: {
    position: 'absolute',
    left: 20,
    bottom: 36,
  },
  bottomLeftText: {
    fontSize: 11,
    fontWeight: '600',
  },
  ctaPill: {
    position: 'absolute',
    right: 12,
    bottom: 8,
    height: 44,
    borderRadius: HOME_RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
  },
  ctaPillText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
