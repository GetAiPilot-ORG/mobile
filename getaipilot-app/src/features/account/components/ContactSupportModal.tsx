import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getAccountPalette, safeHaptic } from './AccountUIComponents';

export interface ContactSupportModalProps {
  visible: boolean;
  onClose: () => void;
  isDark: boolean;
  onShowToast: (msg: string) => void;
}

export const ContactSupportModal: React.FC<ContactSupportModalProps> = ({
  visible,
  onClose,
  isDark,
  onShowToast,
}) => {
  const palette = getAccountPalette(isDark);

  const SUPPORT_PHONE = '7777891004';
  const SUPPORT_PHONE_DISPLAY = '+91 77778 91004';
  const SUPPORT_EMAIL = 'support@getaipilot.in';

  // Minimal accordion state: 'phone' | 'email' | null
  const [expanded, setExpanded] = useState<'phone' | 'email' | null>('phone');

  const toggleAccordion = (type: 'phone' | 'email') => {
    safeHaptic.selection();
    setExpanded((prev) => (prev === type ? null : type));
  };

  const handleCall = async () => {
    safeHaptic.impact();
    try {
      await Linking.openURL(`tel:${SUPPORT_PHONE}`);
    } catch {
      onShowToast(`Calling ${SUPPORT_PHONE_DISPLAY}...`);
    }
  };

  const handleWhatsApp = async () => {
    safeHaptic.impact();
    const url = `https://wa.me/91${SUPPORT_PHONE}?text=${encodeURIComponent(
      'Hello GetAiPilot Support, I need assistance.'
    )}`;
    try {
      await Linking.openURL(url);
    } catch {
      onShowToast('Could not open WhatsApp');
    }
  };

  const handleEmail = async () => {
    safeHaptic.impact();
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      'GetAiPilot Support Inquiry'
    )}`;
    try {
      await Linking.openURL(mailto);
    } catch {
      onShowToast(`Emailing ${SUPPORT_EMAIL}...`);
    }
  };

  const handleCopy = async (text: string, label: string) => {
    safeHaptic.notification();
    await Clipboard.setStringAsync(text);
    onShowToast(`${label} copied`);
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheetContainer,
            {
              backgroundColor: palette.card,
              borderColor: palette.border,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Minimal Drag Handle */}
          <View style={[styles.handleBar, { backgroundColor: palette.divider }]} />

          {/* Header */}
          <View style={styles.sheetHeaderRow}>
            <View>
              <Text style={[styles.sheetTitle, { color: palette.textPrimary }]}>
                Contact Support
              </Text>
              <Text style={[styles.sheetSubtitle, { color: palette.textSecondary }]}>
                Reach our team via direct phone or email
              </Text>
            </View>

            <Pressable
              cssInterop={false}
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close-circle" size={24} color={palette.textSecondary} />
            </Pressable>
          </View>

          {/* Minimal Accordion List */}
          <View style={styles.accordionContainer}>
            {/* ─── 1. PHONE ACCORDION ─── */}
            <View
              style={[
                styles.accordionItem,
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8F9FD',
                  borderColor: expanded === 'phone' ? (isDark ? 'rgba(16, 185, 129, 0.4)' : '#A7F3D0') : palette.border,
                },
              ]}
            >
              <Pressable
                cssInterop={false}
                style={styles.accordionHeader}
                onPress={() => toggleAccordion('phone')}
              >
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#D1FAE5' },
                    ]}
                  >
                    <Ionicons name="call" size={17} color="#10B981" />
                  </View>
                  <View>
                    <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>
                      Phone & WhatsApp
                    </Text>
                    <Text style={[styles.itemSubtitle, { color: palette.textSecondary }]}>
                      {SUPPORT_PHONE_DISPLAY}
                    </Text>
                  </View>
                </View>

                <Ionicons
                  name={expanded === 'phone' ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={palette.textSecondary}
                />
              </Pressable>

              {expanded === 'phone' && (
                <View style={[styles.accordionBody, { borderTopColor: palette.divider }]}>
                  <View style={styles.actionsRow}>
                    <Pressable
                      cssInterop={false}
                      onPress={handleCall}
                      style={({ pressed }) => [
                        styles.actionPill,
                        { backgroundColor: '#10B981', opacity: pressed ? 0.85 : 1 },
                      ]}
                    >
                      <Ionicons name="call" size={14} color="#FFFFFF" />
                      <Text style={styles.actionPillText}>Call</Text>
                    </Pressable>

                    <Pressable
                      cssInterop={false}
                      onPress={handleWhatsApp}
                      style={({ pressed }) => [
                        styles.actionPill,
                        { backgroundColor: '#22C55E', opacity: pressed ? 0.85 : 1 },
                      ]}
                    >
                      <Ionicons name="logo-whatsapp" size={14} color="#FFFFFF" />
                      <Text style={styles.actionPillText}>WhatsApp</Text>
                    </Pressable>

                    <Pressable
                      cssInterop={false}
                      onPress={() => handleCopy(SUPPORT_PHONE, 'Phone number')}
                      style={({ pressed }) => [
                        styles.iconActionBtn,
                        {
                          borderColor: palette.border,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                      accessibilityLabel="Copy phone number"
                    >
                      <Ionicons name="copy-outline" size={16} color={palette.textPrimary} />
                    </Pressable>
                  </View>
                </View>
              )}
            </View>

            {/* ─── 2. EMAIL ACCORDION ─── */}
            <View
              style={[
                styles.accordionItem,
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8F9FD',
                  borderColor: expanded === 'email' ? (isDark ? 'rgba(56, 189, 248, 0.4)' : '#BAE6FD') : palette.border,
                },
              ]}
            >
              <Pressable
                cssInterop={false}
                style={styles.accordionHeader}
                onPress={() => toggleAccordion('email')}
              >
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: isDark ? 'rgba(56, 189, 248, 0.16)' : '#E0F2FE' },
                    ]}
                  >
                    <Ionicons name="mail" size={17} color="#0284C7" />
                  </View>
                  <View>
                    <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>
                      Email Support
                    </Text>
                    <Text style={[styles.itemSubtitle, { color: palette.textSecondary }]}>
                      {SUPPORT_EMAIL}
                    </Text>
                  </View>
                </View>

                <Ionicons
                  name={expanded === 'email' ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={palette.textSecondary}
                />
              </Pressable>

              {expanded === 'email' && (
                <View style={[styles.accordionBody, { borderTopColor: palette.divider }]}>
                  <View style={styles.actionsRow}>
                    <Pressable
                      cssInterop={false}
                      onPress={handleEmail}
                      style={({ pressed }) => [
                        styles.actionPill,
                        {
                          flex: 1,
                          backgroundColor: isDark ? '#38BDF8' : '#0284C7',
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <Ionicons name="paper-plane" size={14} color="#FFFFFF" />
                      <Text style={styles.actionPillText}>Send Email</Text>
                    </Pressable>

                    <Pressable
                      cssInterop={false}
                      onPress={() => handleCopy(SUPPORT_EMAIL, 'Email address')}
                      style={({ pressed }) => [
                        styles.iconActionBtn,
                        {
                          borderColor: palette.border,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                      accessibilityLabel="Copy email address"
                    >
                      <Ionicons name="copy-outline" size={16} color={palette.textPrimary} />
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sheetSubtitle: {
    fontSize: 13,
    fontWeight: '400',
    marginTop: 2,
  },
  accordionContainer: {
    gap: 10,
  },
  accordionItem: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  itemSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  accordionBody: {
    borderTopWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionPill: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
