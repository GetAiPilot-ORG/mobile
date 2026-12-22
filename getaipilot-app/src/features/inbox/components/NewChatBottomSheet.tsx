import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  Cancel01Icon,
  Search01Icon,
  UserIcon,
  WhatsappIcon,
  TelegramIcon,
  InstagramIcon,
  ArrowRight01Icon,
  Add01Icon,
} from '@/constants/icons';
import * as Haptics from '@/utils/haptics';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { ContactItem, InboxChannel, MetaTemplate } from '../types';

interface NewChatBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  contacts: ContactItem[];
  isLoadingContacts?: boolean;
  onStartChat: (contact: ContactItem, channel: InboxChannel, initialMessage?: string) => void;
  templates?: MetaTemplate[];
}

export const NewChatBottomSheet: React.FC<NewChatBottomSheetProps> = ({
  visible,
  onClose,
  contacts,
  isLoadingContacts = false,
  onStartChat,
  templates = [],
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isCompact = width < 375;
  const contactListMaxHeight = Math.max(180, Math.round(height * 0.36));

  const [selectedChannel, setSelectedChannel] = useState<InboxChannel>('whatsapp');
  const [searchQuery, setSearchQuery] = useState('');
  const [customPhone, setCustomPhone] = useState('');

  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return contacts.slice(0, 30);
    const q = searchQuery.toLowerCase().trim();
    return contacts.filter((c) => {
      const name = (c.name || c.custom_name || '').toLowerCase();
      const phone = c.phone || c.wa_id || '';
      return name.includes(q) || phone.includes(q);
    });
  }, [contacts, searchQuery]);

  const handleSelectContact = (c: ContactItem) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch { }
    }
    onStartChat(c, selectedChannel);
  };

  const handleStartCustomPhone = () => {
    const clean = customPhone.replace(/[^\d+]/g, '');
    if (!clean) return;
    const fakeContact: ContactItem = {
      id: `custom_${Date.now()}`,
      name: `+${clean.replace(/^\+/, '')}`,
      phone: clean.replace(/^\+/, ''),
    };
    onStartChat(fakeContact, selectedChannel);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

          <View
            style={[
              styles.sheetContainer,
              {
                backgroundColor: colors.card,
                paddingHorizontal: isCompact ? 14 : 18,
                paddingBottom: Math.max(insets.bottom + 14, 24),
                borderTopWidth: isDark ? 0 : 1,
                borderTopColor: 'rgba(0, 0, 0, 0.08)',
              },
            ]}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
                <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                  Start New Chat
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={2}>
                  Select a channel and contact to start a live conversation
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                hitSlop={8}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="Close new chat sheet"
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={20}
                  color={colors.textSecondary}
                  strokeWidth={2}
                />
              </Pressable>
            </View>

            {/* Channel Selection Chips */}
            <View style={[styles.channelRow, isCompact && { gap: 6 }]}>
              {[
                { id: 'whatsapp' as const, label: 'WhatsApp', icon: WhatsappIcon, color: '#16A34A', bg: 'rgba(34, 197, 94, 0.12)' },
                { id: 'telegram' as const, label: 'Telegram', icon: TelegramIcon, color: '#0284C7', bg: 'rgba(14, 165, 233, 0.12)' },
                { id: 'instagram' as const, label: 'InstaPilot', icon: InstagramIcon, color: '#DB2777', bg: 'rgba(236, 72, 153, 0.12)' },
              ].map((ch) => {
                const isSelected = selectedChannel === ch.id;
                return (
                  <Pressable
                    key={ch.id}
                    cssInterop={false}
                    onPress={() => setSelectedChannel(ch.id)}
                    style={[
                      styles.channelChip,
                      isCompact && { gap: 6 },
                      {
                        backgroundColor: isSelected ? ch.bg : isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)',
                        borderWidth: isDark ? 0 : 1,
                        borderColor: isSelected ? ch.color : colors.cardBorder,
                      },
                    ]}
                  >
                    <HugeiconsIcon
                      icon={ch.icon}
                      size={isCompact ? 14 : 15}
                      color={isSelected ? ch.color : colors.textSecondary}
                      strokeWidth={2}
                    />
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={[
                        styles.channelChipText,
                        isCompact && { fontSize: 11 },
                        {
                          color: isSelected ? ch.color : colors.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {ch.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Direct Number Input */}
            <View
              style={[
                styles.directInputRow,
                {
                  backgroundColor: colors.inputBackground,
                  borderWidth: isDark ? 0 : 1,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              <TextInput
                style={[styles.directInput, { color: colors.textPrimary }]}
                placeholder="Enter phone with country code..."
                placeholderTextColor={colors.textSecondary}
                value={customPhone}
                onChangeText={setCustomPhone}
                keyboardType="phone-pad"
              />
              {customPhone.length > 5 && (
                <Pressable
                  onPress={handleStartCustomPhone}
                  style={[
                    styles.directSubmitBtn,
                    { backgroundColor: colors.buttonPrimary },
                  ]}
                >
                  <Text style={[styles.directSubmitText, { color: colors.buttonPrimaryForeground }]}>Chat</Text>
                </Pressable>
              )}
            </View>

            {/* Contact Search Input */}
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.inputBackground,
                  borderWidth: isDark ? 0 : 1,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              <HugeiconsIcon
                icon={Search01Icon}
                size={16}
                color={colors.textSecondary}
                strokeWidth={2}
              />
              <TextInput
                style={[styles.searchInput, { color: colors.textPrimary }]}
                placeholder="Search workspace contacts by name or phone..."
                placeholderTextColor={colors.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {/* Contacts Scrollable List */}
            <ScrollView
              style={{ maxHeight: contactListMaxHeight }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {filteredContacts.length === 0 ? (
                <View style={styles.emptyContacts}>
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    No contacts found matching "{searchQuery}"
                  </Text>
                </View>
              ) : (
                filteredContacts.map((cnt) => (
                  <Pressable
                    key={cnt.id}
                    onPress={() => handleSelectContact(cnt)}
                    style={[
                      styles.contactRow,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.cardBorder,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.contactAvatar,
                        {
                          backgroundColor: isDark
                            ? 'rgba(112, 85, 232, 0.20)'
                            : '#EDE9FE',
                        },
                      ]}
                    >
                      <HugeiconsIcon
                        icon={UserIcon}
                        size={18}
                        color="#7055E8"
                        strokeWidth={2}
                      />
                    </View>

                    <View style={styles.contactInfo}>
                      <Text
                        style={[
                          styles.contactName,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {cnt.name || cnt.custom_name || 'Contact'}
                      </Text>
                      <Text
                        style={[
                          styles.contactPhone,
                          { color: colors.textSecondary },
                        ]}
                      >
                        +{cnt.phone || cnt.wa_id}
                      </Text>
                    </View>

                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={16}
                      color={colors.textSecondary}
                      strokeWidth={2}
                    />
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    borderTopLeftRadius: HOME_RADIUS.large,
    borderTopRightRadius: HOME_RADIUS.large,
    paddingTop: 18,
    maxHeight: '86%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  channelRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  channelChip: {
    flex: 1,
    minWidth: 0,
    height: 38,
    paddingHorizontal: 8,
    borderRadius: HOME_RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  channelChipText: {
    fontSize: 12,
    flexShrink: 1,
  },
  directInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 10,
  },
  directInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 12.5,
    padding: 0,
  },
  directSubmitBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    marginLeft: 6,
    flexShrink: 0,
  },
  directSubmitText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 12.5,
    padding: 0,
  },
  contactList: {
    maxHeight: 280,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    marginBottom: 8,
  },
  contactAvatar: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactInfo: {
    flex: 1,
    minWidth: 0,
  },
  contactName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  contactPhone: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyContacts: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12.5,
  },
});


