import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { telegramApi } from '../api/telegramApi';
import { TelegramTrackerBot } from '../types';
import { getColors, useTheme, HOME_RADIUS } from '@/theme';

type TrackerTab = 'connect' | 'links' | 'joins';

interface TrackerModalProps {
  visible: boolean;
  onClose: () => void;
  initialTab?: TrackerTab;
  chats?: any[];
  botsList?: any[];
}

export const TrackerModal: React.FC<TrackerModalProps> = ({
  visible,
  onClose,
  initialTab = 'links',
  chats = [],
  botsList = [],
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const isConnectMode = initialTab === 'connect';

  const [bots, setBots] = useState<TelegramTrackerBot[]>(botsList);
  const [selectedBotUsername, setSelectedBotUsername] = useState('');

  // Connect Bot state
  const [botTokenInput, setBotTokenInput] = useState('');
  const [botNameInput, setBotNameInput] = useState('');
  const [botUsernameInput, setBotUsernameInput] = useState('');
  const [connectingBot, setConnectingBot] = useState(false);

  // Create Join Link state
  const [linkTitleInput, setLinkTitleInput] = useState('');
  const [campaignSourceInput, setCampaignSourceInput] = useState('Direct Link');
  const [channelNameInput, setChannelNameInput] = useState('');
  const [channelDropdownOpen, setChannelDropdownOpen] = useState(false);
  const [creatingLink, setCreatingLink] = useState(false);

  const channelOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: { id: string; name: string; botUsername?: string }[] = [];

    (chats || []).forEach((m: any) => {
      const name = (m.channel_name || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      const matchedBot = bots.find(
        (b: any) =>
          (m.bot_id && b.id && String(m.bot_id) === String(b.id)) ||
          (m.bot_username && b.bot_username === m.bot_username)
      );
      list.push({
        id: String(m.id || m.channel_id || name),
        name,
        botUsername: m.bot_username || matchedBot?.bot_username,
      });
    });

    (bots || []).forEach((b: any) => {
      const name = (b.channel_name || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push({
        id: String(b.id || name),
        name,
        botUsername: b.bot_username,
      });
    });

    return list;
  }, [chats, bots]);

  useEffect(() => {
    if (!visible || isConnectMode) return;
    if (botsList.length > 0 && bots.length === 0) {
      setBots(botsList);
    }
    let mounted = true;
    telegramApi
      .getTrackerBots()
      .then((res: any) => {
        if (!mounted) return;
        const list = Array.isArray(res) ? res : res?.data || [];
        if (list.length > 0) {
          setBots(list);
          if (!selectedBotUsername) {
            setSelectedBotUsername(list[0].bot_username || '');
          }
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [visible, isConnectMode]);

  useEffect(() => {
    if (!visible || isConnectMode) return;
    if (!selectedBotUsername && bots.length > 0) {
      setSelectedBotUsername(bots[0].bot_username || '');
    }
    if (!channelNameInput && channelOptions.length > 0) {
      setChannelNameInput(channelOptions[0].name);
      if (channelOptions[0].botUsername) {
        setSelectedBotUsername(channelOptions[0].botUsername);
      }
    }
  }, [visible, isConnectMode, bots, channelOptions]);

  const handleConnectBot = async () => {
    if (!botTokenInput.trim()) {
      Alert.alert('Required', 'Please enter your Telegram Bot Token from @BotFather');
      return;
    }

    try {
      setConnectingBot(true);
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      await telegramApi.connectTrackerBot({
        botToken: botTokenInput.trim(),
        botName: botNameInput.trim() || 'Connected Tracker Bot',
        botUsername: botUsernameInput.trim() || 'tracker_bot',
      });

      setBotTokenInput('');
      setBotNameInput('');
      setBotUsernameInput('');
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert('Success', 'Bot connected to Join Tracker successfully!');
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to connect bot');
    } finally {
      setConnectingBot(false);
    }
  };

  const handleCreateLink = async () => {
    if (!linkTitleInput.trim()) {
      Alert.alert('Required', 'Please enter a name for this join link');
      return;
    }

    try {
      setCreatingLink(true);
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      await telegramApi.createTrackerLink({
        title: linkTitleInput.trim(),
        botUsername: selectedBotUsername || bots[0]?.bot_username || 'tracker_bot',
        channelName: channelNameInput.trim() || channelOptions[0]?.name || bots[0]?.channel_name || 'Channel',
        campaignSource: campaignSourceInput.trim() || 'Direct Link',
      });

      setLinkTitleInput('');
      setCampaignSourceInput('Direct Link');
      setChannelNameInput('');
      setChannelDropdownOpen(false);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert('Link Created', 'Your tracking join link has been generated.');
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to generate link');
    } finally {
      setCreatingLink(false);
    }
  };

  const surface = { backgroundColor: colors.card, borderColor: colors.cardBorder };
  const inputBg = isDark ? '#252230' : '#F5F3FB';
  const inputBorder = isDark ? '#2E2B3F' : '#E9E6F2';
  const inputStyle = [
    styles.fieldInput,
    {
      backgroundColor: inputBg,
      borderColor: inputBorder,
      color: colors.text,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={[styles.modalBox, surface]}>
          <View style={styles.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(108, 85, 197, 0.14)' }]}>
                <Ionicons
                  name={isConnectMode ? 'hardware-chip-outline' : 'link-outline'}
                  size={18}
                  color="#6C55C5"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  {isConnectMode ? 'Connect Telegram Bot' : 'Create Join Link'}
                </Text>
                <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
                  {isConnectMode
                    ? 'Add your @BotFather token to track channel joins'
                    : 'Generate a tracked Telegram invite link'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#252230' : '#F0EEF8' },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {isConnectMode ? (
              <>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  BOT TOKEN (FROM @BOTFATHER)
                </Text>
                <TextInput
                  style={inputStyle}
                  placeholder="e.g. 7123456789:AAH..."
                  placeholderTextColor={colors.textMuted}
                  value={botTokenInput}
                  onChangeText={setBotTokenInput}
                  autoCapitalize="none"
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>BOT NAME</Text>
                <TextInput
                  style={inputStyle}
                  placeholder="e.g. Trading Guru Tracker"
                  placeholderTextColor={colors.textMuted}
                  value={botNameInput}
                  onChangeText={setBotNameInput}
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>BOT USERNAME</Text>
                <TextInput
                  style={inputStyle}
                  placeholder="e.g. tradingguru_bot"
                  placeholderTextColor={colors.textMuted}
                  value={botUsernameInput}
                  onChangeText={setBotUsernameInput}
                  autoCapitalize="none"
                />

                <Pressable
                  style={[styles.submitBtn, { backgroundColor: colors.buttonPrimary }, connectingBot && styles.submitBtnDisabled]}
                  onPress={handleConnectBot}
                  disabled={connectingBot}
                >
                  {connectingBot ? (
                    <ActivityIndicator color={colors.buttonPrimaryForeground} />
                  ) : (
                    <>
                      <Ionicons name="shield-checkmark-outline" size={16} color={colors.buttonPrimaryForeground} />
                      <Text style={[styles.submitBtnText, { color: colors.buttonPrimaryForeground }]}>Verify & Connect Bot</Text>
                    </>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                {bots.length > 0 && (
                  <>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      SELECT BOT
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8, marginBottom: 14 }}
                    >
                      {bots.map((b) => {
                        const active = selectedBotUsername === b.bot_username;
                        return (
                          <Pressable
                            key={b.id || b.bot_username}
                            onPress={() => {
                              setSelectedBotUsername(b.bot_username);
                            }}
                            style={[
                              styles.botChip,
                              {
                                backgroundColor: active
                                  ? '#6C55C5'
                                  : isDark
                                  ? '#252230'
                                  : '#F0EEF8',
                              },
                            ]}
                          >
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '600',
                                color: active ? '#FFFFFF' : colors.text,
                              }}
                            >
                              @{b.bot_username}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </>
                )}

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  SELECT CHANNEL
                </Text>
                {channelOptions.length > 0 ? (
                  <View style={{ marginBottom: 14 }}>
                    <Pressable
                      onPress={() => setChannelDropdownOpen((prev) => !prev)}
                      style={[
                        styles.dropdownTrigger,
                        { backgroundColor: inputBg, borderColor: inputBorder },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <Ionicons name="megaphone-outline" size={16} color="#6C55C5" />
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: '500',
                            color: channelNameInput ? colors.text : colors.textMuted,
                            flex: 1,
                          }}
                          numberOfLines={1}
                        >
                          {channelNameInput || 'Choose a connected channel'}
                        </Text>
                      </View>
                      <Ionicons
                        name={channelDropdownOpen ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={colors.textSecondary}
                      />
                    </Pressable>

                    {channelDropdownOpen && (
                      <View
                        style={[
                          styles.dropdownMenu,
                          {
                            backgroundColor: isDark ? '#1C1A25' : '#FFFFFF',
                            borderColor: inputBorder,
                          },
                        ]}
                      >
                        <ScrollView style={{ maxHeight: 170 }} nestedScrollEnabled>
                          {channelOptions.map((ch) => {
                            const selected = channelNameInput === ch.name;
                            return (
                              <Pressable
                                key={ch.id}
                                onPress={() => {
                                  setChannelNameInput(ch.name);
                                  if (ch.botUsername) setSelectedBotUsername(ch.botUsername);
                                  setChannelDropdownOpen(false);
                                }}
                                style={[
                                  styles.dropdownItem,
                                  {
                                    backgroundColor: selected
                                      ? 'rgba(108, 85, 197, 0.14)'
                                      : 'transparent',
                                  },
                                ]}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={{
                                      fontSize: 13,
                                      fontWeight: selected ? '700' : '500',
                                      color: selected ? '#6C55C5' : colors.text,
                                    }}
                                    numberOfLines={1}
                                  >
                                    {ch.name}
                                  </Text>
                                  {ch.botUsername ? (
                                    <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                                      via @{ch.botUsername}
                                    </Text>
                                  ) : null}
                                </View>
                                {selected && (
                                  <Ionicons name="checkmark" size={16} color="#6C55C5" />
                                )}
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      </View>
                    )}
                  </View>
                ) : (
                  <TextInput
                    style={inputStyle}
                    placeholder="e.g. Trading Guru SEBI Registered"
                    placeholderTextColor={colors.textMuted}
                    value={channelNameInput}
                    onChangeText={setChannelNameInput}
                  />
                )}

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  CAMPAIGN / LINK TITLE
                </Text>
                <TextInput
                  style={inputStyle}
                  placeholder="e.g. Instagram Promo 2026"
                  placeholderTextColor={colors.textMuted}
                  value={linkTitleInput}
                  onChangeText={setLinkTitleInput}
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  TRAFFIC SOURCE TAG
                </Text>
                <TextInput
                  style={inputStyle}
                  placeholder="e.g. Direct Link, Meta Ads, YouTube"
                  placeholderTextColor={colors.textMuted}
                  value={campaignSourceInput}
                  onChangeText={setCampaignSourceInput}
                />

                <Pressable
                  style={[styles.submitBtn, { backgroundColor: colors.buttonPrimary }, creatingLink && styles.submitBtnDisabled]}
                  onPress={handleCreateLink}
                  disabled={creatingLink}
                >
                  {creatingLink ? (
                    <ActivityIndicator color={colors.buttonPrimaryForeground} />
                  ) : (
                    <>
                      <Ionicons name="sparkles" size={16} color={colors.buttonPrimaryForeground} />
                      <Text style={[styles.submitBtnText, { color: colors.buttonPrimaryForeground }]}>Generate Deep Link</Text>
                    </>
                  )}
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 9, 14, 0.72)',
    justifyContent: 'center',
    padding: 18,
  },
  modalBox: {
    borderRadius: HOME_RADIUS.large,
    padding: 20,
    borderWidth: 1,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  modalSub: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  fieldInput: {
    borderWidth: 1,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 14,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownMenu: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: HOME_RADIUS.card,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  botChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.button,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#6C55C5',
    borderRadius: HOME_RADIUS.button,
    minHeight: 46,
    marginTop: 6,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
