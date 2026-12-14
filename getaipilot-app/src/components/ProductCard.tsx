import React, { useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ArrowRight01Icon } from '@/constants/icons';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { soundService } from '../services/soundFeedbackService';

interface ProductCardProps {
  name: string;
  category?: string;
  description: string;
  icon?: string;
  logoImage?: any;
  themeColor?: string;
  gradStart?: string;
  gradMid?: string;
  gradEnd?: string;
  ribbonAccent?: string;
  accentSoft?: string;
  accentBorder?: string;
  status?: string;
  isEnabled?: boolean;
  actionText?: string;
  onPress: () => void;
  onActionPress?: () => void;
}

const CARD_HEIGHT = 188;

export const ProductCard: React.FC<ProductCardProps> = ({
  name,
  description,
  themeColor = '#5B21B6',
  gradStart = '#6D28D9',
  gradMid = '#4C1D95',
  gradEnd = '#2E1065',
  ribbonAccent = '#A855F7',
  accentSoft,
  accentBorder,
  status = 'operational',
  isEnabled = false,
  onPress,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const [cardWidth, setCardWidth] = useState(354);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 200 && Math.abs(w - cardWidth) > 2) {
      setCardWidth(w);
    }
  };

  const handlePress = () => {
    soundService.play('pop');
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
  };

  const isMaintenance = status === 'maintenance';
  const statusLabel = isMaintenance
    ? 'Maintenance'
    : isEnabled
      ? 'Active'
      : 'Locked';
  const statusBackground = isMaintenance
    ? isDark
      ? 'rgba(245, 158, 11, 0.14)'
      : '#FFFBEB'
    : isEnabled
      ? isDark
        ? 'rgba(34, 197, 94, 0.14)'
        : '#ECFDF5'
      : isDark
        ? 'rgba(255, 255, 255, 0.08)'
        : '#F7F8FB';
  const statusColor = isMaintenance
    ? isDark
      ? '#FBBF24'
      : '#B45309'
    : isEnabled
      ? isDark
        ? '#4ADE80'
        : '#15803D'
      : colors.textSecondary;

  // Split title into primary + accent second word (like "MICHEAL SMITH")
  const words = name.trim().split(/\s+/);
  const firstWord = words[0] || name;
  const restWords = words.slice(1).join(' ');

  // Diagonal & looping frame geometry proportional to actual cardWidth
  const w = cardWidth;
  const h = CARD_HEIGHT;
  const topDiagX = Math.round(w * 0.70);
  const botDiagX = Math.round(w * 0.48);
  const slope = (topDiagX - botDiagX) / h;
  const xAtY = (y: number) => Math.round(topDiagX - slope * y);

  const yTop1 = 18;
  const yTop2 = 34;
  const yBot1 = h - 34;
  const yBot2 = h - 18;
  const xT1 = xAtY(yTop1);
  const xT2 = xAtY(yTop2);
  const xB1 = xAtY(yBot1);
  const xB2 = xAtY(yBot2);

  const loopOffset = 18;
  const rightFrameX = w - 16;
  const frameRadius = 5;
  const gradId = `prodDiag-${name.replace(/[^a-zA-Z0-9]/g, '')}`;

  const rightPanelLeft = Math.round(w * 0.62);
  const rightPanelWidth = rightFrameX - rightPanelLeft - 10;

  return (
    <Pressable
      cssInterop={false}
      accessibilityRole="button"
      accessibilityLabel={`Open ${name}`}
      onLayout={handleLayout}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor:
            accentBorder ||
            (isDark ? 'rgba(255, 255, 255, 0.09)' : colors.cardBorder),
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      {/* Diagonal Split Panel + Looping Ribbon Frame */}
      <Svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <SvgGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={gradStart} />
            <Stop offset="0.55" stopColor={gradMid} />
            <Stop offset="1" stopColor={gradEnd} />
          </SvgGradient>
        </Defs>

        {/* Diagonal Brand Panel */}
        <Path
          d={`M ${topDiagX} 0 L ${w} 0 L ${w} ${h} L ${botDiagX} ${h} Z`}
          fill={`url(#${gradId})`}
        />
        {/* Subtle Edge Shadow */}
        <Path
          d={`M ${topDiagX} 0 L ${topDiagX + 11} 0 L ${botDiagX + 12} ${h} L ${botDiagX} ${h} Z`}
          fill="#000000"
          opacity={isDark ? 0.12 : 0.03}
        />

        {/* Slanted Top & Bottom Accent Bars */}
        <Path
          d={`M ${topDiagX + 14} 11 L ${topDiagX + 52} 11 L ${topDiagX + 47} 19 L ${topDiagX + 9} 19 Z`}
          fill={ribbonAccent}
        />
        <Path
          d={`M ${botDiagX + 26} ${h - 19} L ${botDiagX + 64} ${h - 19} L ${botDiagX + 59} ${h - 11} L ${botDiagX + 21} ${h - 11} Z`}
          fill={ribbonAccent}
        />

        {/* Left-Side Ribbon U-Loops */}
        <Path
          d={`M ${xT1} ${yTop1} L ${xT1 - loopOffset} ${yTop1} A 7 7 0 0 0 ${xT1 - loopOffset} ${yTop2} L ${xT2} ${yTop2}`}
          stroke={ribbonAccent}
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d={`M ${xB1} ${yBot1} L ${xB1 - loopOffset + 4} ${yBot1} A 7 7 0 0 0 ${xB1 - loopOffset + 4} ${yBot2} L ${xB2} ${yBot2}`}
          stroke={ribbonAccent}
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* Clean C-Frame Inside Right Panel */}
        <Path
          d={`M ${xT2 - 1} ${yTop2} L ${rightFrameX - frameRadius} ${yTop2} Q ${rightFrameX} ${yTop2} ${rightFrameX} ${yTop2 + frameRadius} L ${rightFrameX} ${yBot1 - frameRadius} Q ${rightFrameX} ${yBot1} ${rightFrameX - frameRadius} ${yBot1} L ${xB1 - 1} ${yBot1}`}
          stroke={ribbonAccent}
          strokeOpacity={isDark ? 0.45 : 0.35}
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
      </Svg>

      {/* Left Clean Details Section */}
      <View style={[styles.leftSection, { width: Math.round(w * 0.48) }]}>
        <View style={styles.titleGroup}>
          <Text numberOfLines={1} style={styles.title}>
            <Text style={{ color: colors.text }}>{firstWord}</Text>
            {restWords ? (
              <Text style={{ color: themeColor }}> {restWords}</Text>
            ) : null}
          </Text>
          <View style={[styles.accentBar, { backgroundColor: themeColor }]} />
        </View>

        <Text
          numberOfLines={3}
          style={[styles.description, { color: colors.textSecondary }]}
        >
          {description}
        </Text>

        <View
          style={[
            styles.statusRow,
            {
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.08)'
                : colors.border,
            },
          ]}
        >
          <View style={[styles.statusPill, { backgroundColor: statusBackground }]}>
            {!isEnabled && !isMaintenance ? (
              <Ionicons name="lock-closed" size={10} color={statusColor} />
            ) : (
              <View
                style={[styles.statusDot, { backgroundColor: statusColor }]}
              />
            )}
            <Text style={[styles.statusText, { color: statusColor }]}>
              {statusLabel}
            </Text>
          </View>
        </View>
      </View>

      {/* Right Framed Action Stage */}
      <View
        style={[
          styles.rightSection,
          {
            left: rightPanelLeft,
            top: yTop2 + 8,
            bottom: h - yBot1 + 8,
            width: Math.max(82, rightPanelWidth),
          },
        ]}
      >
        <View
          style={[
            styles.launchCircle,
            {
              backgroundColor: accentSoft || (isDark ? '#141417' : '#F6F7F9'),
              borderColor: ribbonAccent || accentBorder || colors.cardBorder,
            },
          ]}
        >
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={18}
            color={themeColor}
            strokeWidth={2.4}
          />
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    height: CARD_HEIGHT,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
    marginBottom: 14,
    overflow: 'hidden',
    position: 'relative',

  },
  leftSection: {
    flex: 1,
    paddingLeft: 18,
    paddingTop: 20,
    paddingBottom: 18,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  titleGroup: {
    gap: 2,
  },
  title: {
    fontSize: 17.5,
    lineHeight: 22,
    fontWeight: '800',
    letterSpacing: -0.2,
    textTransform: 'uppercase',
  },
  accentBar: {
    width: 26,
    height: 2.5,
    borderRadius: 2,
    marginTop: 6,
  },
  description: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  statusRow: {
    paddingTop: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: HOME_RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: HOME_RADIUS.sm,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  rightSection: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  launchCircle: {
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
});
