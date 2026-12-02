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
    ? (['#22163E', '#150D27', '#0C0716'] as const)
    : (['#FAF5FF', '#F1E7FE', '#E2D0F8'] as const);

  const cardBorder = isDark
    ? 'rgba(167, 139, 250, 0.35)'
    : 'rgba(147, 51, 234, 0.24)';

  const rotateDeg = tiltAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-2.5deg', '2.5deg'],
  });

  return (
    <View
      style={[
        styles.container,
        {
          borderColor: cardBorder,
          shadowColor: isDark ? '#8B5CF6' : '#6D28D9',
          shadowOpacity: isDark ? 0.38 : 0.12,
        },
      ]}
    >
      {/* 1. Multi-Stop 3D Gradient Surface matching ModernHeroBanner */}
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* 2. Top Specular Glass Reflection */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(255, 255, 255, 0.15)', 'transparent']
            : ['rgba(255, 255, 255, 0.75)', 'transparent']
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.5 }}
        style={styles.specularOverlay}
        pointerEvents="none"
      />

      {/* 3. Ambient Purple Radial Glow in Background */}
      <View
        style={[
          styles.ambientGlow,
          {
            backgroundColor: isDark
              ? 'rgba(168, 85, 247, 0.22)'
              : 'rgba(192, 132, 252, 0.2)',
          },
        ]}
      />

      {/* ─── Top Pill Badge Row ─────────────────────────────────────────── */}
      <View style={styles.topBadgeRow}>
        <View
          style={[
            styles.heroPillTag,
            {
              backgroundColor: isDark
                ? 'rgba(168, 85, 247, 0.2)'
                : 'rgba(124, 58, 237, 0.1)',
              borderColor: isDark
                ? 'rgba(192, 132, 252, 0.35)'
                : 'rgba(124, 58, 237, 0.22)',
            },
          ]}
        >
          <Text
            style={[
              styles.heroPillTagText,
              { color: isDark ? '#C084FC' : '#7C3AED' },
            ]}
          >
            ✦ GETAIPILOT PROFILE
          </Text>
        </View>

        {/* Mascot floating mini badge on the top right */}
        <Animated.View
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

      {/* ─── Main Profile Row ──────────────────────────────────────────────── */}
      <View style={styles.topRow}>
        {/* Avatar with glowing purple gradient ring + camera edit badge */}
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
            colors={isDark ? ['#C084FC', '#7C3AED', '#4F46E5'] : ['#E9D5FF', '#A855F7', '#6366F1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradientRing}
          >
            <View
              style={[
                styles.avatarInner,
                {
                  backgroundColor: isDark ? '#1C1335' : '#F5F3FF',
                },
              ]}
            >
              {isUploadingAvatar ? (
                <ActivityIndicator size="small" color={isDark ? '#C084FC' : '#7C3AED'} />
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
                    { color: isDark ? '#E9D5FF' : '#7C3AED' },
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
                backgroundColor: isDark ? '#7C3AED' : '#7C3AED',
                borderColor: isDark ? '#150D27' : '#FFFFFF',
              },
            ]}
          >
            <Ionicons name="camera" size={11} color="#FFFFFF" />
          </View>
        </Pressable>

        {/* User Info Column */}
        <View style={styles.infoCol}>
          <View style={styles.nameActionRow}>
            <Text
              style={[
                styles.userName,
                { color: isDark ? '#FFFFFF' : '#1A1726' },
              ]}
              numberOfLines={1}
            >
              {cleanDisplayName}
            </Text>

            {/* Pencil "Edit profile" button */}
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
                  backgroundColor: isDark ? 'rgba(168, 85, 247, 0.18)' : '#F3E8FF',
                  borderColor: isDark ? 'rgba(192, 132, 252, 0.35)' : 'rgba(124, 58, 237, 0.25)',
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Ionicons name="pencil" size={12} color={isDark ? '#C084FC' : '#7C3AED'} />
              <Text
                style={[
                  styles.editBtnText,
                  { color: isDark ? '#C084FC' : '#7C3AED' },
                ]}
              >
                Edit
              </Text>
            </Pressable>
          </View>

          <Text
            style={[
              styles.userEmail,
              { color: isDark ? '#C4BEDB' : '#4A4658' },
            ]}
            numberOfLines={1}
          >
            {email || phone || 'GetAiPilot User'}
          </Text>

          {/* Badges Row (Verified & Admin) */}
          <View style={styles.badgesRow}>
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: isDark ? 'rgba(124, 58, 237, 0.2)' : '#F5F3FF',
                  borderColor: isDark ? 'rgba(168, 85, 247, 0.35)' : '#E9D5FF',
                },
              ]}
            >
              <Ionicons
                name="checkmark-circle"
                size={12}
                color={isDark ? '#C084FC' : '#7C3AED'}
              />
              <Text
                style={[
                  styles.badgeText,
                  { color: isDark ? '#C084FC' : '#7C3AED' },
                ]}
              >
                Verified
              </Text>
            </View>

            {isAdmin ? (
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5',
                    borderColor: isDark ? 'rgba(52, 211, 153, 0.32)' : '#A7F3D0',
                  },
                ]}
              >
                <Ionicons name="shield-checkmark" size={12} color="#10B981" />
                <Text style={[styles.badgeText, { color: '#10B981' }]}>Admin</Text>
              </View>
            ) : (
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F4F2FA',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.06)',
                  },
                ]}
              >
                <Text style={[styles.badgeText, { color: isDark ? '#C4BEDB' : '#4A4658' }]}>
                  Member
                </Text>
              </View>
            )}

            {/* Quick Status Dot */}
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5',
                  borderColor: isDark ? 'rgba(52, 211, 153, 0.3)' : '#A7F3D0',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isActive ? '#10B981' : '#9CA3AF' },
                ]}
              />
              <Text
                style={[
                  styles.badgeText,
                  { color: isActive ? '#10B981' : isDark ? '#C4BEDB' : '#4A4658' },
                ]}
              >
                {isActive ? 'Active' : 'Free'}
              </Text>
            </View>
          </View>
        </View>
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
          style={[
            styles.completenessBox,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.65)',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(124, 58, 237, 0.15)',
            },
          ]}
        >
          <View style={styles.completenessHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="sparkles" size={13} color={isDark ? '#C084FC' : '#7C3AED'} />
              <Text style={[styles.completenessTitle, { color: isDark ? '#FFFFFF' : '#1A1726' }]}>
                {missingPrompt || 'Complete your profile'}
              </Text>
            </View>
            <Text style={[styles.completenessPercent, { color: isDark ? '#C084FC' : '#7C3AED' }]}>
              {completeness}% complete
            </Text>
          </View>
          <View
            style={[
              styles.completenessTrack,
              { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#EDE9FE' },
            ]}
          >
            <View
              style={[
                styles.completenessFill,
                {
                  width: `${completeness}%`,
                  backgroundColor: isDark ? '#C084FC' : '#7C3AED',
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
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.7)',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
            },
          ]}
        >
          <Ionicons name="calendar-outline" size={13} color={isDark ? '#C4BEDB' : '#4A4658'} />
          <Text style={[styles.metricPillText, { color: isDark ? '#C4BEDB' : '#4A4658' }]}>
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
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.7)',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons name="apps-outline" size={13} color={isDark ? '#C084FC' : '#7C3AED'} />
          <Text style={[styles.metricPillText, { color: isDark ? '#FFFFFF' : '#1A1726', fontWeight: '700' }]}>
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
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.7)',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons name="hardware-chip-outline" size={13} color="#06B6D4" />
          <Text style={[styles.metricPillText, { color: isDark ? '#FFFFFF' : '#1A1726', fontWeight: '700' }]}>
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
            backgroundColor: isDark ? 'rgba(124, 58, 237, 0.15)' : 'rgba(255, 255, 255, 0.85)',
            borderColor: isDark ? 'rgba(192, 132, 252, 0.28)' : 'rgba(124, 58, 237, 0.2)',
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <View style={styles.planChipTopRow}>
          <View style={styles.planBadgeLeft}>
            <View
              style={[
                styles.diamondCircle,
                { backgroundColor: isDark ? 'rgba(168, 85, 247, 0.22)' : '#F3E8FF' },
              ]}
            >
              <Ionicons name="diamond" size={14} color={isDark ? '#C084FC' : '#7C3AED'} />
            </View>
            <View>
              <Text style={[styles.planTitleSmall, { color: isDark ? '#C4BEDB' : '#4A4658' }]}>
                ACTIVE PLAN
              </Text>
              <Text style={[styles.planTitleName, { color: isDark ? '#FFFFFF' : '#1A1726' }]}>
                {isActive && planLabel && planLabel.toLowerCase() !== 'free'
                  ? (/^(gap|getaipilot)/i.test(planLabel) ? planLabel : `GAP ${planLabel}`)
                  : 'GAP Free'}
              </Text>
            </View>
          </View>

          <View style={styles.planBadgeRight}>
            <Text style={[styles.planRenewalText, { color: isDark ? '#C4BEDB' : '#4A4658' }]}>
              {isActive && planLabel && planLabel.toLowerCase() !== 'free' ? renewalDateText : 'Upgrade to Pro'}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={isDark ? '#C084FC' : '#7C3AED'} />
          </View>
        </View>

        {/* Mini Usage Meter */}
        <View style={styles.meterContainer}>
          <View style={styles.meterHeader}>
            <Text style={[styles.meterLabel, { color: isDark ? '#C4BEDB' : '#4A4658' }]}>
              Monthly AI Quota
            </Text>
            <Text style={[styles.meterValue, { color: isDark ? '#C084FC' : '#7C3AED' }]}>
              {quotaPercent}% used
            </Text>
          </View>
          <View
            style={[
              styles.meterTrack,
              { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#EDE9FE' },
            ]}
          >
            <View
              style={[
                styles.meterFill,
                {
                  width: `${Math.min(100, Math.max(0, quotaPercent))}%`,
                  backgroundColor: isDark ? '#C084FC' : '#7C3AED',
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
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: HOME_SPACING.md,
    marginBottom: HOME_SPACING.md,
    overflow: 'hidden',
    position: 'relative',
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 20,
    elevation: 4,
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
  topBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heroPillTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
  },
  heroPillTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  floatingMascotWrapper: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotImage: {
    width: 42,
    height: 42,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrapper: {
    position: 'relative',
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 63,
    height: 63,
    borderRadius: 31.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 63,
    height: 63,
    borderRadius: 31.5,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  nameActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  userName: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
    flex: 1,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  userEmail: {
    fontSize: 13,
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
    borderWidth: 1,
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
    borderWidth: 1,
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
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  completenessFill: {
    height: '100%',
    borderRadius: 3,
  },
  metricsPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  metricPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
  },
  metricPillText: {
    fontSize: 11.5,
    letterSpacing: -0.1,
  },
  planChipWrapper: {
    marginTop: 14,
    borderRadius: HOME_RADIUS.medium,
    borderWidth: 1,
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
