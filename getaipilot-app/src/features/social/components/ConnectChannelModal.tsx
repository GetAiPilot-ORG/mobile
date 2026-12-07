import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  AppStateStatus,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useProductPalette, ProductTone, ProductRow, ProductButton } from '@/components/ProductUI';
import { useTheme } from '@/theme';
import { apiClient } from '../../../core/api/client';
import { openDirectSocialConnect, openUrlInAppBrowser } from '../utils/socialHandoff';

export interface ConnectChannelModalProps {
  visible: boolean;
  onClose: () => void;
  connectedCount: number;
  channelLimit: number;
  planName?: string;
  onChannelConnected?: () => void;
}

interface PlatformOption {
  id: string;
  name: string;
  subtitle: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  tone: ProductTone;
  comingSoon?: boolean;
}

const PLATFORMS: PlatformOption[] = [
  // --- Available To Connect Now ---
  {
    id: 'instagram',
    name: 'Instagram',
    subtitle: 'Posts, Reels & Stories',
    icon: 'logo-instagram',
    tone: 'pink',
  },
  {
    id: 'threads',
    name: 'Threads',
    subtitle: 'Text & Media Posts',
    icon: 'at-circle',
    tone: 'lavender',
  },
  {
    id: 'facebook',
    name: 'Facebook Pages',
    subtitle: 'Pages & Communities',
    icon: 'logo-facebook',
    tone: 'mint',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    subtitle: 'Shorts & Long Videos',
    icon: 'logo-youtube',
    tone: 'peach',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    subtitle: 'Personal & Company Pages',
    icon: 'logo-linkedin',
    tone: 'lavender',
  },

  {
    id: 'pinterest',
    name: 'Pinterest',
    subtitle: 'Pins & Idea Boards',
    icon: 'logo-pinterest',
    tone: 'pink',
  },
  {
    id: 'bluesky',
    name: 'Bluesky',
    subtitle: 'Open Social Network',
    icon: 'cloudy',
    tone: 'mint',
  },
  {
    id: 'mastodon',
    name: 'Mastodon',
    subtitle: 'Decentralized Social Feed',
    icon: 'logo-mastodon',
    tone: 'lavender',
  },
  // --- Coming Soon ---
  {
    id: 'x',
    name: 'X (Twitter)',
    subtitle: 'Tweets & Thread Storms',
    icon: 'logo-twitter',
    tone: 'mint',
    comingSoon: true,
  },
  {
    id: 'reddit',
    name: 'Reddit',
    subtitle: 'Subreddits & Communities',
    icon: 'logo-reddit',
    tone: 'peach',
    comingSoon: true,
  },
  {
    id: 'googleBusiness',
    name: 'Google Business',
    subtitle: 'Local Business Profiles',
    icon: 'business-outline',
    tone: 'peach',
    comingSoon: true,
  },
];

export const ConnectChannelModal: React.FC<ConnectChannelModalProps> = ({
  visible,
  onClose,
  connectedCount,
  channelLimit,
  planName = 'Current',
  onChannelConnected,
}) => {
  const { isDark } = useTheme();
  const colors = useProductPalette();
  const router = useRouter();
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);
  const [inlineConnector, setInlineConnector] = useState<'bluesky' | 'mastodon' | null>(null);
  const [blueskyHandle, setBlueskyHandle] = useState('');
  const [blueskyAppPassword, setBlueskyAppPassword] = useState('');
  const [mastodonInstanceUrl, setMastodonInstanceUrl] = useState('https://mastodon.social');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [submittingInline, setSubmittingInline] = useState(false);

  const resetInlineConnector = () => {
    setInlineConnector(null);
    setInlineError(null);
    setSubmittingInline(false);
    setBlueskyHandle('');
    setBlueskyAppPassword('');
  };

  // Auto-refresh and dismiss browser when user returns to app from browser
  useEffect(() => {
    if (!visible) return;
    const sub = AppState.addEventListener('change', async (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        try {
          WebBrowser.dismissBrowser();
          WebBrowser.dismissAuthSession();
        } catch {}

        if (onChannelConnected) {
          await onChannelConnected();
        }

        if (connectingPlatform) {
          setConnectingPlatform(null);
          onClose();
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
          Alert.alert(
            'Account Connected',
            'Your social account has been successfully linked to GetAiPilot.'
          );
        }
      }
    });
    return () => sub.remove();
  }, [visible, connectingPlatform, onChannelConnected, onClose]);

  if (!visible) return null;

  const isLimitReached = connectedCount >= channelLimit;

  const handleSelectPlatform = async (p: PlatformOption) => {
    if (p.comingSoon) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      Alert.alert(
        'Coming Soon',
        `${p.name} integration is currently under development and will be available in an upcoming update.`
      );
      return;
    }

    if (isLimitReached) {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
      Alert.alert(
        'Channel Limit Reached',
        `Your ${planName} plan supports ${channelLimit} channels. Please upgrade your plan or disconnect an inactive channel.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'View Plans',
            onPress: () => {
              onClose();
              router.push('/products/social/plans' as any);
            },
          },
        ]
      );
      return;
    }

    if (p.id === 'bluesky' || p.id === 'mastodon') {
      setInlineError(null);
      setInlineConnector(p.id);
      return;
    }

    try {
      setConnectingPlatform(p.id);
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      // Direct OAuth authorization call via BFF & auto-dismiss auth session
      const res = await openDirectSocialConnect(p.id);

      if (onChannelConnected) {
        await onChannelConnected();
      }

      onClose();

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      const displayName = res?.username ? `@${res.username}` : p.name;
      Alert.alert(
        'Account Connected',
        `Your ${p.name} account ${res?.username ? `(${displayName})` : ''} has been connected successfully to GetAiPilot.`
      );
    } catch (err: any) {
      console.warn('[ConnectChannelModal] Error connecting platform:', err);
    } finally {
      setConnectingPlatform(null);
    }
  };

  const handleConnectBluesky = async () => {
    const handle = blueskyHandle.trim();
    const appPassword = blueskyAppPassword.trim();
    if (!handle || !appPassword) {
      setInlineError('Please enter both your Bluesky handle and app password.');
      return;
    }

    setInlineError(null);
    setSubmittingInline(true);
    try {
      const res = await apiClient.post<{ success?: boolean; handle?: string; error?: string; message?: string }>(
        '/mobile/v1/social/bluesky/connect',
        { handle, appPassword }
      );
      if (res?.success === false) {
        throw new Error(res.error || res.message || 'Failed to connect Bluesky');
      }
      if (onChannelConnected) {
        await onChannelConnected();
      }
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      resetInlineConnector();
      onClose();
      Alert.alert(
        'Bluesky Connected',
        `Your Bluesky account (${res?.handle || handle}) is now connected to GetAiPilot.`
      );
    } catch (err: any) {
      setInlineError(err?.message || 'Failed to connect Bluesky account.');
    } finally {
      setSubmittingInline(false);
    }
  };

  const handleConnectMastodon = async () => {
    const instanceUrl = mastodonInstanceUrl.trim();
    if (!instanceUrl) {
      setInlineError('Please enter your Mastodon server URL (e.g. mastodon.social).');
      return;
    }

    const preOpenedWindow =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.open('about:blank', '_blank')
        : null;

    setInlineError(null);
    setSubmittingInline(true);
    try {
      const res = await apiClient.post<{ success?: boolean; authUrl?: string; error?: string; message?: string }>(
        '/mobile/v1/social/mastodon/init',
        { instanceUrl }
      );
      if (!res?.authUrl) {
        if (preOpenedWindow && !preOpenedWindow.closed) preOpenedWindow.close();
        throw new Error(res?.error || res?.message || 'Could not initialize Mastodon authorization.');
      }

      if (Platform.OS === 'web') {
        await openUrlInAppBrowser(res.authUrl, preOpenedWindow);
        resetInlineConnector();
        onClose();
        return;
      }

      setConnectingPlatform('mastodon');
      try {
        const authResult = await WebBrowser.openAuthSessionAsync(
          res.authUrl,
          'https://social.getaipilot.in'
        );
        if (onChannelConnected) {
          await onChannelConnected();
        }
        resetInlineConnector();
        onClose();
        if (authResult.type === 'success') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          Alert.alert('Mastodon Connected', 'Your Mastodon account has been connected.');
        }
      } catch {
        await openUrlInAppBrowser(res.authUrl);
      } finally {
        setConnectingPlatform(null);
      }
    } catch (err: any) {
      if (preOpenedWindow && !preOpenedWindow.closed) preOpenedWindow.close();
      setInlineError(err?.message || 'Failed to connect Mastodon server.');
    } finally {
      setSubmittingInline(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={() => { resetInlineConnector(); onClose(); }}>
      <View style={styles.overlay}>
        <View style={[styles.modalCard, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              {inlineConnector && (
                <Pressable
                  cssInterop={false}
                  onPress={resetInlineConnector}
                  style={[styles.closeBtn, { backgroundColor: colors.card }]}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Back to platforms"
                >
                  <Ionicons name="arrow-back" size={18} color={colors.text} />
                </Pressable>
              )}
              <View style={styles.headerTextCol}>
                <Text style={[styles.title, { color: colors.text }]}>
                  {inlineConnector === 'bluesky'
                    ? 'Connect Bluesky'
                    : inlineConnector === 'mastodon'
                      ? 'Connect Mastodon'
                      : 'Connect channel'}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {inlineConnector === 'bluesky'
                    ? 'Sign in with your handle & app password'
                    : inlineConnector === 'mastodon'
                      ? 'Enter your Mastodon server to authorize'
                      : `${connectedCount} of ${channelLimit} active`}
                </Text>
              </View>
            </View>

            <Pressable
              cssInterop={false}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                resetInlineConnector();
                onClose();
              }}
              style={[styles.closeBtn, { backgroundColor: colors.card }]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={19} color={colors.text} />
            </Pressable>
          </View>

          {inlineConnector === 'bluesky' ? (
            <ScrollView style={styles.scrollBody} contentContainerStyle={styles.inlineFormBody} keyboardShouldPersistTaps="handled">
              {inlineError && (
                <View style={styles.inlineErrorBox}>
                  <Ionicons name="alert-circle" size={16} color="#EF4444" />
                  <Text style={styles.inlineErrorText}>{inlineError}</Text>
                </View>
              )}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Bluesky Handle</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.card, color: colors.text, borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)' }]}
                  placeholder="yourname.bsky.social"
                  placeholderTextColor={colors.textSecondary}
                  value={blueskyHandle}
                  onChangeText={setBlueskyHandle}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>App Password</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.card, color: colors.text, borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)' }]}
                  placeholder="xxxx-xxxx-xxxx-xxxx"
                  placeholderTextColor={colors.textSecondary}
                  value={blueskyAppPassword}
                  onChangeText={setBlueskyAppPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={[styles.fieldHint, { color: colors.textSecondary }]}>
                  Generate an App Password in Bluesky → Settings → Privacy and Security → App Passwords.
                </Text>
              </View>
              <ProductButton
                label={submittingInline ? 'Connecting...' : 'Connect Bluesky'}
                fullWidth
                disabled={submittingInline}
                onPress={handleConnectBluesky}
              />
            </ScrollView>
          ) : inlineConnector === 'mastodon' ? (
            <ScrollView style={styles.scrollBody} contentContainerStyle={styles.inlineFormBody} keyboardShouldPersistTaps="handled">
              {inlineError && (
                <View style={styles.inlineErrorBox}>
                  <Ionicons name="alert-circle" size={16} color="#EF4444" />
                  <Text style={styles.inlineErrorText}>{inlineError}</Text>
                </View>
              )}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Mastodon Server URL</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.card, color: colors.text, borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)' }]}
                  placeholder="https://mastodon.social"
                  placeholderTextColor={colors.textSecondary}
                  value={mastodonInstanceUrl}
                  onChangeText={setMastodonInstanceUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>
              <View style={styles.presetRow}>
                {['https://mastodon.social', 'https://mas.to', 'https://fosstodon.org'].map((srv) => {
                  const active = mastodonInstanceUrl.trim().toLowerCase() === srv;
                  return (
                    <Pressable
                      key={srv}
                      cssInterop={false}
                      onPress={() => setMastodonInstanceUrl(srv)}
                      style={[
                        styles.presetChip,
                        {
                          backgroundColor: active ? (colors.accent || '#6C55C5') : colors.card,
                          borderColor: active ? (colors.accent || '#6C55C5') : (isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'),
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#FFFFFF' : colors.textSecondary }}>
                        {srv.replace('https://', '')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <ProductButton
                label={submittingInline ? 'Opening Authorization...' : 'Authorize Mastodon'}
                fullWidth
                disabled={submittingInline}
                onPress={handleConnectMastodon}
              />
            </ScrollView>
          ) : (
          /* Platform List in Project Style */
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {PLATFORMS.map((p) => {
              const isConnectingThis = connectingPlatform === p.id;

              return (
                <ProductRow
                  key={p.id}
                  title={p.name}
                  detail={p.subtitle}
                  tone={p.tone}
                  icon={p.icon}
                  onPress={connectingPlatform ? undefined : () => handleSelectPlatform(p)}
                  trailing={
                    isConnectingThis ? (
                      <ActivityIndicator size="small" color={colors.accent || '#6C55C5'} />
                    ) : p.comingSoon ? (
                      <View
                        style={[
                          styles.comingSoonBadge,
                          { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)' },
                        ]}
                      >
                        <Text style={[styles.comingSoonText, { color: colors.textSecondary }]}>
                          Coming soon
                        </Text>
                      </View>
                    ) : undefined
                  }
                />
              );
            })}
          </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: '85%',
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 26,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 2,
  },
  headerTextCol: {
    gap: 3,
  },
  title: {
    fontSize: 21,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollBody: {
    maxHeight: 520,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  comingSoonBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comingSoonText: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: -0.2,
    textTransform: 'uppercase',
  },
  inlineFormBody: {
    gap: 14,
    paddingBottom: 16,
  },
  inlineErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    padding: 12,
    borderRadius: 12,
  },
  inlineErrorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#EF4444',
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  fieldHint: {
    fontSize: 12,
    lineHeight: 17,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
});
