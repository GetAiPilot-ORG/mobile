import React from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ACCOUNT_SPACING,
  AccountCard,
  SectionHeading,
  SettingsRow,
  getAccountPalette,
  safeHaptic,
} from './AccountUIComponents';
import { HOME_RADIUS } from '@/theme';

interface SettingsTabProps {
  soundEnabled: boolean;
  onToggleSound: (val: boolean) => void;
  hapticsEnabled: boolean;
  onToggleHaptics: (val: boolean) => void;
  themeMode: string;
  onSelectTheme: (mode: 'light' | 'dark' | 'system') => void;
  pushEnabled: boolean;
  onTogglePush: (val: boolean) => void;
  emailAlerts: boolean;
  onToggleEmailAlerts: (val: boolean) => void;
  biometricEnabled: boolean;
  onToggleBiometric: (val: boolean) => void;
  biometricLabel: string;
  isDark: boolean;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  soundEnabled,
  onToggleSound,
  hapticsEnabled,
  onToggleHaptics,
  themeMode,
  onSelectTheme,
  pushEnabled,
  onTogglePush,
  emailAlerts,
  onToggleEmailAlerts,
  biometricEnabled,
  onToggleBiometric,
  biometricLabel,
  isDark,
}) => {
  const palette = getAccountPalette(isDark);

  const switchTrackOff = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.14)';

  return (
    <View style={styles.container}>
      {/* 1. Sound & Audio Feedback */}
      <SectionHeading title="Sound & Audio Feedback" isDark={isDark} />
      <AccountCard isDark={isDark} noPadding>
        <SettingsRow
          icon="volume-medium-outline"
          iconBg={palette.primaryLight}
          iconColor={palette.textPrimary}
          title="Button & UI Sounds"
          subtitle="Synthesized audio cues on taps and actions"
          isDark={isDark}
          reserveBubbleSpace
          rightControl={
            <Switch
              value={soundEnabled}
              onValueChange={onToggleSound}
              trackColor={{ false: switchTrackOff, true: palette.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />

        <SettingsRow
          icon="radio-outline"
          iconBg={palette.primaryLight}
          iconColor={palette.textPrimary}
          title="Haptic Vibrations"
          subtitle="Tactile motor feedback on taps and card scrolls"
          isDark={isDark}
          isLast
          reserveBubbleSpace
          rightControl={
            <Switch
              value={hapticsEnabled}
              onValueChange={onToggleHaptics}
              trackColor={{ false: switchTrackOff, true: palette.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />
      </AccountCard>

      {/* 2. Appearance & Theme */}
      <SectionHeading title="Appearance & Theme" isDark={isDark} />
      <AccountCard isDark={isDark}>
        <View style={styles.themeSelectorRow}>
          {[
            { id: 'light', label: 'Light', icon: 'sunny-outline' as const },
            { id: 'dark', label: 'Dark', icon: 'moon-outline' as const },
            { id: 'system', label: 'System', icon: 'phone-portrait-outline' as const },
          ].map((item) => {
            const isSelected = themeMode === item.id;
            return (
              <Pressable
                key={item.id}
                cssInterop={false}
                onPress={() => {
                  safeHaptic.impact();
                  onSelectTheme(item.id as 'light' | 'dark' | 'system');
                }}
                accessibilityRole="button"
                accessibilityLabel={`${item.label} theme`}
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.themePill,
                  {
                    backgroundColor: isSelected ? palette.accentSoft : palette.primaryLight,
                    borderWidth: 1,
                    borderColor: isSelected ? palette.accent : palette.border,
                  },
                  pressed && { opacity: 0.78, transform: [{ scale: 0.98 }] },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={15}
                  color={isSelected ? palette.accent : palette.textSecondary}
                />
                <Text
                  style={[
                    styles.themePillText,
                    {
                      color: isSelected ? palette.textPrimary : palette.textSecondary,
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </AccountCard>

      {/* 3. Application Preferences */}
      <SectionHeading title="Application Preferences" isDark={isDark} />
      <AccountCard isDark={isDark} noPadding>
        <SettingsRow
          icon="notifications-outline"
          iconBg={palette.primaryLight}
          iconColor={palette.textPrimary}
          title="Push Notifications"
          subtitle="Receive instant alerts on campaigns, bots, and events"
          isDark={isDark}
          reserveBubbleSpace
          rightControl={
            <Switch
              value={pushEnabled}
              onValueChange={onTogglePush}
              trackColor={{ false: switchTrackOff, true: palette.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />

        <SettingsRow
          icon="mail-outline"
          iconBg={palette.primaryLight}
          iconColor={palette.textPrimary}
          title="Email Digests"
          subtitle="Weekly summary of automation performance and metrics"
          isDark={isDark}
          reserveBubbleSpace
          rightControl={
            <Switch
              value={emailAlerts}
              onValueChange={onToggleEmailAlerts}
              trackColor={{ false: switchTrackOff, true: palette.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />

        <SettingsRow
          icon="finger-print-outline"
          iconBg={palette.primaryLight}
          iconColor={palette.textPrimary}
          title={`${biometricLabel} Lock`}
          subtitle="Lock app whenever minimized or closed"
          isDark={isDark}
          isLast
          reserveBubbleSpace
          rightControl={
            <Switch
              value={biometricEnabled}
              onValueChange={onToggleBiometric}
              trackColor={{ false: switchTrackOff, true: palette.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />
      </AccountCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 0,
  },
  themeSelectorRow: {
    flexDirection: 'row',
    gap: ACCOUNT_SPACING.s8,
  },
  themePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    paddingVertical: ACCOUNT_SPACING.s8,
    borderRadius: HOME_RADIUS.card,
  },
  themePillText: {
    fontSize: 12.5,
  },
});
