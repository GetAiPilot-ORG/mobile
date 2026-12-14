import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  Share,
  Linking,
  ActivityIndicator,
  Platform,
  TouchableOpacity,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from '@/utils/haptics';
import QRCode from 'react-native-qrcode-svg';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  Link01Icon,
  Copy01Icon,
  Share01Icon,
  QrCode01Icon,
  ArrowUpRight01Icon,
  CheckmarkCircle01Icon,
  Rocket01Icon,
  Delete02Icon,
} from '@/constants/icons';
import { AppScreen } from '../../src/components/AppScreen';
import { AppTopBar } from '../../src/components/AppTopBar';
import { useAuth } from '../../src/contexts/AuthContext';
import { authStorage } from '../../src/core/storage/authStorage';
import { supabase } from '../../src/lib/supabase';
import { useTheme, getColors, AppColors, HOME_RADIUS } from '@/theme';

function decodeJwtPayload(token?: string | null): Record<string, any> | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const decoded =
      typeof globalThis.atob === 'function' ? globalThis.atob(padded) : '';
    return decoded ? JSON.parse(decoded) : null;
  } catch {
    return null;
  }
}

function isSupabaseSessionToken(token?: string | null): boolean {
  const payload = decodeJwtPayload(token);
  return typeof payload?.iss === 'string' && payload.iss.includes('supabase.co');
}

function isTokenExpiredSoon(token?: string | null, bufferSec = 30): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return false;
  return payload.exp <= Math.floor(Date.now() / 1000) + bufferSec;
}

const SHORT_LINK_BASE_URL = 'https://www.getaipilot.in/s';
const buildShortUrl = (slug: string) => `${SHORT_LINK_BASE_URL}/${slug}`;

interface SavedShortLink {
  id: string;
  slug: string;
  url: string;
  clicks: number;
  created_at: string;
}

export default function LinkShortenerScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const { user } = useAuth();
  const [destinationUrl, setDestinationUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Active generated link
  const [activeShortUrl, setActiveShortUrl] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  // User's short links history
  const [recentLinks, setRecentLinks] = useState<SavedShortLink[]>([]);

  const ensureSupabaseAuth = useCallback(async (): Promise<string | null> => {
    try {
      const { data: sessionRes } = await supabase.auth.getSession();
      const sbSession = sessionRes?.session;
      if (sbSession?.access_token && sbSession?.user?.id) {
        if (!isTokenExpiredSoon(sbSession.access_token)) {
          return sbSession.user.id;
        }
        const { data: refreshed } = await supabase.auth.refreshSession();
        if (refreshed?.session?.user?.id && refreshed?.session?.access_token) {
          return refreshed.session.user.id;
        }
      }
    } catch {}

    // Re-hydrate Supabase client from authStorage if SecureStore dropped the full session JSON
    try {
      const { accessToken, refreshToken } = await authStorage.getSession();
      if (accessToken && isSupabaseSessionToken(accessToken)) {
        const { data: hydrated } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken || '',
        });
        if (hydrated?.session?.user?.id && hydrated?.session?.access_token) {
          return hydrated.session.user.id;
        }
      }
    } catch {}

    try {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed?.session?.user?.id && refreshed?.session?.access_token) {
        return refreshed.session.user.id;
      }
    } catch {}

    return null;
  }, []);

  const fetchUserLinks = useCallback(async () => {
    const sbUid = await ensureSupabaseAuth();
    const uid = sbUid || user?.id;
    if (!uid) return;

    try {
      setLoadingLinks(true);
      const { data, error } = await supabase
        .from('short_links')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(25);

      if (error) {
        console.warn('[LinkShortener] Fetch error:', error.message);
        return;
      }

      if (Array.isArray(data)) {
        setRecentLinks(
          data.map((item: any) => ({
            id: item.id || String(Math.random()),
            slug: item.short_slug || item.slug || item.alias || 'link',
            url: item.original_url || item.url || item.destination_url || '',
            clicks: Number(item.clicks || 0),
            created_at: item.created_at || new Date().toISOString(),
          }))
        );
      }
    } catch (err) {
      console.warn('[LinkShortener] Fetch failed:', err);
    } finally {
      setLoadingLinks(false);
    }
  }, [ensureSupabaseAuth, user?.id]);

  useEffect(() => {
    fetchUserLinks();
  }, [fetchUserLinks]);

  const handlePasteClipboard = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text && text.startsWith('http')) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setDestinationUrl(text);
      } else {
        Alert.alert('Notice', 'Clipboard does not contain a valid URL starting with http:// or https://');
      }
    } catch { }
  };

  const handleRandomizeSlug = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const randomSlug = Math.random().toString(36).substring(2, 7);
    setCustomAlias(randomSlug);
  };

  const handleShorten = async () => {
    let cleanUrl = destinationUrl.trim();
    if (!cleanUrl) {
      Alert.alert('Missing URL', 'Please enter a destination URL to shorten.');
      return;
    }

    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = `https://${cleanUrl}`;
    }

    try {
      new URL(cleanUrl);
    } catch {
      Alert.alert('Invalid URL', 'Please enter a valid web address (e.g. https://example.com).');
      return;
    }

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const slug =
      customAlias.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') ||
      Math.random().toString(36).substring(2, 8);

    try {
      const uid = await ensureSupabaseAuth();
      if (!uid) {
        Alert.alert(
          'Session Refresh Required',
          'Your Supabase auth session is missing or expired. Please sign out and sign in again to create short links.'
        );
        return;
      }

      const { data: inserted, error } = await supabase
        .from('short_links')
        .insert([
          {
            user_id: uid,
            original_url: cleanUrl,
            short_slug: slug,
            title: cleanUrl,
          },
        ])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          Alert.alert('Alias Taken', 'This custom alias is already in use. Please try another one.');
        } else {
          Alert.alert('Save Failed', error.message || 'Could not save short link.');
        }
        return;
      }

      const savedSlug = inserted?.short_slug || slug;
      const newItem: SavedShortLink = {
        id: inserted?.id || String(Date.now()),
        slug: savedSlug,
        url: inserted?.original_url || cleanUrl,
        clicks: Number(inserted?.clicks || 0),
        created_at: inserted?.created_at || new Date().toISOString(),
      };

      setRecentLinks((prev) => [newItem, ...prev.filter((l) => l.id !== newItem.id && l.slug !== savedSlug)]);
      setActiveShortUrl(buildShortUrl(savedSlug));
      setShowQr(false);
      setDestinationUrl('');
      setCustomAlias('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create short link.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeleteLink = async (item: SavedShortLink) => {
    try {
      setDeletingId(item.id);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const uid = await ensureSupabaseAuth();
      if (!uid) {
        Alert.alert(
          'Session Refresh Required',
          'Your Supabase auth session is missing or expired. Please sign out and sign in again to delete short links.'
        );
        return;
      }

      const { error } = await supabase
        .from('short_links')
        .delete()
        .eq('id', item.id)
        .eq('user_id', uid);

      if (error) {
        Alert.alert('Delete Failed', error.message || 'Could not delete short link.');
        return;
      }

      setRecentLinks((prev) => prev.filter((l) => l.id !== item.id));
      if (activeShortUrl === buildShortUrl(item.slug)) {
        setActiveShortUrl(null);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert('Delete Failed', err?.message || 'Could not delete short link.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteLink = (item: SavedShortLink) => {
    Alert.alert(
      'Delete Short Link',
      `Are you sure you want to delete /s/${item.slug}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => confirmDeleteLink(item),
        },
      ]
    );
  };

  const handleCopy = async (linkText: string) => {
    await Clipboard.setStringAsync(linkText);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopiedLink(linkText);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const handleShare = async (linkText: string) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await Share.share({
        message: linkText,
        title: 'Shortened Link',
      });
    } catch { }
  };

  const totalClicks = useMemo(() => {
    return recentLinks.reduce((sum, item) => sum + (item.clicks || 0), 0);
  }, [recentLinks]);

  return (
    <AppScreen safeArea={false} backgroundColor={colors.background}>
      <AppTopBar title="Instant Link Shortener" showBack={true} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Workspace Telemetry Strip */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Total Links</Text>
            <Text style={styles.metricValue}>{recentLinks.length}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Total Clicks</Text>
            <Text style={styles.metricValue}>{totalClicks}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Domain</Text>
            <Text style={[styles.metricValue, { fontSize: 13.5, color: colors.accent }]} numberOfLines={1}>
              getaipilot.in
            </Text>
          </View>
        </View>

        {/* Link Creator Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.headerIconBubble}>
              <HugeiconsIcon icon={Link01Icon} size={18} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Shorten Any URL</Text>
              <Text style={styles.cardSubtitle}>
                Create concise, trackable branded links with analytics
              </Text>
            </View>
          </View>

          {/* Long URL Input */}
          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.inputLabel}>Destination URL</Text>
              <Pressable onPress={handlePasteClipboard} style={styles.quickPasteBtn}>
                <Text style={styles.quickPasteText}>Paste</Text>
              </Pressable>
            </View>
            <View style={styles.inputBox}>
              <HugeiconsIcon icon={Link01Icon} size={17} color={colors.mutedForeground} />
              <TextInput
                style={styles.textInput}
                placeholder="https://example.com/very/long/campaign/page"
                placeholderTextColor={colors.mutedForeground}
                value={destinationUrl}
                onChangeText={setDestinationUrl}
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>
          </View>

          {/* Custom Slug Input */}
          <View style={[styles.inputGroup, { marginTop: 14 }]}>
            <View style={styles.labelRow}>
              <Text style={styles.inputLabel}>Custom Alias / Slug (Optional)</Text>
              <Pressable onPress={handleRandomizeSlug} style={styles.quickPasteBtn}>
                <Text style={styles.quickPasteText}>Randomize</Text>
              </Pressable>
            </View>
            <View style={styles.inputBox}>
              <View style={styles.domainPrefixPill}>
                <Text style={styles.domainPrefixText}>getaipilot.in/s/</Text>
              </View>
              <TextInput
                style={styles.textInput}
                placeholder="summer-deal-2026"
                placeholderTextColor={colors.mutedForeground}
                value={customAlias}
                onChangeText={setCustomAlias}
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Shorten Button */}
          <TouchableOpacity
            style={[
              styles.shortenBtn,
            ]}
            onPress={handleShorten}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
            ) : (
              <>
                <HugeiconsIcon
                  icon={Rocket01Icon}
                  size={17}
                  color={colors.buttonPrimaryForeground}
                  strokeWidth={2}
                />
                <Text style={styles.shortenBtnText}>Create Short Link</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Active Result Card */}
        {activeShortUrl ? (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View style={styles.resultBadge}>
                <HugeiconsIcon icon={CheckmarkCircle01Icon} size={13} color="#10B981" />
                <Text style={styles.resultBadgeText}>LINK READY</Text>
              </View>
              <Pressable
                onPress={() => setShowQr(!showQr)}
                style={[styles.qrToggleBtn, showQr && styles.qrToggleBtnActive]}
              >
                <HugeiconsIcon
                  icon={QrCode01Icon}
                  size={15}
                  color={showQr ? colors.accent : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.qrToggleText,
                    showQr && { color: colors.accent, fontWeight: '700' },
                  ]}
                >
                  {showQr ? 'Hide QR' : 'Show QR'}
                </Text>
              </Pressable>
            </View>

            {/* Short URL Box */}
            <View style={styles.shortUrlContainer}>
              <Text style={styles.shortUrlText} selectable>
                {activeShortUrl}
              </Text>
              <Pressable
                style={styles.copyIconBtn}
                onPress={() => handleCopy(activeShortUrl)}
              >
                <HugeiconsIcon
                  icon={copiedLink === activeShortUrl ? CheckmarkCircle01Icon : Copy01Icon}
                  size={17}
                  color={copiedLink === activeShortUrl ? '#10B981' : colors.text}
                />
              </Pressable>
            </View>

            {/* Expanded QR Code preview */}
            {showQr && (
              <View style={styles.qrExpandWrapper}>
                <View style={styles.qrFrameInner}>
                  <QRCode value={activeShortUrl} size={160} color="#18181B" backgroundColor="#FFFFFF" />
                </View>
                <Text style={styles.qrScanHint}>Scan to open short link</Text>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.resultActionsRow}>
              <Pressable
                style={styles.actionBtnPrimary}
                onPress={() => handleCopy(activeShortUrl)}
              >
                <HugeiconsIcon
                  icon={copiedLink === activeShortUrl ? CheckmarkCircle01Icon : Copy01Icon}
                  size={16}
                  color={colors.buttonPrimaryForeground}
                />
                <Text style={styles.actionBtnPrimaryText}>
                  {copiedLink === activeShortUrl ? 'Copied!' : 'Copy Link'}
                </Text>
              </Pressable>

              <Pressable
                style={styles.actionBtnSecondary}
                onPress={() => handleShare(activeShortUrl)}
              >
                <HugeiconsIcon icon={Share01Icon} size={16} color={colors.text} />
                <Text style={styles.actionBtnSecondaryText}>Share</Text>
              </Pressable>

              <Pressable
                style={styles.actionBtnOutline}
                onPress={() => Linking.openURL(activeShortUrl)}
              >
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} color={colors.text} />
                <Text style={styles.actionBtnOutlineText}>Visit</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Recent Links History List */}
        <View style={styles.historyCard}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyTitle}>Your Recent Links</Text>
            {loadingLinks && <ActivityIndicator size="small" color={colors.accent} />}
          </View>

          {recentLinks.length === 0 ? (
            <View style={styles.emptyHistoryState}>
              <HugeiconsIcon icon={Link01Icon} size={28} color={colors.mutedForeground} />
              <Text style={styles.emptyHistoryText}>No short links created yet.</Text>
              <Text style={styles.emptyHistorySub}>
                Paste any URL above to generate your first branded link.
              </Text>
            </View>
          ) : (
            <View style={styles.linksList}>
              {recentLinks.map((item) => {
                const fullUrl = buildShortUrl(item.slug);
                const isCopied = copiedLink === fullUrl;
                const isDeleting = deletingId === item.id;
                return (
                  <View key={item.id} style={styles.linkItem}>
                    <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.linkItemSlug, { flexShrink: 1 }]} numberOfLines={1}>
                          {fullUrl}
                        </Text>
                        <View style={styles.clicksPill}>
                          <Text style={styles.clicksPillText}>{item.clicks} clicks</Text>
                        </View>
                      </View>
                      {item.url ? (
                        <Text style={styles.linkItemDestination} numberOfLines={1}>
                          {item.url}
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.linkItemActions}>
                      <Pressable
                        style={styles.linkActionBtn}
                        onPress={() => handleCopy(fullUrl)}
                        accessibilityLabel="Copy short link"
                      >
                        <HugeiconsIcon
                          icon={isCopied ? CheckmarkCircle01Icon : Copy01Icon}
                          size={15}
                          color={isCopied ? '#10B981' : colors.textSecondary}
                        />
                      </Pressable>
                      <Pressable
                        style={styles.linkActionBtn}
                        onPress={() => Linking.openURL(fullUrl)}
                        accessibilityLabel="Open short link"
                      >
                        <HugeiconsIcon
                          icon={ArrowUpRight01Icon}
                          size={15}
                          color={colors.textSecondary}
                        />
                      </Pressable>
                      <Pressable
                        style={[styles.linkActionBtn, styles.deleteActionBtn]}
                        onPress={() => handleDeleteLink(item)}
                        disabled={isDeleting}
                        accessibilityLabel="Delete short link"
                      >
                        {isDeleting ? (
                          <ActivityIndicator size="small" color="#EF4444" />
                        ) : (
                          <HugeiconsIcon
                            icon={Delete02Icon}
                            size={15}
                            color="#EF4444"
                          />
                        )}
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    scrollContent: {
      padding: 16,
      paddingBottom: 40,
    },
    metricsRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 14,
    },
    metricCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 14,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    metricLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.mutedForeground,
      marginBottom: 3,
    },
    metricValue: {
      fontSize: 20,
      fontWeight: '800',
      color: colors.foreground,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    cardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 16,
    },
    headerIconBubble: {
      width: 38,
      height: 38,
      borderRadius: HOME_RADIUS.card,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.foreground,
    },
    cardSubtitle: {
      fontSize: 12,
      color: colors.mutedForeground,
      marginTop: 2,
    },
    inputGroup: {
      gap: 6,
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    inputLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.foreground,
    },
    quickPasteBtn: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: HOME_RADIUS.button,
      backgroundColor: colors.accentSoft,
    },
    quickPasteText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.accent,
    },
    inputBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.cardBorder,
      borderRadius: HOME_RADIUS.card,
      paddingHorizontal: 12,
      paddingVertical: Platform.OS === 'ios' ? 12 : 9,
    },
    domainPrefixPill: {
      backgroundColor: colors.accentSoft,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: HOME_RADIUS.sm,
    },
    domainPrefixText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.accent,
    },
    textInput: {
      flex: 1,
      fontSize: 14,
      color: colors.foreground,
      padding: 0,
    },
    shortenBtn: {
      marginTop: 18,
      backgroundColor: colors.buttonPrimary,
      paddingVertical: 14,
      borderRadius: HOME_RADIUS.button,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    shortenBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.buttonPrimaryForeground,
    },
    resultCard: {
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    resultHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    resultBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: HOME_RADIUS.pill,
    },
    resultBadgeText: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.6,
      color: '#10B981',
    },
    qrToggleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      paddingHorizontal: 9,
      paddingVertical: 4.5,
      borderRadius: HOME_RADIUS.sm,
    },
    qrToggleBtnActive: {
      backgroundColor: colors.accentSoft,
    },
    qrToggleText: {
      fontSize: 11.5,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    shortUrlContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: HOME_RADIUS.card,
      marginBottom: 14,
    },
    shortUrlText: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.accent,
      flex: 1,
    },
    copyIconBtn: {
      padding: 4,
    },
    qrExpandWrapper: {
      alignItems: 'center',
      paddingVertical: 12,
      marginBottom: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    qrFrameInner: {
      backgroundColor: '#FFFFFF',
      padding: 12,
      borderRadius: HOME_RADIUS.large,

      marginBottom: 8,
    },
    qrScanHint: {
      fontSize: 11,
      color: colors.mutedForeground,
    },
    resultActionsRow: {
      flexDirection: 'row',
      gap: 8,
    },
    actionBtnPrimary: {
      flex: 1.2,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.buttonPrimary,
      paddingVertical: 12,
      borderRadius: HOME_RADIUS.button,
    },
    actionBtnPrimaryText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.buttonPrimaryForeground,
    },
    actionBtnSecondary: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.accentSoft,
      paddingVertical: 12,
      borderRadius: HOME_RADIUS.sm,
    },
    actionBtnSecondaryText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    actionBtnOutline: {
      flex: 0.8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      backgroundColor: 'transparent',
      borderWidth: 1.2,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : colors.cardBorder,
      paddingVertical: 12,
      borderRadius: HOME_RADIUS.sm,
    },
    actionBtnOutlineText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    historyCard: {
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 18,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    historyHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    historyTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.foreground,
    },
    emptyHistoryState: {
      alignItems: 'center',
      paddingVertical: 24,
      gap: 6,
    },
    emptyHistoryText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.foreground,
      marginTop: 4,
    },
    emptyHistorySub: {
      fontSize: 12,
      color: colors.mutedForeground,
      textAlign: 'center',
      maxWidth: 240,
    },
    linksList: {
      gap: 12,
    },
    linkItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.cardBorder,
      gap: 10,
    },
    linkItemSlug: {
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.accent,
    },
    clicksPill: {
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: HOME_RADIUS.sm,
    },
    clicksPillText: {
      fontSize: 10,
      fontWeight: '700',
      color: '#10B981',
    },
    linkItemDestination: {
      fontSize: 11.5,
      color: colors.mutedForeground,
    },
    linkItemActions: {
      flexDirection: 'row',
      gap: 4,
    },
    linkActionBtn: {
      width: 32,
      height: 32,
      borderRadius: HOME_RADIUS.button,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary,
    },
    deleteActionBtn: {
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.14)' : 'rgba(239, 68, 68, 0.10)',
    },
  });
