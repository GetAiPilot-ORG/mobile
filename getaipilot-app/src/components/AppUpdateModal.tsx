import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import {
  checkForAppUpdate,
  openPlayStore,
  dismissVersionUpdate,
  AppUpdateInfo,
} from '../services/appUpdateService';

export const AppUpdateModal: React.FC = () => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    // Only check on native mobile platforms
    if (Platform.OS === 'web') return;

    // Check with a slight delay so app launch and splash animations finish smoothly
    const timer = setTimeout(async () => {
      try {
        const info = await checkForAppUpdate();
        if (info.isUpdateAvailable) {
          setUpdateInfo(info);
          setVisible(true);
        }
      } catch {
        // Ignored
      }
    }, 3500);

    return () => clearTimeout(timer);
  }, []);

  if (!visible || !updateInfo) {
    return null;
  }

  const handleUpdate = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    openPlayStore();
  };

  const handleDismiss = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (updateInfo.latestVersion) {
      await dismissVersionUpdate(updateInfo.latestVersion);
    }
    setVisible(false);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleDismiss}
    >
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: colors.modalBackground,
              borderColor: colors.modalBorder,
            },
          ]}
        >
          {/* Top Icon Badge */}
          <View style={[styles.iconCircle, { backgroundColor: colors.infoSoft }]}>
            <Ionicons name="logo-google-playstore" size={32} color={colors.info} />
          </View>

          {/* Title & Subtitle */}
          <Text style={[styles.title, { color: colors.modalTitle }]}>
            New Version Available!
          </Text>
          <Text style={[styles.subtitle, { color: colors.modalDescription }]}>
            An updated version of GetAIPilot is ready on Google Play Store with performance improvements and bug fixes.
          </Text>

          {/* Version Comparison Pill */}
          <View style={[styles.versionPill, { backgroundColor: colors.surfaceSecondary }]}>
            <Text style={[styles.versionOld, { color: colors.textSecondary }]}>
              v{updateInfo.currentVersion}
            </Text>
            <Ionicons
              name="arrow-forward"
              size={14}
              color={colors.textTertiary}
              style={{ marginHorizontal: 8 }}
            />
            <Text style={[styles.versionNew, { color: colors.info }]}>
              v{updateInfo.latestVersion}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonRow}>
            {!updateInfo.isMandatory && (
              <Pressable
                style={[
                  styles.dismissBtn,
                  { backgroundColor: colors.buttonSecondary },
                ]}
                onPress={handleDismiss}
              >
                <Text style={[styles.dismissBtnText, { color: colors.buttonSecondaryForeground }]}>
                  Later
                </Text>
              </Pressable>
            )}

            <Pressable
              style={[styles.updateBtn, { backgroundColor: colors.buttonPrimary }]}
              onPress={handleUpdate}
            >
              <Ionicons name="cloud-download-outline" size={16} color={colors.buttonPrimaryForeground} style={{ marginRight: 6 }} />
              <Text style={[styles.updateBtnText, { color: colors.buttonPrimaryForeground }]}>Update Now</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  container: {
    width: '100%',
    maxWidth: 360,
    borderRadius: HOME_RADIUS.large,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,

  },
  containerDark: {
    backgroundColor: '#1E1A29',
    borderColor: '#312B43',
  },
  containerLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: 'rgba(10, 132, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  versionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: HOME_RADIUS.large,
    marginBottom: 20,
  },
  versionPillDark: {
    backgroundColor: '#2D283E',
  },
  versionPillLight: {
    backgroundColor: '#F1F5F9',
  },
  versionOld: {
    fontSize: 13,
    fontWeight: '500',
  },
  versionNew: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0A84FF',
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  dismissBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissBtnDark: {
    backgroundColor: '#2D283E',
  },
  dismissBtnLight: {
    backgroundColor: '#F1F5F9',
  },
  dismissBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  updateBtn: {
    flex: 1.5,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: '#0A84FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

