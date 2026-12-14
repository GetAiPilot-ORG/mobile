import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BiometricSettings } from '../../../lib/biometrics';
import { DeviceSessionsSkeleton } from '../../../components/skeletonScreen';
import {
  AccountCard,
  SectionHeading,
  getAccountPalette,
} from './AccountUIComponents';
import { HOME_RADIUS } from '@/theme';

export interface DeviceSession {
  sessionId: string;
  platform: 'ios' | 'android' | 'web';
  deviceName: string;
  deviceType: 'phone' | 'tablet' | 'desktop' | 'tv' | 'unknown' | null;
  osVersion: string | null;
  appVersion: string | null;
  signedInAt: string;
  lastSeenAt: string;
  isOnline: boolean;
  isCurrent: boolean;
}

interface SecurityTabProps {
  biometricSettings: BiometricSettings;
  isUpdatingBiometrics: boolean;
  onToggleBiometric: (val: boolean) => void;
  onChangeTimeout: (minutes: number) => void;
  deviceSessions: DeviceSession[];
  activeDeviceCount: number;
  isLoadingDevices: boolean;
  isRefreshingDevices: boolean;
  onRefreshDevices: () => void;
  onSignOutOtherDevice: (device: DeviceSession) => void;
  signingOutDeviceId: string | null;
  onPasswordReset: () => void;
  isDark: boolean;
}

export const SecurityTab: React.FC<SecurityTabProps> = ({
  biometricSettings,
  isUpdatingBiometrics,
  onToggleBiometric,
  onChangeTimeout,
  deviceSessions,
  activeDeviceCount,
  isLoadingDevices,
  isRefreshingDevices,
  onRefreshDevices,
  onSignOutOtherDevice,
  signingOutDeviceId,
  onPasswordReset,
  isDark,
}) => {
  const palette = getAccountPalette(isDark);

  const formatLastSeen = (device: DeviceSession) => {
    if (device.isCurrent) return 'Active now';
    const d = new Date(device.lastSeenAt);
    if (isNaN(d.getTime())) return 'Recently active';
    return `Active ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
  };

  const getDeviceIcon = (device: DeviceSession): keyof typeof Ionicons.glyphMap => {
    if (device.platform === 'web') return 'globe-outline';
    if (device.deviceType === 'tablet') return 'tablet-portrait-outline';
    if (device.deviceType === 'desktop') return 'desktop-outline';
    return 'phone-portrait-outline';
  };

  return (
    <View style={styles.container}>
      {/* 1. App Lock & Biometrics */}
      <SectionHeading
        title="App Lock & Authentication"
        isDark={isDark}
        rightAction={
          <View
            style={[
              styles.hardwareBadge,
              {
                backgroundColor: palette.primaryLight,
                borderWidth: 1,
                borderColor: palette.border,
              },
            ]}
          >
            <Ionicons
              name={biometricSettings.hasHardware ? 'shield-checkmark' : 'lock-closed-outline'}
              size={11}
              color={biometricSettings.hasHardware ? palette.textPrimary : palette.textSecondary}
            />
            <Text
              style={[
                styles.hardwareBadgeText,
                {
                  color: biometricSettings.hasHardware ? palette.textPrimary : palette.textSecondary,
                },
              ]}
            >
              {biometricSettings.hasHardware
                ? `${biometricSettings.biometricLabel} Ready`
                : 'Passcode Mode'}
            </Text>
          </View>
        }
      />
      <AccountCard isDark={isDark} noPadding>
        {/* Toggle Row */}
        <View
          style={[
            styles.switchRow,
            !biometricSettings.enabled && { borderBottomWidth: 0 },
            { borderBottomColor: palette.divider },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              { backgroundColor: palette.primaryLight, borderWidth: 1, borderColor: palette.border },
            ]}
          >
            <Ionicons
              name={
                biometricSettings.biometricType === 'FACE_ID'
                  ? 'scan-outline'
                  : biometricSettings.biometricType === 'TOUCH_ID' ||
                    biometricSettings.biometricType === 'FINGERPRINT'
                    ? 'finger-print-outline'
                    : 'lock-closed-outline'
              }
              size={18}
              color={palette.textPrimary}
            />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
              {biometricSettings.biometricLabel} Lock
            </Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              Require biometric scan or passcode to access app
            </Text>
          </View>
          <Switch
            value={biometricSettings.enabled}
            onValueChange={onToggleBiometric}
            disabled={isUpdatingBiometrics}
            trackColor={{
              false: isDark ? '#26262A' : '#E5E7EB',
              true: palette.primary,
            }}
            thumbColor={isDark && biometricSettings.enabled ? '#000000' : '#FFFFFF'}
          />
        </View>

        {/* Timeout Selector */}
        {biometricSettings.enabled && (
          <View style={styles.timeoutSection}>
            <Text style={[styles.timeoutTitle, { color: palette.textPrimary }]}>
              Require {biometricSettings.biometricLabel}
            </Text>
            <Text style={[styles.timeoutSubtitle, { color: palette.textSecondary }]}>
              Lock after app is minimized for:
            </Text>
            <View
              style={[
                styles.timeoutSegment,
                { backgroundColor: palette.primaryLight, borderWidth: 1, borderColor: palette.border },
              ]}
            >
              {[
                { label: 'Immediately', val: 0 },
                { label: '1 min', val: 1 },
                { label: '5 min', val: 5 },
                { label: '15 min', val: 15 },
              ].map((opt) => {
                const isSelected = biometricSettings.timeoutMinutes === opt.val;
                return (
                  <Pressable
                    key={opt.val}
                    cssInterop={false}
                    onPress={() => onChangeTimeout(opt.val)}
                    style={({ pressed }) => [
                      styles.timeoutBtn,
                      isSelected && [
                        styles.timeoutBtnActive,
                        {
                          backgroundColor: isDark ? '#000000' : '#FFFFFF',
                          borderWidth: 1,
                          borderColor: palette.border,
                        },
                      ],
                      { opacity: pressed ? 0.75 : 1 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.timeoutBtnText,
                        {
                          color: isSelected
                            ? palette.textPrimary
                            : palette.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </AccountCard>

      {/* 2. Logged-in Devices */}
      <SectionHeading
        title="Logged-In Devices"
        isDark={isDark}
        rightAction={
          <Pressable
            cssInterop={false}
            onPress={onRefreshDevices}
            disabled={isRefreshingDevices}
            hitSlop={8}
            style={({ pressed }) => [
              styles.refreshActionBtn,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            {isRefreshingDevices ? (
              <ActivityIndicator size="small" color={palette.primary} />
            ) : (
              <>
                <Ionicons name="refresh" size={13} color={palette.primary} />
                <Text style={[styles.refreshText, { color: palette.primary }]}>
                  Refresh
                </Text>
              </>
            )}
          </Pressable>
        }
      />
      <AccountCard isDark={isDark} noPadding>
        {/* Device Summary Header */}
        <View
          style={[
            styles.deviceSummaryRow,
            { borderBottomColor: palette.divider, borderBottomWidth: StyleSheet.hairlineWidth },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              { backgroundColor: palette.primaryLight, borderWidth: 1, borderColor: palette.border },
            ]}
          >
            <Ionicons name="phone-portrait-outline" size={17} color={palette.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
              {activeDeviceCount} Active {activeDeviceCount === 1 ? 'Device' : 'Devices'}
            </Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              Manage active sessions signed into your account
            </Text>
          </View>
        </View>

        {/* Device List Items */}
        {isLoadingDevices ? (
          <DeviceSessionsSkeleton />
        ) : deviceSessions.length > 0 ? (
          deviceSessions.map((device, index) => {
            const isLast = index === deviceSessions.length - 1;
            const isSigningOut = signingOutDeviceId === device.sessionId;

            return (
              <View
                key={device.sessionId}
                style={[
                  styles.deviceRow,
                  !isLast && { borderBottomColor: palette.divider, borderBottomWidth: StyleSheet.hairlineWidth },
                ]}
              >
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: palette.primaryLight,
                      borderWidth: 1,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={getDeviceIcon(device)}
                    size={17}
                    color={device.isCurrent ? palette.textPrimary : palette.textSecondary}
                  />
                </View>

                <View style={{ flex: 1, gap: 1 }}>
                  <Text
                    style={[styles.deviceNameText, { color: palette.textPrimary }]}
                    numberOfLines={1}
                  >
                    {device.deviceName}
                  </Text>
                  <Text
                    style={[styles.deviceMetaText, { color: palette.textSecondary }]}
                    numberOfLines={1}
                  >
                    {[
                      device.platform.toUpperCase(),
                      device.osVersion,
                      device.isOnline ? 'Online' : 'Offline',
                      formatLastSeen(device),
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                </View>

                {device.isCurrent ? (
                  <View style={[styles.currentDevicePill, { backgroundColor: palette.primaryLight, borderWidth: 1, borderColor: palette.border }]}>
                    <Text style={[styles.currentDeviceText, { color: palette.textPrimary }]}>This device</Text>
                  </View>
                ) : (
                  <Pressable
                    cssInterop={false}
                    onPress={() => onSignOutOtherDevice(device)}
                    disabled={isSigningOut}
                    style={({ pressed }) => [
                      styles.signOutDeviceBtn,
                      {
                        backgroundColor: palette.primaryLight,
                        borderWidth: 1,
                        borderColor: palette.border,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    {isSigningOut ? (
                      <ActivityIndicator size="small" color={palette.textPrimary} />
                    ) : (
                      <Text style={[styles.signOutDeviceText, { color: palette.textPrimary }]}>Sign out</Text>
                    )}
                  </Pressable>
                )}
              </View>
            );
          })
        ) : (
          <View style={styles.emptyDeviceBox}>
            <Text style={[styles.emptyDeviceText, { color: palette.textSecondary }]}>
              No active device sessions found.
            </Text>
          </View>
        )}
      </AccountCard>

      {/* 3. Authentication & Password */}
      <SectionHeading title="Authentication & Password" isDark={isDark} />
      <AccountCard isDark={isDark} noPadding>
        <View
          style={[
            styles.actionRow,
            { borderBottomColor: palette.divider, borderBottomWidth: StyleSheet.hairlineWidth },
          ]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Password</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              Send a secure password reset link to your email
            </Text>
          </View>
          <Pressable
            cssInterop={false}
            onPress={onPasswordReset}
            style={({ pressed }) => [
              styles.resetBtn,
              {
                backgroundColor: palette.primaryLight,
                borderWidth: 1,
                borderColor: palette.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={[styles.resetBtnText, { color: palette.textPrimary }]}>Reset</Text>
          </Pressable>
        </View>

        <View style={styles.actionRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
              Two-Factor Authentication
            </Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              Enforce OTP / Magic link verification on sign-in
            </Text>
          </View>
          <View style={[styles.activePill, { backgroundColor: palette.primaryLight, borderWidth: 1, borderColor: palette.border }]}>
            <Text style={[styles.activePillText, { color: palette.textPrimary }]}>Active</Text>
          </View>
        </View>
      </AccountCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 0,
  },
  hardwareBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: HOME_RADIUS.pill,
  },
  hardwareBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  rowSubtitle: {
    fontSize: 12,
    fontWeight: '400',
  },
  timeoutSection: {
    padding: 16,
    gap: 6,
  },
  timeoutTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  timeoutSubtitle: {
    fontSize: 11.5,
  },
  timeoutSegment: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: HOME_RADIUS.sm,
    marginTop: 4,
    gap: 4,
  },
  timeoutBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: HOME_RADIUS.button,
  },
  timeoutBtnActive: {},
  timeoutBtnText: {
    fontSize: 11.5,
  },
  refreshActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deviceSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  deviceNameText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  deviceMetaText: {
    fontSize: 11.5,
  },
  currentDevicePill: {
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: HOME_RADIUS.pill,
  },
  currentDeviceText: {
    color: '#16A34A',
    fontSize: 10.5,
    fontWeight: '700',
  },
  signOutDeviceBtn: {
    borderWidth: 0,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: HOME_RADIUS.button,
  },
  signOutDeviceText: {
    color: '#E5484D',
    fontSize: 11,
    fontWeight: '600',
  },
  emptyDeviceBox: {
    padding: 20,
    alignItems: 'center',
  },
  emptyDeviceText: {
    fontSize: 12.5,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    borderBottomWidth: 0,
  },
  resetBtn: {
    borderWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  activePill: {
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: HOME_RADIUS.pill,
  },
  activePillText: {
    color: '#16A34A',
    fontSize: 10.5,
    fontWeight: '700',
  },
});

