import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Lock, X } from 'lucide-react-native';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

interface UpgradeSheetModalProps {
  visible: boolean;
  toolTitle?: string;
  onClose: () => void;
  onUpgrade: () => void;
}

/**
 * Bottom sheet modal shown when a Free-plan user taps a locked Pro tool.
 */
export const UpgradeSheetModal: React.FC<UpgradeSheetModalProps> = ({
  visible,
  toolTitle,
  onClose,
  onUpgrade,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.cardBorder,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.handleRow}>
            <View
              style={[styles.handle, { backgroundColor: colors.borderStrong }]}
            />
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close upgrade sheet"
              style={styles.closeBtn}
            >
              <X size={18} color={colors.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          <View
            style={[
              styles.iconCircle,
              { backgroundColor: colors.tools.badge.pro.bg },
            ]}
          >
            <Lock size={22} color={colors.tools.badge.pro.text} strokeWidth={2.2} />
          </View>

          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            maxFontSizeMultiplier={1.3}
          >
            {toolTitle ? `Unlock ${toolTitle}` : 'Upgrade to Pro'}
          </Text>
          <Text
            style={[styles.subtitle, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={1.3}
          >
            This Pro tool is included in paid plans. Upgrade your workspace to unlock advanced analytics and automation.
          </Text>

          <Pressable
            onPress={onUpgrade}
            accessibilityRole="button"
            accessibilityLabel="View Pro plans"
            style={({ pressed }) => [
              styles.upgradeBtn,
              {
                backgroundColor: colors.tools.chipActiveBg,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <Text
              style={[styles.upgradeBtnText, { color: colors.tools.chipActiveText }]}
              maxFontSizeMultiplier={1.3}
            >
              View Plans & Upgrade
            </Text>
          </Pressable>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Maybe later"
            style={styles.cancelBtn}
          >
            <Text
              style={[styles.cancelBtnText, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.3}
            >
              Maybe later
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: HOME_RADIUS.large,
    borderTopRightRadius: HOME_RADIUS.large,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    alignItems: 'center',
  },
  handleRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 16,
    minHeight: 32,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  closeBtn: {
    position: 'absolute',
    right: 0,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 22,
    paddingHorizontal: 8,
  },
  upgradeBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  upgradeBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  cancelBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
