import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ACCOUNT_SPACING,
  getAccountPalette,
  safeHaptic,
  useAccountLayout,
} from './AccountUIComponents';
import { HOME_RADIUS } from '@/theme';

export interface ProfileHeaderProps {
  displayName: string;
  email: string;
  initials: string;
  avatarUrl?: string | null;
  memberSince?: string;
  connectedAppsCount?: number;
  deviceCount?: number;
  isDark: boolean;
  isUploadingAvatar?: boolean;
  onEditAvatar?: () => void;
  onEditProfile?: () => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  displayName,
  email,
  initials,
  avatarUrl,
  memberSince = 'Oct 2024',
  connectedAppsCount = 5,
  deviceCount = 1,
  isDark,
  isUploadingAvatar = false,
  onEditAvatar,
  onEditProfile,
}) => {
  const palette = getAccountPalette(isDark);
  const { avatarSize } = useAccountLayout();
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [avatarUrl]);

  const appsLabel = `${connectedAppsCount} ${connectedAppsCount === 1 ? 'app' : 'apps'}`;
  const devicesLabel = `${deviceCount} ${deviceCount === 1 ? 'device' : 'devices'}`;

  return (
    <View style={styles.profileSection}>
      <View style={styles.topRow}>
        {/* Avatar with subtle ring + camera badge */}
        <Pressable
          cssInterop={false}
          onPress={() => {
            safeHaptic.impact();
            onEditAvatar?.();
          }}
          accessibilityRole="button"
          accessibilityLabel="Change profile picture"
          style={({ pressed }) => [
            styles.avatarWrapper,
            { width: avatarSize, height: avatarSize },
            pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? ['rgba(196, 181, 253, 0.35)', 'rgba(255, 255, 255, 0.12)']
                : ['rgba(108, 85, 197, 0.30)', 'rgba(15, 23, 42, 0.10)']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.gradientRing, { width: avatarSize, height: avatarSize }]}
          >
            <View
              style={[
                styles.avatarInner,
                {
                  width: avatarSize - 4,
                  height: avatarSize - 4,
                  backgroundColor: palette.primaryLight,
                },
              ]}
            >
              {isUploadingAvatar ? (
                <ActivityIndicator size="small" color={palette.accent} />
              ) : avatarUrl && !imageError ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={[
                    styles.avatarImage,
                    { width: avatarSize - 4, height: avatarSize - 4 },
                  ]}
                  resizeMode="cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <Text style={[styles.avatarText, { color: palette.textPrimary }]}>
                  {initials}
                </Text>
              )}
            </View>
          </LinearGradient>

          <View
            style={[
              styles.cameraBadge,
              {
                backgroundColor: palette.accent,
                borderColor: palette.card,
              },
            ]}
          >
            <Ionicons name="camera-outline" size={11} color={palette.accentForeground} />
          </View>
        </Pressable>

        {/* User Info Column */}
        <View style={styles.infoCol}>
          <View style={styles.nameActionRow}>
            <Text
              style={[styles.userName, { color: palette.textPrimary }]}
              numberOfLines={1}
            >
              {displayName}
            </Text>

            <Pressable
              cssInterop={false}
              onPress={() => {
                safeHaptic.impact();
                onEditProfile?.();
              }}
              accessibilityRole="button"
              accessibilityLabel="Edit profile details"
              style={({ pressed }) => [
                styles.editBtn,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: isDark
                    ? 'rgba(196, 181, 253, 0.32)'
                    : 'rgba(108, 85, 197, 0.25)',
                },
                pressed && { opacity: 0.78, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Ionicons name="create-outline" size={12} color={palette.accent} />
              <Text style={[styles.editBtnText, { color: palette.accent }]}>
                Edit
              </Text>
            </Pressable>
          </View>

          <Text
            style={[styles.userEmail, { color: palette.textSecondary }]}
            numberOfLines={1}
          >
            {email}
          </Text>

          <View style={styles.metaRow}>
            <View
              style={[
                styles.verifiedBadge,
                {
                  backgroundColor: palette.primaryLight,
                  borderColor: palette.border,
                },
              ]}
            >
              <Ionicons name="checkmark-circle-outline" size={12} color={palette.success} />
              <Text style={[styles.verifiedText, { color: palette.textPrimary }]}>
                Verified
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Single muted metadata row replacing 3 stat chips */}
      <Text
        style={[styles.memberMetaLine, { color: palette.textSecondary }]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        Member since {memberSince} · {appsLabel} · {devicesLabel}
      </Text>
    </View>
  );
};

export interface PlanCardProps {
  isActive: boolean;
  planLabel: string;
  quotaPercent: number;
  renewalDateText: string;
  isDark: boolean;
  onPressPlan?: () => void;
}

export const PlanCard: React.FC<PlanCardProps> = ({
  isActive,
  planLabel,
  quotaPercent,
  renewalDateText,
  isDark,
  onPressPlan,
}) => {
  const palette = getAccountPalette(isDark);
  const clampedQuota = Math.min(100, Math.max(0, quotaPercent));

  const resolvedPlanName =
    isActive && planLabel && planLabel.toLowerCase() !== 'free'
      ? /^(gap|getaipilot)/i.test(planLabel)
        ? planLabel
        : `GAP ${planLabel}`
      : 'GAP Free';

  const resolvedRenewal =
    isActive && planLabel && planLabel.toLowerCase() !== 'free'
      ? renewalDateText
      : 'Upgrade to Pro';

  return (
    <Pressable
      cssInterop={false}
      onPress={() => {
        safeHaptic.impact();
        onPressPlan?.();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Active plan ${resolvedPlanName}. ${clampedQuota}% of quota used. ${resolvedRenewal}. Tap to manage.`}
      style={({ pressed }) => [
        styles.planCard,
        {
          backgroundColor: palette.primaryLight,
          borderColor: isDark
            ? 'rgba(196, 181, 253, 0.22)'
            : 'rgba(108, 85, 197, 0.16)',
        },
        pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
      ]}
    >
      <View style={styles.planTopRow}>
        <View style={styles.planBadgeLeft}>
          <View
            style={[
              styles.diamondCircle,
              {
                backgroundColor: palette.accentSoft,
                borderColor: isDark
                  ? 'rgba(196, 181, 253, 0.25)'
                  : 'rgba(108, 85, 197, 0.20)',
              },
            ]}
          >
            <Ionicons name="diamond-outline" size={15} color={palette.accent} />
          </View>
          <View>
            <Text style={[styles.planTitleSmall, { color: palette.textSecondary }]}>
              ACTIVE PLAN
            </Text>
            <Text style={[styles.planTitleName, { color: palette.textPrimary }]}>
              {resolvedPlanName}
            </Text>
          </View>
        </View>

        <View style={styles.planBadgeRight}>
          <Text style={[styles.planRenewalText, { color: palette.textSecondary }]}>
            {resolvedRenewal}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={palette.accent} />
        </View>
      </View>

      {/* Brand Purple Quota Meter */}
      <View style={styles.meterContainer}>
        <View style={styles.meterHeader}>
          <Text style={[styles.meterLabel, { color: palette.textSecondary }]}>
            Monthly AI Quota
          </Text>
          <Text style={[styles.meterValue, { color: palette.textPrimary }]}>
            {clampedQuota}% used
          </Text>
        </View>
        <View
          style={[
            styles.meterTrack,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.10)'
                : 'rgba(108, 85, 197, 0.12)',
            },
          ]}
        >
          <LinearGradient
            colors={isDark ? ['#8B5CF6', '#C4B5FD'] : ['#6C55C5', '#8B5CF6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.meterFill, { width: `${clampedQuota}%` }]}
          />
        </View>
      </View>
    </Pressable>
  );
};

export interface CompletionRowProps {
  completeness: number;
  missingPrompt: string | null;
  isDark: boolean;
  onPress?: () => void;
}

export const CompletionRow: React.FC<CompletionRowProps> = ({
  completeness,
  missingPrompt,
  isDark,
  onPress,
}) => {
  const palette = getAccountPalette(isDark);
  if (completeness >= 100) return null;

  const actionSubtext = missingPrompt || 'Add phone number';

  return (
    <Pressable
      cssInterop={false}
      onPress={() => {
        safeHaptic.impact();
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Complete your profile, ${completeness} percent. ${actionSubtext}.`}
      style={({ pressed }) => [
        styles.completionRow,
        {
          borderTopColor: palette.divider,
        },
        pressed && { opacity: 0.78, transform: [{ scale: 0.985 }] },
      ]}
    >
      <View style={styles.completionLeft}>
        <View style={styles.completionTitleLine}>
          <Ionicons name="sparkles-outline" size={14} color={palette.accent} />
          <Text style={[styles.completionTitle, { color: palette.textPrimary }]} numberOfLines={1}>
            Complete your profile · {completeness}%
          </Text>
        </View>

        <View
          style={[
            styles.completionTrack,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.10)'
                : 'rgba(15, 23, 42, 0.08)',
            },
          ]}
        >
          <View
            style={[
              styles.completionFill,
              {
                width: `${completeness}%`,
                backgroundColor: palette.accent,
              },
            ]}
          />
        </View>

        <Text style={[styles.completionSubtext, { color: palette.accent }]} numberOfLines={1}>
          {actionSubtext}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={16} color={palette.textSecondary} />
    </Pressable>
  );
};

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
  quotaPercent?: number;
  renewalDateText?: string;
  memberSince?: string;
  connectedAppsCount?: number;
  deviceCount?: number;
  isDark: boolean;
  isUploadingAvatar?: boolean;
  onEditAvatar?: () => void;
  onEditProfile?: () => void;
  onPressCompleteProfile?: () => void;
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
  isActive,
  planLabel,
  quotaPercent = 68,
  renewalDateText = 'Renews today',
  memberSince = 'Oct 2024',
  connectedAppsCount = 5,
  deviceCount = 1,
  isDark,
  isUploadingAvatar = false,
  onEditAvatar,
  onEditProfile,
  onPressCompleteProfile,
  onPressPlan,
}) => {
  const palette = getAccountPalette(isDark);

  const cleanDisplayName = useMemo(() => {
    if (!displayName) return email ? email.split('@')[0] : 'GetAiPilot User';
    const trimmed = displayName.trim().replace(/[\s.,_-]+$/, '').trim();
    return trimmed || (email ? email.split('@')[0] : 'GetAiPilot User');
  }, [displayName, email]);

  const { completeness, missingPrompt } = useMemo(() => {
    let score = 40;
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

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
        },
        !isDark && {
          shadowColor: '#0F172A',
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        },
      ]}
    >
      <ProfileHeader
        displayName={cleanDisplayName}
        email={email || phone || 'GetAiPilot User'}
        initials={initials}
        avatarUrl={avatarUrl}
        memberSince={memberSince}
        connectedAppsCount={connectedAppsCount}
        deviceCount={deviceCount}
        isDark={isDark}
        isUploadingAvatar={isUploadingAvatar}
        onEditAvatar={onEditAvatar}
        onEditProfile={onEditProfile}
      />

      <PlanCard
        isActive={isActive}
        planLabel={planLabel}
        quotaPercent={quotaPercent}
        renewalDateText={renewalDateText}
        isDark={isDark}
        onPressPlan={onPressPlan}
      />

      <CompletionRow
        completeness={completeness}
        missingPrompt={missingPrompt}
        isDark={isDark}
        onPress={onPressCompleteProfile || onEditProfile}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: ACCOUNT_SPACING.s16,
    marginBottom: ACCOUNT_SPACING.s12,
    gap: ACCOUNT_SPACING.s12,
  },
  profileSection: {
    gap: ACCOUNT_SPACING.s8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ACCOUNT_SPACING.s12,
  },
  avatarWrapper: {
    position: 'relative',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientRing: {
    width: 56,
    height: 56,
    borderRadius: HOME_RADIUS.pill,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 52,
    height: 52,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 52,
    height: 52,
    borderRadius: HOME_RADIUS.pill,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 20,
    height: 20,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nameActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ACCOUNT_SPACING.s8,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    flex: 1,
    minWidth: 0,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ACCOUNT_SPACING.s4,
    paddingHorizontal: ACCOUNT_SPACING.s12,
    paddingVertical: ACCOUNT_SPACING.s4,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
    flexShrink: 0,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  userEmail: {
    fontSize: 13,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: ACCOUNT_SPACING.s4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ACCOUNT_SPACING.s4,
    paddingHorizontal: ACCOUNT_SPACING.s8,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '600',
  },
  memberMetaLine: {
    fontSize: 12,
    fontWeight: '500',
  },
  planCard: {
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    padding: ACCOUNT_SPACING.s12,
    gap: ACCOUNT_SPACING.s8,
  },
  planTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ACCOUNT_SPACING.s8,
  },
  planBadgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ACCOUNT_SPACING.s8,
    minWidth: 0,
    flexShrink: 1,
  },
  diamondCircle: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planTitleSmall: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  planTitleName: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  planBadgeRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ACCOUNT_SPACING.s4,
  },
  planRenewalText: {
    fontSize: 12,
    fontWeight: '500',
  },
  meterContainer: {
    gap: ACCOUNT_SPACING.s4,
  },
  meterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meterLabel: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  meterValue: {
    fontSize: 11.5,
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
  completionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ACCOUNT_SPACING.s12,
    paddingTop: ACCOUNT_SPACING.s12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  completionLeft: {
    flex: 1,
    gap: ACCOUNT_SPACING.s4,
  },
  completionTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ACCOUNT_SPACING.s4,
  },
  completionTitle: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  completionTrack: {
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  completionFill: {
    height: '100%',
    borderRadius: 1.5,
  },
  completionSubtext: {
    fontSize: 12,
    fontWeight: '600',
  },
});
