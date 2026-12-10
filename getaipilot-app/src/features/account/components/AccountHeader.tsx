import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { getAccountPalette, safeHaptic } from './AccountUIComponents';
import { HOME_SPACING, HOME_RADIUS, HOME_CONTRAST_COLORS } from '@/theme/homeTokens';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface AccountHeaderProps {
  displayName: string;
  email: string;
  phone?: string;
  backupEmail?: string;
  initials: string;
  avatarUrl?: string | null;
  isAdmin: boolean;
  isActive: boolean;
  planLabel: string;
  quotaPercent?: number; // e.g. 68
  renewalDateText?: string; // e.g. "Renews in 24 days"
  memberSince?: string; // e.g. "Oct 2024"
  connectedAppsCount?: number; // e.g. 5
  deviceCount?: number; // e.g. 2
  isDark: boolean;
  isUploadingAvatar?: boolean;
  onEditAvatar?: () => void;
  onEditProfile?: () => void;
  onPressPlan?: () => void;
  onPressDevices?: () => void;
  onPressApps?: () => void;
}

export const AccountHeader: React.FC<AccountHeaderProps> = ({
  displayName,
  email,
  phone,
  backupEmail,
  initials,
  avatarUrl,
  isAdmin,
  isActive,
  planLabel,
  quotaPercent = 68,
  renewalDateText = 'Renews in 24 days',
  memberSince = 'Oct 2024',
  connectedAppsCount = 5,
  deviceCount = 1,
  isDark,
  isUploadingAvatar = false,
  onEditAvatar,
  onEditProfile,
  onPressPlan,
  onPressDevices,
  onPressApps,
}) => {
  const palette = getAccountPalette(isDark);
  const reducedMotion = useReducedMotion();
  const [imageError, setImageError] = useState(false);

  // Floating animation for Mascot
  const floatAnim = useRef(new Animated.Value(0)).current;
  const tiltAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducedMotion) return;

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(floatAnim, {
            toValue: -6,
            duration: 2500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(tiltAnim, {
            toValue: 1,
            duration: 2500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(floatAnim, {
            toValue: 2,
            duration: 2500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(tiltAnim, {
            toValue: -1,
            duration: 2500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    floatLoop.start();
    return () => floatLoop.stop();
  }, [floatAnim, tiltAnim, reducedMotion]);

  useEffect(() => {
    setImageError(false);
  }, [avatarUrl]);

  // 1. Sanitize Name: Trim trailing punctuation like dots/commas and spaces, fallback to email prefix
  const cleanDisplayName = useMemo(() => {
    if (!displayName) return email ? email.split('@')[0] : 'GetAiPilot User';
    const trimmed = displayName.trim().replace(/[\s.,_-]+$/, '').trim();
    return trimmed || (email ? email.split('@')[0] : 'GetAiPilot User');
  }, [displayName, email]);

  // 2. Profile Completeness Calculation
  const { completeness, missingPrompt } = useMemo(() => {
    let score = 40; // Base: email and account created
    let missing: string | null = null;

    if (cleanDisplayName && cleanDisplayName !== 'User' && cleanDisplayName !== 'GetAiPilot User') {
      score += 20;
    }

    if (phone && phone.trim().length > 4) {
      score += 20;
    } else if (!missing) {
      missing = 'Add phone number';
    }

    if (backupEmail && backupEmail.trim().length > 3) {
      score += 20;
    } else if (!missing) {
      missing = 'Add a backup email';
    }

    return {
      completeness: Math.min(100, score),
      missingPrompt: missing,
    };
  }, [cleanDisplayName, phone, backupEmail]);

  const triggerHaptic = () => {
    safeHaptic.impact();
  };

  const gradientColors = isDark
    ? (['#000000', '#000000', '#000000'] as const)
    : (['#FFFFFF', '#FFFFFF', '#FFFFFF'] as const);

  const cardBorder = isDark ? '#26262A' : '#000000';
  const neutralChipBg = isDark ? '#121215' : '#F6F7F9';
  const neutralInk = isDark ? '#FFFFFF' : '#111111';
  const neutralSubInk = isDark ? '#A1A1AA' : '#6B7280';

  const rotateDeg = tiltAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-2.5deg', '2.5deg'],
  });

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#000000' : '#FFFFFF',
          borderWidth: 0.1,
          borderColor: cardBorder,
        },
      ]}
    >
      {/* 1. Monochrome Surface */}
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* ─── Main Profile Row ──────────────────────────────────────────────── */}
      <View style={styles.topRow}>
        {/* Avatar with monochrome ring + camera edit badge */}
        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            onEditAvatar?.();
          }}
          accessibilityRole="button"
          accessibilityLabel="Change profile picture"
          style={styles.avatarWrapper}
        >
          <LinearGradient
            colors={isDark ? ['#26262A', '#3F3F46'] : ['#000000', '#27272A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradientRing}
          >
            <View
              style={[
                styles.avatarInner,
                {
                  backgroundColor: neutralChipBg,
                },
              ]}
            >
              {isUploadingAvatar ? (
                <ActivityIndicator size="small" color={neutralInk} />
              ) : avatarUrl && !imageError ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <Text
                  style={[
                    styles.avatarText,
                    { color: neutralInk },
                  ]}
                >
                  {initials}
                </Text>
              )}
            </View>
          </LinearGradient>

          {/* Small Camera/Edit Badge */}
          <View
            style={[
              styles.cameraBadge,
              {
                backgroundColor: neutralInk,
                borderColor: isDark ? '#000000' : '#FFFFFF',
              },
            ]}
          >
            <Ionicons name="camera" size={11} color={isDark ? '#000000' : '#FFFFFF'} />
          </View>
        </Pressable>

        {/* User Info Column */}
        <View style={styles.infoCol}>
          <View style={styles.nameActionRow}>
            <Text
              style={[
                styles.userName,
                { color: neutralInk },
              ]}
              numberOfLines={1}
            >
              {cleanDisplayName}
            </Text>

            {/* Minimal Edit Pill */}
            <Pressable
              cssInterop={false}
              onPress={() => {
                triggerHaptic();
                onEditProfile?.();
              }}
              accessibilityRole="button"
              accessibilityLabel="Edit profile details"
              style={({ pressed }) => [
                styles.editBtn,
                {
                  backgroundColor: neutralChipBg,
                  borderWidth: 0.1,
                  borderColor: cardBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Ionicons name="pencil" size={12} color={neutralInk} />
              <Text
                style={[
                  styles.editBtnText,
                  { color: neutralInk },
                ]}
              >
                Edit
              </Text>
            </Pressable>
          </View>

          <Text
            style={[
              styles.userEmail,
              { color: neutralSubInk },
            ]}
            numberOfLines={1}
          >
            {email || phone || 'GetAiPilot User'}
          </Text>

          {/* Clean Monochrome Status Badges */}
          <View style={styles.badgesRow}>
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: neutralChipBg,
                  borderWidth: 0.1,
                  borderColor: cardBorder,
                },
              ]}
            >
              <Ionicons
                name="checkmark-circle"
                size={12}
                color={neutralInk}
              />
              <Text
                style={[
                  styles.badgeText,
                  { color: neutralInk },
                ]}
              >
                Verified
              </Text>
            </View>

            {isAdmin && (
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor: neutralChipBg,
                    borderWidth: 0.1,
                    borderColor: cardBorder,
                  },
                ]}
              >
                <Ionicons name="shield-checkmark" size={12} color={neutralInk} />
                <Text style={[styles.badgeText, { color: neutralInk }]}>Admin</Text>
              </View>
            )}

            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: neutralChipBg,
                  borderWidth: 0.1,
                  borderColor: cardBorder,
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isActive ? neutralInk : neutralSubInk },
                ]}
              />
              <Text
                style={[
                  styles.badgeText,
                  { color: isActive ? neutralInk : neutralSubInk },
                ]}
              >
                {isActive ? 'Active' : 'Free'}
              </Text>
            </View>
          </View>
        </View>

        {/* Subtle Levitating Pilot Mascot Accent */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.floatingMascotWrapper,
            {
              transform: [
                { translateY: floatAnim },
                { rotate: rotateDeg },
              ],
            },
          ]}
        >
          <Image
            source={require('../../../../assets/images/mascot-pilot.png')}
            style={styles.mascotImage}
            resizeMode="contain"
          />
        </Animated.View>
      </View>

      {/* ─── Profile Completeness Row (Hidden at 100%) ─────────────────────── */}
      {completeness < 100 && (
        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            onEditProfile?.();
          }}
          accessibilityRole="button"
          accessibilityLabel={`Profile completeness: ${completeness}%. ${missingPrompt || 'Complete profile'}. Tap to complete.`}
          style={({ pressed }) => [
            styles.completenessBox,
            {
              backgroundColor: neutralChipBg,
              borderWidth: 0.1,
              borderColor: cardBorder,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <View style={styles.completenessHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="sparkles" size={13} color={neutralInk} />
              <Text style={[styles.completenessTitle, { color: neutralInk }]}>
                {missingPrompt || 'Complete your profile'}
              </Text>
            </View>
            <Text style={[styles.completenessPercent, { color: neutralInk }]}>
              {completeness}% complete
            </Text>
          </View>
          <View
            style={[
              styles.completenessTrack,
              { backgroundColor: isDark ? '#26262A' : '#E5E7EB' },
            ]}
          >
            <View
              style={[
                styles.completenessFill,
                {
                  width: `${completeness}%`,
                  backgroundColor: neutralInk,
                },
              ]}
            />
          </View>
        </Pressable>
      )}

      {/* ─── 3 Small Tappable Pills Inside Card ────────────────────────────── */}
      <View style={styles.metricsPillsRow}>
        <View
          style={[
            styles.metricPill,
            {
              backgroundColor: neutralChipBg,
              borderWidth: 0.1,
              borderColor: cardBorder,
            },
          ]}
        >
          <Ionicons name="calendar-outline" size={13} color={neutralSubInk} />
          <Text style={[styles.metricPillText, { color: neutralSubInk }]} numberOfLines={1}>
            Since {memberSince}
          </Text>
        </View>

        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            onPressApps?.();
          }}
          accessibilityRole="button"
          accessibilityLabel={`${connectedAppsCount} apps connected. Tap to view.`}
          style={({ pressed }) => [
            styles.metricPill,
            {
              backgroundColor: neutralChipBg,
              borderWidth: 0.1,
              borderColor: cardBorder,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons name="apps-outline" size={13} color={neutralInk} />
          <Text style={[styles.metricPillText, { color: neutralInk, fontWeight: '700' }]} numberOfLines={1}>
            {connectedAppsCount} Apps
          </Text>
        </Pressable>

        <Pressable
          cssInterop={false}
          onPress={() => {
            triggerHaptic();
            onPressDevices?.();
          }}
          accessibilityRole="button"
          accessibilityLabel={`${deviceCount} active ${deviceCount === 1 ? 'device' : 'devices'}. Tap to view security sessions.`}
          style={({ pressed }) => [
            styles.metricPill,
            {
              backgroundColor: neutralChipBg,
              borderWidth: 0.1,
              borderColor: cardBorder,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons name="hardware-chip-outline" size={13} color={neutralInk} />
          <Text style={[styles.metricPillText, { color: neutralInk, fontWeight: '700' }]} numberOfLines={1}>
            {deviceCount} {deviceCount === 1 ? 'Device' : 'Devices'}
          </Text>
        </Pressable>
      </View>

      {/* ─── Tappable Active Plan Chip with Mini Usage Meter ────────────────── */}
      <Pressable
        cssInterop={false}
        onPress={() => {
          triggerHaptic();
          onPressPlan?.();
        }}
        accessibilityRole="button"
        accessibilityLabel={`Active plan ${isActive && planLabel && planLabel.toLowerCase() !== 'free' ? planLabel : 'Free'}. ${quotaPercent}% of quota used. ${renewalDateText}. Tap to manage.`}
        style={({ pressed }) => [
          styles.planChipWrapper,
          {
            backgroundColor: neutralChipBg,
            borderWidth: 0.1,
            borderColor: cardBorder,
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <View style={styles.planChipTopRow}>
          <View style={styles.planBadgeLeft}>
            <View
              style={[
                styles.diamondCircle,
                {
                  backgroundColor: isDark ? '#000000' : '#FFFFFF',
                  borderWidth: 0.1,
                  borderColor: cardBorder,
                },
              ]}
            >
              <Ionicons name="diamond" size={14} color={neutralInk} />
            </View>
            <View>
              <Text style={[styles.planTitleSmall, { color: neutralSubInk }]}>
                ACTIVE PLAN
              </Text>
              <Text style={[styles.planTitleName, { color: neutralInk }]}>
                {isActive && planLabel && planLabel.toLowerCase() !== 'free'
                  ? (/^(gap|getaipilot)/i.test(planLabel) ? planLabel : `GAP ${planLabel}`)
                  : 'GAP Free'}
              </Text>
            </View>
          </View>

          <View style={styles.planBadgeRight}>
            <Text style={[styles.planRenewalText, { color: neutralSubInk }]}>
              {isActive && planLabel && planLabel.toLowerCase() !== 'free' ? renewalDateText : 'Upgrade to Pro'}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={neutralInk} />
          </View>
        </View>

        {/* Mini Usage Meter */}
        <View style={styles.meterContainer}>
          <View style={styles.meterHeader}>
            <Text style={[styles.meterLabel, { color: neutralSubInk }]}>
              Monthly AI Quota
            </Text>
            <Text style={[styles.meterValue, { color: neutralInk }]}>
              {quotaPercent}% used
            </Text>
          </View>
          <View
            style={[
              styles.meterTrack,
              { backgroundColor: isDark ? '#26262A' : '#E5E7EB' },
            ]}
          >
            <View
              style={[
                styles.meterFill,
                {
                  width: `${Math.min(100, Math.max(0, quotaPercent))}%`,
                  backgroundColor: neutralInk,
                },
              ]}
            />
          </View>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 5,
    padding: 18,
    marginBottom: 14,
    overflow: 'hidden',
    position: 'relative',

  },
  specularOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 70,
  },
  ambientGlow: {
    position: 'absolute',
    top: -30,
    right: -20,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  floatingMascotWrapper: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  mascotImage: {
    width: 32,
    height: 32,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrapper: {
    position: 'relative',
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 21,
    height: 21,
    borderRadius: 10.5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  nameActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: HOME_RADIUS.pill,
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  userEmail: {
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: HOME_RADIUS.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  completenessBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: HOME_RADIUS.medium,
    gap: 8,
  },
  completenessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  completenessTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  completenessPercent: {
    fontSize: 12,
    fontWeight: '700',
  },
  completenessTrack: {
    height: 5,
    borderRadius: 2.5,
    overflow: 'hidden',
  },
  completenessFill: {
    height: '100%',
    borderRadius: 2.5,
  },
  metricsPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  metricPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: HOME_RADIUS.pill,
  },
  metricPillText: {
    fontSize: 11,
    letterSpacing: -0.1,
  },
  planChipWrapper: {
    marginTop: 12,
    borderRadius: 5,
    padding: 14,
    gap: 10,
  },
  planChipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planBadgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  diamondCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planTitleSmall: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  planTitleName: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  planBadgeRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  planRenewalText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  meterContainer: {
    gap: 6,
    marginTop: 2,
  },
  meterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meterLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  meterValue: {
    fontSize: 11,
    fontWeight: '700',
  },
  meterTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 3,
  },
});
