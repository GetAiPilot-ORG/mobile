import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { getDesignTokens } from '@/theme';
import {
  ChatHeader,
  ComposerClosedState,
  ComposerOpenState,
  DateSeparator,
  MessageBubble,
  MessageGroup,
  SystemBanner,
} from '../src/features/inbox/components';
import { ChatPlatform } from '../src/features/inbox/theme/chatThemes';
import {
  ChatThemeProvider,
  ChatWallpaper,
} from '../src/features/inbox/theme/ChatThemeContext';
import { NormalizedMessage } from '../src/features/inbox/types';

const PLATFORMS: Array<{ id: ChatPlatform; label: string }> = [
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'facebook', label: 'Messenger' },
];

const SAMPLE_MESSAGES: NormalizedMessage[] = [
  {
    id: 'm1',
    conversation_id: 'debug_1',
    channel: 'whatsapp',
    direction: 'inbound',
    content: 'Hi! Can you share details for the Pro plan?',
    media: [],
    sender: { name: 'Riya Sharma', type: 'contact' },
    status: 'read',
    created_at: new Date(Date.now() - 86_400_000).toISOString(),
  },
  {
    id: 'm2',
    conversation_id: 'debug_1',
    channel: 'whatsapp',
    direction: 'inbound',
    content: 'Here is our current store banner too.',
    media: [
      {
        type: 'image',
        url: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&q=80',
      },
    ],
    sender: { name: 'Riya Sharma', type: 'contact' },
    status: 'read',
    created_at: new Date(Date.now() - 86_300_000).toISOString(),
  },
  {
    id: 'm3',
    conversation_id: 'debug_1',
    channel: 'whatsapp',
    direction: 'outbound',
    content: 'Sure! Sending you our approved plan overview.',
    media: [],
    sender: { name: 'You', type: 'agent' },
    status: 'read',
    created_at: new Date(Date.now() - 3_600_000).toISOString(),
  },
  {
    id: 'm4',
    conversation_id: 'debug_1',
    channel: 'whatsapp',
    direction: 'outbound',
    content: '[Template: pro_plan_welcome]',
    media: [],
    sender: { name: 'You', type: 'agent' },
    status: 'delivered',
    template: {
      name: 'pro_plan_welcome',
      body: 'Unlock unified WhatsApp, Instagram & Telegram inbox automation for your whole team.',
      buttons: [{ text: 'View Pricing', type: 'URL', url: 'https://getaipilot.in' }],
    },
    created_at: new Date(Date.now() - 3_500_000).toISOString(),
  },
  {
    id: 'm5',
    conversation_id: 'debug_1',
    channel: 'whatsapp',
    direction: 'outbound',
    content: 'Following up on your onboarding call!',
    media: [],
    sender: { name: 'You', type: 'agent' },
    status: 'failed',
    created_at: new Date(Date.now() - 1_800_000).toISOString(),
  },
  {
    id: 'm6',
    conversation_id: 'debug_1',
    channel: 'whatsapp',
    direction: 'outbound',
    content: 'Customer requested GST invoice after demo.',
    media: [],
    sender: { name: 'Tanishk', type: 'agent' },
    is_internal_note: true,
    status: 'sent',
    created_at: new Date(Date.now() - 900_000).toISOString(),
  },
];

export default function ChatThemeDebugScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [platform, setPlatform] = useState<ChatPlatform>('whatsapp');
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  const [closedWindow, setClosedWindow] = useState<boolean>(false);
  const [draft, setDraft] = useState<string>('');
  const [isNote, setIsNote] = useState<boolean>(false);

  const ds = getDesignTokens(mode === 'dark');

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: ds.bg, paddingTop: Math.max(insets.top, 8) },
      ]}
    >
      {/* Switcher Bar */}
      <View
        style={[
          styles.controlsBar,
          { backgroundColor: ds.surface, borderBottomColor: ds.border },
        ]}
      >
        <View style={styles.topControlRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.platformChips}
          >
            {PLATFORMS.map((p) => {
              const active = p.id === platform;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setPlatform(p.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? ds.brand : ds.surfaceRaised,
                      borderColor: active ? ds.brand : ds.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : ds.textPrimary,
                      fontSize: 12.5,
                      fontWeight: '600',
                    }}
                  >
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={() => setMode((m) => (m === 'dark' ? 'light' : 'dark'))}
            style={[
              styles.chip,
              { backgroundColor: ds.surfaceRaised, borderColor: ds.border },
            ]}
          >
            <Text style={{ color: ds.textPrimary, fontSize: 12, fontWeight: '600' }}>
              {mode === 'dark' ? 'Dark' : 'Light'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setClosedWindow((c) => !c)}
            style={[
              styles.chip,
              {
                backgroundColor: closedWindow ? ds.warningSubtle : ds.surfaceRaised,
                borderColor: closedWindow ? ds.warning : ds.border,
              },
            ]}
          >
            <Text
              style={{
                color: closedWindow ? ds.warning : ds.textSecondary,
                fontSize: 12,
                fontWeight: '600',
              }}
            >
              {closedWindow ? '24h Closed' : '24h Open'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Scoped ChatTheme Preview */}
      <ChatThemeProvider platform={platform} modeOverride={mode}>
        <View style={styles.chatShell}>
          <ChatHeader
            name="Riya Sharma"
            phoneOrHandle={
              platform === 'instagram'
                ? '@riya.creates'
                : platform === 'telegram'
                  ? '@riyasharma'
                  : '+91 70676 12077'
            }
            isVerified
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/inbox' as any))}
            onOpenOverflow={() => {}}
          />

          <SystemBanner
            isWindowClosed={closedWindow}
            windowLabel={closedWindow ? 'Window closed' : '18h 20m left'}
            isBotPaused={false}
            assignedLabel="Assigned to you"
          />

          <View style={styles.threadWrap}>
            <ChatWallpaper />
            <ScrollView contentContainerStyle={styles.threadContent}>
              <DateSeparator dateInput={SAMPLE_MESSAGES[0].created_at} />
              <MessageGroup isOutbound={false} senderInitial="R">
                <MessageBubble
                  message={SAMPLE_MESSAGES[0]}
                  isFirstInGroup
                  isLastInGroup={false}
                />
                <MessageBubble
                  message={SAMPLE_MESSAGES[1]}
                  isFirstInGroup={false}
                  isLastInGroup
                />
              </MessageGroup>

              <DateSeparator dateInput={SAMPLE_MESSAGES[2].created_at} />
              <MessageGroup
                isOutbound
                lastOutgoingStatus="read"
                showLastOutgoingDelivery
              >
                <MessageBubble
                  message={SAMPLE_MESSAGES[2]}
                  isFirstInGroup
                  isLastInGroup={false}
                />
                <MessageBubble
                  message={SAMPLE_MESSAGES[3]}
                  isFirstInGroup={false}
                  isLastInGroup={false}
                />
                <MessageBubble
                  message={SAMPLE_MESSAGES[4]}
                  isFirstInGroup={false}
                  isLastInGroup
                />
              </MessageGroup>

              <MessageGroup isOutbound isInternalNote>
                <MessageBubble
                  message={SAMPLE_MESSAGES[5]}
                  isFirstInGroup
                  isLastInGroup
                />
              </MessageGroup>
            </ScrollView>
          </View>

          {closedWindow && !isNote ? (
            <ComposerClosedState
              safeBottomInset={insets.bottom}
              onPressChannel={() => {}}
              onPressWhy={() => {}}
              onSendTemplate={() => {}}
              onAddInternalNote={() => setIsNote(true)}
            />
          ) : (
            <ComposerOpenState
              value={draft}
              isInternalNote={isNote}
              showTemplateAction={platform === 'whatsapp'}
              safeBottomInset={insets.bottom}
              onChangeText={setDraft}
              onSend={() => setDraft('')}
              onPressChannel={() => {}}
              onToggleInternalNote={() => setIsNote((n) => !n)}
              onOpenTemplates={() => {}}
              onPressAttach={() => {}}
            />
          )}
        </View>
      </ChatThemeProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  controlsBar: {
    borderBottomWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  topControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  platformChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chatShell: {
    flex: 1,
  },
  threadWrap: {
    flex: 1,
    position: 'relative',
  },
  threadContent: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
