import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from '@/utils/haptics';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { ProductMetrics } from '@/components/ProductUI';
import { EmptyState, PrimaryButton, ScreenHeader } from '../components/ui';
import {
  SubManagerDashboardData,
  SubManagerPage,
  subManagerService,
} from '../api/subManagerService';
import { SubManagerPayoutModal } from '../components/SubManagerPayoutModal';
import { SubManagerSubscribersModal } from '../components/SubManagerSubscribersModal';

type SubSection = 'pages' | 'revenue' | 'channels';

const EMPTY_SUBMANAGER_DATA: SubManagerDashboardData = {
  tgConnected: false,
  tgPhone: null,
  tgChats: [],
  communities: [],
  pages: [],
  linkedAccount: null,
  paymentReady: false,
  paymentStatus: '',
  payments: [],
  pendingEarnings: [],
  grossSales: 0,
  netCreatorShare: 0,
  platformFees: 0,
  availableToWithdraw: 0,
  availableBatchesCount: 0,
  rollingHold: 0,
  activeSubscribers: 0,
  totalSubscribers: 0,
};

const safeHapticImpact = (style: Haptics.ImpactFeedbackStyle) => {
  if (Platform.OS === 'web') return;
  Promise.resolve(Haptics.impactAsync(style)).catch(() => {});
};

const safeHapticNotify = (type: Haptics.NotificationFeedbackType) => {
  if (Platform.OS === 'web') return;
  Promise.resolve(Haptics.notificationAsync(type)).catch(() => {});
};

interface SubManagerScreenProps {
  data?: SubManagerDashboardData;
  onOpenModal: (key: 'sub_manager_create', payload?: any) => void;
  onOpenTelegramConnect?: () => void;
  onRefresh: () => void;
}

export const SubManagerScreen: React.FC<SubManagerScreenProps> = ({
  data: rawData,
  onOpenModal,
  onOpenTelegramConnect = () => {},
  onRefresh,
}) => {
  const data = rawData ?? EMPTY_SUBMANAGER_DATA;
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [subSection, setSubSection] = useState<SubSection>('pages');
  const [txnSearch, setTxnSearch] = useState('');
  const [txnFilter, setTxnFilter] = useState<'All' | 'Success' | 'On Hold'>('All');
  const [channelTab, setChannelTab] = useState<'monetized' | 'discovered'>('monetized');
  const [channelSearch, setChannelSearch] = useState('');
  const [pageSearch, setPageSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [launchExpanded, setLaunchExpanded] = useState(false);

  // Action states
  const [togglingPageId, setTogglingPageId] = useState<string | null>(null);
  const [releasingPayout, setReleasingPayout] = useState(false);
  const [syncingChats, setSyncingChats] = useState(false);
  const [verifyingChatId, setVerifyingChatId] = useState<string | number | null>(null);

  // Modals
  const [payoutModalVisible, setPayoutModalVisible] = useState(false);
  const [subsModal, setSubsModal] = useState<{ visible: boolean; pageId?: string; pageTitle?: string }>({
    visible: false,
  });
  const [qrModal, setQrModal] = useState<{ visible: boolean; url: string; title: string }>({
    visible: false,
    url: '',
    title: '',
  });
  const [overflowPage, setOverflowPage] = useState<SubManagerPage | null>(null);
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualChatId, setManualChatId] = useState('');
  const [manualInviteLink, setManualInviteLink] = useState('');
  const [savingManual, setSavingManual] = useState(false);

  const card = { backgroundColor: colors.card, borderColor: colors.cardBorder };
  const txt = { color: colors.text };
  const border = { borderColor: colors.border };

  // Launch readiness calculation (4 steps)
  const step1Done = data.tgConnected;
  const step2Done = data.communities.length > 0;
  const step3Done = data.paymentReady;
  const step4Done = data.pages.length > 0;
  const completedSteps = [step1Done, step2Done, step3Done, step4Done].filter(Boolean).length;
  const readinessPct = completedSteps * 25;

  const nextStepAction = useMemo(() => {
    if (!step1Done) {
      return { label: 'Link Telegram', onPress: onOpenTelegramConnect };
    }
    if (!step2Done) {
      return { label: 'Verify Channel Bot', onPress: () => setSubSection('channels') };
    }
    if (!step3Done) {
      return { label: 'Connect Bank KYC', onPress: () => setPayoutModalVisible(true) };
    }
    if (!step4Done) {
      return { label: 'Create Page', onPress: () => onOpenModal('sub_manager_create') };
    }
    return { label: 'View Subscribers', onPress: () => setSubsModal({ visible: true }) };
  }, [step1Done, step2Done, step3Done, step4Done, onOpenTelegramConnect, onOpenModal]);

  const managedChatIds = useMemo(
    () => new Set(data.communities.map((c) => String(c.telegram_chat_id))),
    [data.communities]
  );

  const discoveredChannels = useMemo(
    () => data.tgChats.filter((c) => !managedChatIds.has(String(c.chat_id))),
    [data.tgChats, managedChatIds]
  );

  const filteredPages = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    if (!q) return data.pages;
    return data.pages.filter(
      (pg) =>
        (pg.title || '').toLowerCase().includes(q) ||
        (pg.slug || '').toLowerCase().includes(q)
    );
  }, [data.pages, pageSearch]);

  const filteredMonetized = useMemo(() => {
    const q = channelSearch.trim().toLowerCase();
    if (!q) return data.communities;
    return data.communities.filter(
      (ch) =>
        (ch.title || '').toLowerCase().includes(q) ||
        String(ch.telegram_chat_id || '').includes(q)
    );
  }, [data.communities, channelSearch]);

  const filteredDiscovered = useMemo(() => {
    const q = channelSearch.trim().toLowerCase();
    if (!q) return discoveredChannels;
    return discoveredChannels.filter(
      (ch) =>
        (ch.chat_title || '').toLowerCase().includes(q) ||
        String(ch.chat_id || '').includes(q)
    );
  }, [discoveredChannels, channelSearch]);

  const filteredTxns = useMemo(() => {
    const q = txnSearch.trim().toLowerCase();
    return data.payments.filter((tx) => {
      const pid = (tx.razorpay_payment_id || tx.id || '').toLowerCase();
      const matchSearch = !q || pid.includes(q);
      const st = (tx.status || '').toUpperCase();
      const tst = (tx.transfer_status || '').toUpperCase();
      const matchFilter =
        txnFilter === 'All' ||
        (txnFilter === 'Success' && (st === 'SUCCESS' || st === 'CAPTURED')) ||
        (txnFilter === 'On Hold' && (st === 'PENDING' || tst === 'ON_HOLD'));
      return matchSearch && matchFilter;
    });
  }, [data.payments, txnSearch, txnFilter]);

  const handleCopy = async (text: string, id: string, label = 'Copied to clipboard') => {
    safeHapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    await Clipboard.setStringAsync(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
    if (Platform.OS === 'web') {
      Alert.alert('Copied', label);
    }
  };

  const handleTogglePage = async (page: SubManagerPage) => {
    try {
      setTogglingPageId(page.id);
      safeHapticImpact(Haptics.ImpactFeedbackStyle.Light);
      await subManagerService.togglePageActive(page.id, page.is_active);
      onRefresh();
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Could not update page status.');
    } finally {
      setTogglingPageId(null);
    }
  };

  const handleDeletePage = (page: SubManagerPage) => {
    Alert.alert(
      'Delete Subscription Page',
      `Delete "${page.title}"? Associated plans and checkout links will be removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await subManagerService.deleteLandingPage(page.id);
              safeHapticNotify(Haptics.NotificationFeedbackType.Success);
              onRefresh();
            } catch (err: any) {
              Alert.alert('Delete Failed', err?.message || 'Could not delete page.');
            }
          },
        },
      ]
    );
  };

  const handleReleasePayout = async () => {
    if (!data.paymentReady) {
      Alert.alert(
        'Bank Setup Required',
        'Please connect and verify your Razorpay payout bank account before withdrawing.',
        [{ text: 'Setup Bank', onPress: () => setPayoutModalVisible(true) }, { text: 'Cancel', style: 'cancel' }]
      );
      return;
    }
    if (data.availableToWithdraw <= 0) {
      Alert.alert(
        'No Cleared Balance',
        'You do not have any funds that have cleared the 24-hour security hold yet.'
      );
      return;
    }
    try {
      setReleasingPayout(true);
      safeHapticImpact(Haptics.ImpactFeedbackStyle.Medium);
      await subManagerService.releasePayout();
      safeHapticNotify(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Payout Initiated',
        `Withdrawal of ₹${data.availableToWithdraw.toLocaleString('en-IN')} has been initiated to your bank account.`
      );
      onRefresh();
    } catch (err: any) {
      Alert.alert('Withdrawal Failed', err?.message || 'Could not process withdrawal.');
    } finally {
      setReleasingPayout(false);
    }
  };

  const handleSyncChats = async () => {
    try {
      setSyncingChats(true);
      const res = await subManagerService.syncTelegramChats();
      Alert.alert('Synced', `Synced ${res?.count || res?.synced || 0} Telegram channels.`);
      onRefresh();
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Could not sync Telegram channels.');
    } finally {
      setSyncingChats(false);
    }
  };

  const handleVerifyBotAdmin = async (chat: { title: string; telegram_chat_id: number | string; photo_url?: string | null }) => {
    try {
      setVerifyingChatId(chat.telegram_chat_id);
      const res = await subManagerService.verifyAndActivateChannel(chat);
      if (!res.isAdmin) {
        Alert.alert(
          'Bot Not Admin Yet',
          `${res.message}\n\n1. Open "${chat.title}" in Telegram\n2. Add @Gapsubmanagerbot as Administrator\n3. Grant Invite & Remove permissions\n4. Tap Verify again.`
        );
        return;
      }
      safeHapticNotify(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Channel Activated', `"${chat.title}" is now verified with @Gapsubmanagerbot.`);
      onRefresh();
    } catch (err: any) {
      Alert.alert('Verification Error', err?.message || 'Could not verify bot admin rights.');
    } finally {
      setVerifyingChatId(null);
    }
  };

  const handleRemoveChannel = (commId: number, title: string) => {
    Alert.alert('Remove Channel', `Remove "${title}" from SubManager?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await subManagerService.removeChannel(commId);
            onRefresh();
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Could not remove channel.');
          }
        },
      },
    ]);
  };

  const handleSaveManualChannel = async () => {
    if (!manualTitle.trim() || !manualChatId.trim()) {
      Alert.alert('Missing Fields', 'Please enter both Channel Title and Chat ID.');
      return;
    }
    try {
      setSavingManual(true);
      await subManagerService.addManualChannel({
        title: manualTitle,
        chatId: manualChatId,
        inviteLink: manualInviteLink,
      });
      setManualModalVisible(false);
      setManualTitle('');
      setManualChatId('');
      setManualInviteLink('');
      onRefresh();
    } catch (err: any) {
      Alert.alert('Failed', err?.message || 'Could not add channel.');
    } finally {
      setSavingManual(false);
    }
  };

  const SUB_CATEGORIES: {
    key: SubSection;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    count?: number | null;
  }[] = [
    { key: 'pages', label: 'Pages', icon: 'globe-outline', count: data.pages.length },
    { key: 'revenue', label: 'Revenue & KYC', icon: 'cash-outline' },
    { key: 'channels', label: 'Channels', icon: 'megaphone-outline', count: data.communities.length },
  ];

  return (
    <>
      <ScreenHeader
        title="Subscriptions"
        subtitle="Paid Telegram communities and checkout pages."
        rightAction={
          <PrimaryButton
            label="New Page"
            icon="add"
            compact
            onPress={() => onOpenModal('sub_manager_create')}
          />
        }
      />

      <ProductMetrics
        items={[
          { label: 'Gross revenue', value: `₹${Math.round(data.grossSales).toLocaleString('en-IN')}` },
          { label: 'Active subs', value: String(data.activeSubscribers) },
          { label: 'Live pages', value: String(data.pages.length) },
        ]}
      />

      {/* Interactive Launch Readiness Banner */}
      <Pressable
        style={[styles.launchBanner, { backgroundColor: colors.card, borderColor: colors.cardBorder, borderWidth: 1, marginBottom: launchExpanded ? 8 : 16 }]}
        onPress={() => {
          safeHapticImpact(Haptics.ImpactFeedbackStyle.Light);
          setLaunchExpanded(!launchExpanded);
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <View style={[styles.sectionIconCircle, { backgroundColor: readinessPct === 100 ? 'rgba(16,185,129,0.12)' : 'rgba(99,102,241,0.12)' }]}>
            <Ionicons name="rocket-outline" size={15} color={readinessPct === 100 ? '#10B981' : '#6366F1'} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.launchTitle, txt]}>Launch Readiness</Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>
              {completedSteps} of 4 setup steps complete
            </Text>
          </View>
          <View style={[styles.readyBadge, { backgroundColor: readinessPct === 100 ? '#10B981' : '#6366F1' }]}>
            <Text style={styles.readyBadgeText}>{readinessPct}%</Text>
          </View>
        </View>
        <Ionicons name={launchExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSecondary} style={{ marginLeft: 8 }} />
      </Pressable>

      {launchExpanded && (
        <View style={[styles.launchExpanded, { backgroundColor: colors.card, borderColor: colors.cardBorder, marginBottom: 16 }]}>
          {[
            { label: '1. Link Telegram Owner Account', done: step1Done, onPress: onOpenTelegramConnect },
            { label: '2. Add @Gapsubmanagerbot as Admin', done: step2Done, onPress: () => setSubSection('channels') },
            { label: '3. Connect Razorpay Payout Bank KYC', done: step3Done, onPress: () => setPayoutModalVisible(true) },
            { label: '4. Publish First Subscription Page', done: step4Done, onPress: () => onOpenModal('sub_manager_create') },
          ].map((item, i) => (
            <Pressable key={i} onPress={item.onPress} style={styles.launchItem}>
              <Ionicons
                name={item.done ? 'checkmark-circle' : 'ellipse-outline'}
                size={17}
                color={item.done ? '#10B981' : '#F59E0B'}
              />
              <Text style={[styles.launchItemText, txt, { flex: 1 }]}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
            </Pressable>
          ))}
          <Pressable
            onPress={nextStepAction.onPress}
            style={[styles.primaryBtn, { backgroundColor: colors.buttonPrimary, marginTop: 6, paddingVertical: 10, borderRadius: HOME_RADIUS.button }]}
          >
            <Text style={{ color: colors.buttonPrimaryForeground, fontSize: 12, fontWeight: '700' }}>{nextStepAction.label}</Text>
            <Ionicons name="arrow-forward" size={14} color={colors.buttonPrimaryForeground} />
          </Pressable>
        </View>
      )}

      {/* Section Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
      >
        {SUB_CATEGORIES.map((tab) => {
          const isSelected = subSection === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                safeHapticImpact(Haptics.ImpactFeedbackStyle.Light);
                setSubSection(tab.key);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: HOME_RADIUS.sm,
                backgroundColor: isSelected ? colors.buttonPrimary : colors.card,
                borderWidth: 1,
                borderColor: isSelected ? colors.buttonPrimary : colors.cardBorder,
              }}
            >
              <Ionicons name={tab.icon} size={14} color={isSelected ? colors.buttonPrimaryForeground : colors.textSecondary} />
              <Text style={{ fontSize: 13, fontWeight: '600', color: isSelected ? colors.buttonPrimaryForeground : colors.text }}>
                {tab.label}
              </Text>
              {tab.count !== undefined && tab.count !== null && (
                <View
                  style={{
                    paddingHorizontal: 6,
                    paddingVertical: 1,
                    borderRadius: HOME_RADIUS.pill,
                    backgroundColor: isSelected
                      ? (isDark ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.22)')
                      : colors.backgroundSecondary,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '700', color: isSelected ? colors.buttonPrimaryForeground : colors.textSecondary }}>
                    {tab.count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => setSubsModal({ visible: true })}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: HOME_RADIUS.sm,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.cardBorder,
          }}
        >
          <Ionicons name="people-outline" size={14} color={colors.textSecondary} />
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>
            Subscribers ({data.totalSubscribers})
          </Text>
        </Pressable>
      </ScrollView>

      {/* ── PAGES TAB ─────────────────────────────────────────────────────────── */}
      {subSection === 'pages' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.searchBox, card]}>
            <Ionicons name="search" size={15} color={colors.textSecondary} />
            <TextInput
              style={{ flex: 1, fontSize: 13, color: colors.text, paddingVertical: 10 }}
              placeholder="Search checkout pages..."
              placeholderTextColor={colors.textSecondary}
              value={pageSearch}
              onChangeText={setPageSearch}
            />
          </View>

          <FlatList
            data={filteredPages}
            keyExtractor={(page) => String(page.id)}
            scrollEnabled={false}
            renderItem={({ item: page }) => {
              const promoText = `Join ${page.title} on Telegram!\n\nGet instant private access here:\n${page.url}\n\nAutomated entry via @Gapsubmanagerbot`;
              return (
                <View
                  style={{
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    borderRadius: HOME_RADIUS.large,
                    padding: 16,
                    marginBottom: 12,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <View
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: HOME_RADIUS.card,
                          backgroundColor: page.is_active ? 'rgba(16,185,129,0.12)' : 'rgba(148,163,184,0.12)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="globe-outline" size={18} color={page.is_active ? '#10B981' : '#94A3B8'} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                          {page.title}
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.primary, marginTop: 1 }} numberOfLines={1}>
                          /p/{page.slug} · {page.subscribers_count} members · {page.plans?.length || 0} plans
                        </Text>
                      </View>
                    </View>

                    {togglingPageId === page.id ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Switch
                        value={Boolean(page.is_active)}
                        onValueChange={() => handleTogglePage(page)}
                        trackColor={{ false: '#CBD5E1', true: '#10B981' }}
                      />
                    )}
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Pressable
                      style={[styles.pageBtn, { backgroundColor: colors.buttonPrimary }]}
                      onPress={() => Linking.openURL(page.url).catch(() => {})}
                    >
                      <Ionicons name="open-outline" size={14} color={colors.buttonPrimaryForeground} />
                      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.buttonPrimaryForeground }}>Open</Text>
                    </Pressable>

                    <Pressable
                      style={[styles.pageBtn, { backgroundColor: colors.backgroundSecondary, borderWidth: 1, borderColor: colors.cardBorder }]}
                      onPress={() => handleCopy(page.url, page.id, 'Checkout link copied')}
                    >
                      <Ionicons name={copiedId === page.id ? 'checkmark' : 'copy-outline'} size={14} color={colors.text} />
                      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.text }}>
                        {copiedId === page.id ? 'Copied' : 'Copy'}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.pageBtn,
                        {
                          flex: 0.42,
                          backgroundColor: colors.backgroundSecondary,
                          borderWidth: 1,
                          borderColor: colors.cardBorder,
                        },
                      ]}
                      onPress={() => setOverflowPage(page)}
                      accessibilityLabel={`More actions for ${page.title}`}
                    >
                      <Ionicons name="ellipsis-horizontal" size={16} color={colors.text} />
                    </Pressable>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={[styles.sectionCard, card, { alignItems: 'center', paddingVertical: 28 }]}>
                <Ionicons name="globe-outline" size={30} color={colors.textSecondary} />
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700', marginTop: 8 }}>
                  No subscription pages yet
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4, textAlign: 'center' }}>
                  Create a hosted checkout page to start accepting paid Telegram subscribers.
                </Text>
              </View>
            }
          />

          <Pressable
            style={[styles.primaryBtn, { backgroundColor: colors.buttonPrimary, borderRadius: HOME_RADIUS.button }]}
            onPress={() => onOpenModal('sub_manager_create')}
          >
            <Ionicons name="add" size={16} color={colors.buttonPrimaryForeground} />
            <Text style={[styles.primaryBtnText, { color: colors.buttonPrimaryForeground }]}>Create New Subscription Page</Text>
          </Pressable>
        </View>
      )}

      {/* ── REVENUE & KYC TAB ─────────────────────────────────────────────────── */}
      {subSection === 'revenue' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.sectionCard, card]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(99,102,241,0.12)' }]}>
                <Ionicons name="wallet-outline" size={16} color="#6366F1" />
              </View>
              <Text style={[styles.sectionTitle, txt]}>Financial Hub</Text>
            </View>

            {[
              { label: 'Gross Sales', val: `₹${Math.round(data.grossSales).toLocaleString('en-IN')}`, color: '#6366F1' },
              { label: 'Net Creator Share (90%)', val: `₹${Math.round(data.netCreatorShare).toLocaleString('en-IN')}`, color: '#10B981' },
              { label: 'Available to Withdraw', val: `₹${Math.round(data.availableToWithdraw).toLocaleString('en-IN')}`, color: '#10B981' },
              { label: '24-Hour Rolling Hold', val: `₹${Math.round(data.rollingHold).toLocaleString('en-IN')}`, color: '#F59E0B' },
            ].map((row, i) => (
              <View key={i} style={[styles.finRow, border]}>
                <Text style={[styles.finLabel, txt]}>{row.label}</Text>
                <Text style={[styles.finVal, { color: row.color }]}>{row.val}</Text>
              </View>
            ))}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Pressable
                onPress={handleReleasePayout}
                disabled={releasingPayout || data.availableToWithdraw <= 0}
                style={[
                  styles.primaryBtn,
                  {
                    flex: 1,
                    backgroundColor: data.availableToWithdraw > 0 ? colors.buttonPrimary : colors.backgroundSecondary,
                    borderRadius: HOME_RADIUS.button,
                    paddingVertical: 11,
                  },
                ]}
              >
                {releasingPayout ? (
                  <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
                ) : (
                  <>
                    <Ionicons
                      name="arrow-down-circle-outline"
                      size={16}
                      color={data.availableToWithdraw > 0 ? colors.buttonPrimaryForeground : colors.textSecondary}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: data.availableToWithdraw > 0 ? colors.buttonPrimaryForeground : colors.textSecondary,
                      }}
                    >
                      Withdraw ₹{Math.round(data.availableToWithdraw).toLocaleString('en-IN')}
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => setPayoutModalVisible(true)}
                style={[
                  styles.primaryBtn,
                  {
                    flex: 1,
                    backgroundColor: colors.backgroundSecondary,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    borderRadius: HOME_RADIUS.sm,
                    paddingVertical: 11,
                  },
                ]}
              >
                <Ionicons name="business-outline" size={16} color={colors.text} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text }}>
                  {data.paymentReady ? 'Manage Bank' : 'Connect Bank'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Bank Account & KYC */}
          <View style={[styles.sectionCard, card]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIconCircle, { backgroundColor: data.paymentReady ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)' }]}>
                <Ionicons
                  name={data.paymentReady ? 'shield-checkmark-outline' : 'alert-circle-outline'}
                  size={16}
                  color={data.paymentReady ? '#10B981' : '#F59E0B'}
                />
              </View>
              <Text style={[styles.sectionTitle, txt]}>Bank Account & KYC</Text>
              <Pressable onPress={() => setPayoutModalVisible(true)}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                  {data.linkedAccount ? 'Edit' : 'Setup'}
                </Text>
              </Pressable>
            </View>

            {data.linkedAccount ? (
              <View style={{ gap: 8 }}>
                {[
                  { icon: 'business-outline', label: data.linkedAccount.business_name, sub: 'Business / Creator' },
                  {
                    icon: 'shield-checkmark-outline',
                    label: data.paymentReady ? 'Active & Verified' : data.paymentStatus || 'Pending Verification',
                    sub: 'Razorpay Route Status',
                  },
                  {
                    icon: 'card-outline',
                    label: data.linkedAccount.bank_account_number
                      ? `A/C •••• ${data.linkedAccount.bank_account_number.slice(-4)} (${data.linkedAccount.bank_ifsc_code || ''})`
                      : 'Direct Bank Settlement (IMPS)',
                    sub: 'Payout Account',
                  },
                ].map((item, i) => (
                  <View key={i} style={styles.kycRow}>
                    <View style={[styles.kycIconCircle, { backgroundColor: 'rgba(16,185,129,0.1)' }]}>
                      <Ionicons name={item.icon as any} size={14} color="#10B981" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.kycLabel, txt]}>{item.label}</Text>
                      <Text style={[styles.kycSub, { color: colors.textSecondary }]}>{item.sub}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <Pressable
                onPress={() => setPayoutModalVisible(true)}
                style={{
                  padding: 14,
                  borderRadius: HOME_RADIUS.button,
                  backgroundColor: 'rgba(245,158,11,0.1)',
                  borderWidth: 1,
                  borderColor: 'rgba(245,158,11,0.25)',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#B45309' }}>
                  Connect your Razorpay payout bank account
                </Text>
                <Text style={{ fontSize: 12, color: '#B45309', marginTop: 3 }}>
                  Tap here to submit bank & KYC details to enable subscriber checkouts.
                </Text>
              </Pressable>
            )}
          </View>

          {/* Transactions */}
          <View style={[styles.sectionCard, card]}>
            <View style={[styles.sectionHeader, { marginBottom: 10 }]}>
              <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(108,85,197,0.12)' }]}>
                <Ionicons name="receipt-outline" size={16} color="#6C55C5" />
              </View>
              <Text style={[styles.sectionTitle, txt]}>Transaction History</Text>
            </View>

            <View style={[styles.searchBox, { backgroundColor: colors.backgroundSecondary, borderColor: colors.cardBorder, marginBottom: 10 }]}>
              <Ionicons name="search" size={15} color={colors.textSecondary} />
              <TextInput
                style={{ flex: 1, fontSize: 13, color: colors.text, paddingVertical: 8 }}
                placeholder="Search payment ID..."
                placeholderTextColor={colors.textSecondary}
                value={txnSearch}
                onChangeText={setTxnSearch}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(['All', 'Success', 'On Hold'] as const).map((f) => (
                  <Pressable
                    key={f}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: txnFilter === f ? colors.buttonPrimary : colors.backgroundSecondary,
                        borderColor: txnFilter === f ? colors.buttonPrimary : colors.cardBorder,
                      },
                    ]}
                    onPress={() => setTxnFilter(f)}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: txnFilter === f ? colors.buttonPrimaryForeground : colors.text }}>
                      {f}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <FlatList
              data={filteredTxns}
              keyExtractor={(tx) => String(tx.id)}
              scrollEnabled={false}
              renderItem={({ item: tx }) => {
                const paymentId = tx.razorpay_payment_id || tx.id;
                const formattedDate = tx.created_at
                  ? new Date(tx.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Recent';
                const statusVal = (tx.status || 'SUCCESS').toUpperCase();
                return (
                  <View style={[styles.txnRow, { backgroundColor: colors.backgroundSecondary }]}>
                    <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                      <Text style={[styles.txnId, txt]} numberOfLines={1}>
                        {paymentId}
                      </Text>
                      <Text style={styles.txnDate} numberOfLines={1}>
                        {formattedDate}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Text style={[styles.txnAmount, { color: '#10B981' }]}>₹{tx.amount}</Text>
                      <View
                        style={[
                          styles.txnStatusBadge,
                          statusVal === 'SUCCESS' ? styles.txnStatusSuccess : styles.txnStatusPending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.txnStatusText,
                            { color: statusVal === 'SUCCESS' ? '#10B981' : '#F59E0B' },
                          ]}
                        >
                          {statusVal}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <Ionicons name="receipt-outline" size={24} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 6, fontWeight: '600' }}>
                    No transactions found
                  </Text>
                </View>
              }
            />
          </View>
        </View>
      )}

      {/* ── CHANNELS TAB ──────────────────────────────────────────────────────── */}
      {subSection === 'channels' && (
        <View style={{ gap: 12 }}>
          {/* Telegram Connection & Sync Bar */}
          <View style={[styles.sectionCard, card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                  {data.tgConnected ? `Telegram Linked (${data.tgPhone || 'Active'})` : 'Telegram Not Linked'}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                  Add @Gapsubmanagerbot as Admin in your private channels.
                </Text>
              </View>
              {data.tgConnected ? (
                <Pressable
                  onPress={handleSyncChats}
                  disabled={syncingChats}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: HOME_RADIUS.sm,
                    backgroundColor: colors.buttonPrimary,
                  }}
                >
                  {syncingChats ? (
                    <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
                  ) : (
                    <>
                      <Ionicons name="sync" size={14} color={colors.buttonPrimaryForeground} />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.buttonPrimaryForeground }}>Sync</Text>
                    </>
                  )}
                </Pressable>
              ) : (
                <Pressable
                  onPress={onOpenTelegramConnect}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: HOME_RADIUS.sm,
                    backgroundColor: colors.buttonPrimary,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.buttonPrimaryForeground }}>Connect</Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={[styles.sectionCard, card]}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              {(['monetized', 'discovered'] as const).map((t) => (
                <Pressable
                  key={t}
                  style={[
                    styles.chanTab,
                    { backgroundColor: channelTab === t ? colors.buttonPrimary : colors.backgroundSecondary },
                  ]}
                  onPress={() => setChannelTab(t)}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: channelTab === t ? colors.buttonPrimaryForeground : colors.text,
                    }}
                  >
                    {t === 'monetized'
                      ? `Verified (${filteredMonetized.length})`
                      : `Discovered (${filteredDiscovered.length})`}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <View style={[styles.searchBox, { backgroundColor: colors.backgroundSecondary, borderColor: colors.cardBorder, flex: 1 }]}>
                <Ionicons name="search" size={15} color={colors.textSecondary} />
                <TextInput
                  style={{ flex: 1, fontSize: 13, color: colors.text, paddingVertical: 8 }}
                  placeholder="Search channels..."
                  placeholderTextColor={colors.textSecondary}
                  value={channelSearch}
                  onChangeText={setChannelSearch}
                />
              </View>
              <Pressable
                onPress={() => setManualModalVisible(true)}
                style={{
                  paddingHorizontal: 12,
                  borderRadius: HOME_RADIUS.sm,
                  backgroundColor: colors.backgroundSecondary,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="add" size={18} color={colors.text} />
              </Pressable>
            </View>

            {channelTab === 'monetized' ? (
              <FlatList
                data={filteredMonetized}
                keyExtractor={(ch) => String(ch.id)}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                renderItem={({ item: ch }) => (
                  <View style={[styles.chanCard, { backgroundColor: colors.backgroundSecondary }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={styles.chanAvatar}>
                        <Text style={styles.chanAvatarText}>{(ch.title || 'C').charAt(0).toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.chanTitle, txt]} numberOfLines={1}>
                          {ch.title}
                        </Text>
                        <Text style={styles.chanId}>ID: {ch.telegram_chat_id}</Text>
                      </View>
                      <View style={styles.botActiveBadge}>
                        <Ionicons name="checkmark" size={12} color="#10B981" />
                        <Text style={{ fontSize: 10, fontWeight: '700', color: '#10B981' }}>Bot Active</Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                      <Pressable
                        style={[styles.chanActionBtn, border]}
                        onPress={() => handleVerifyBotAdmin({ title: ch.title, telegram_chat_id: ch.telegram_chat_id, photo_url: ch.photo_url })}
                        disabled={verifyingChatId === ch.telegram_chat_id}
                      >
                        <Ionicons name="sync" size={12} color={colors.textSecondary} />
                        <Text style={[styles.chanActionBtnText, txt]}>
                          {verifyingChatId === ch.telegram_chat_id ? 'Checking...' : 'Re-verify'}
                        </Text>
                      </Pressable>
                      <Pressable
                        style={[styles.chanActionBtn, { borderColor: 'rgba(239,68,68,0.3)' }]}
                        onPress={() => handleRemoveChannel(ch.id, ch.title)}
                      >
                        <Ionicons name="trash-outline" size={12} color="#EF4444" />
                        <Text style={{ fontSize: 11, fontWeight: '600', color: '#EF4444' }}>Remove</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.createPageBtn, { backgroundColor: colors.buttonPrimary }]}
                        onPress={() => onOpenModal('sub_manager_create', { community_id: ch.id })}
                      >
                        <Text style={[styles.createPageBtnText, { color: colors.buttonPrimaryForeground }]}>Create Page →</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
                ListEmptyComponent={
                  <View style={[styles.chanCard, { backgroundColor: colors.backgroundSecondary, alignItems: 'center', paddingVertical: 20 }]}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                      No verified channels yet. Switch to Discovered or tap + to add one.
                    </Text>
                  </View>
                }
              />
            ) : (
              <FlatList
                data={filteredDiscovered}
                keyExtractor={(disc) => String(disc.chat_id)}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                renderItem={({ item: disc }) => (
                  <View style={[styles.chanCard, { backgroundColor: colors.backgroundSecondary }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={[styles.chanAvatar, { backgroundColor: '#F0EEF8' }]}>
                        <Text style={[styles.chanAvatarText, { color: '#6C55C5' }]}>
                          {(disc.chat_title || 'C').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.chanTitle, txt]} numberOfLines={1}>
                          {disc.chat_title}
                        </Text>
                        <Text style={styles.chanId}>
                          ID: {disc.chat_id} · {disc.chat_type}
                        </Text>
                      </View>
                      <Pressable
                        style={[styles.createPageBtn, { backgroundColor: colors.buttonPrimary }]}
                        onPress={() =>
                          handleVerifyBotAdmin({
                            title: disc.chat_title,
                            telegram_chat_id: disc.chat_id,
                            photo_url: disc.photo_url,
                          })
                        }
                        disabled={verifyingChatId === disc.chat_id}
                      >
                        {verifyingChatId === disc.chat_id ? (
                          <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
                        ) : (
                          <>
                            <Ionicons name="shield-checkmark-outline" size={13} color={colors.buttonPrimaryForeground} />
                            <Text style={[styles.createPageBtnText, { color: colors.buttonPrimaryForeground }]}>Verify Bot</Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  </View>
                )}
                ListEmptyComponent={
                  <View style={[styles.chanCard, { backgroundColor: colors.backgroundSecondary, alignItems: 'center', paddingVertical: 20 }]}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                      {data.tgConnected
                        ? 'All synced channels are verified, or tap Sync above.'
                        : 'Connect your Telegram account to discover owned channels.'}
                    </Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      )}

      {/* Modals */}
      <SubManagerPayoutModal
        visible={payoutModalVisible}
        onClose={() => setPayoutModalVisible(false)}
        linkedAccount={data.linkedAccount}
        onSuccess={onRefresh}
      />

      <SubManagerSubscribersModal
        visible={subsModal.visible}
        onClose={() => setSubsModal({ visible: false })}
        pageId={subsModal.pageId}
        pageTitle={subsModal.pageTitle}
      />

      {/* QR Code Modal */}
      <Modal
        visible={qrModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModal({ visible: false, url: '', title: '' })}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setQrModal({ visible: false, url: '', title: '' })}
        >
          <Pressable style={[styles.qrCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 4 }}>
              {qrModal.title}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 16 }}>
              Scan to open checkout page
            </Text>
            <View style={{ padding: 14, backgroundColor: '#FFFFFF', borderRadius: HOME_RADIUS.large }}>
              {qrModal.url ? <QRCode value={qrModal.url} size={180} /> : null}
            </View>
            <Text style={{ fontSize: 11, color: colors.primary, marginTop: 12 }} numberOfLines={1}>
              {qrModal.url}
            </Text>
            <Pressable
              onPress={() => setQrModal({ visible: false, url: '', title: '' })}
              style={[styles.primaryBtn, { backgroundColor: colors.buttonPrimary, width: '100%', marginTop: 16, borderRadius: HOME_RADIUS.button }]}
            >
              <Text style={[styles.primaryBtnText, { color: colors.buttonPrimaryForeground }]}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Subscription Card Overflow Menu */}
      <Modal
        visible={Boolean(overflowPage)}
        transparent
        animationType="fade"
        onRequestClose={() => setOverflowPage(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setOverflowPage(null)}
        >
          <Pressable
            style={[
              styles.qrCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.cardBorder,
                width: '88%',
                maxWidth: 360,
                alignItems: 'stretch',
                gap: 8,
              },
            ]}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 }} numberOfLines={1}>
              {overflowPage?.title}
            </Text>
            {[
              {
                label: 'QR Code',
                icon: 'qr-code-outline' as const,
                onPress: () => {
                  if (!overflowPage) return;
                  const target = overflowPage;
                  setOverflowPage(null);
                  setQrModal({ visible: true, url: target.url, title: target.title });
                },
              },
              {
                label: 'Copy Promo Text',
                icon: 'share-social-outline' as const,
                onPress: () => {
                  if (!overflowPage) return;
                  const target = overflowPage;
                  const promo = `Join ${target.title} on Telegram!\n\nGet instant private access here:\n${target.url}\n\nAutomated entry via @Gapsubmanagerbot`;
                  setOverflowPage(null);
                  handleCopy(promo, `promo_${target.id}`, 'Promo text copied');
                },
              },
              {
                label: 'Edit Page',
                icon: 'create-outline' as const,
                onPress: () => {
                  if (!overflowPage) return;
                  const target = overflowPage;
                  setOverflowPage(null);
                  onOpenModal('sub_manager_create', target);
                },
              },
              {
                label: 'Members',
                icon: 'people-outline' as const,
                onPress: () => {
                  if (!overflowPage) return;
                  const target = overflowPage;
                  setOverflowPage(null);
                  setSubsModal({ visible: true, pageId: target.id, pageTitle: target.title });
                },
              },
            ].map((action) => (
              <Pressable
                key={action.label}
                onPress={action.onPress}
                style={{
                  minHeight: 44,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 12,
                  borderRadius: HOME_RADIUS.sm,
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <Ionicons name={action.icon} size={18} color={colors.text} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>
                  {action.label}
                </Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => {
                if (!overflowPage) return;
                const target = overflowPage;
                setOverflowPage(null);
                handleDeletePage(target);
              }}
              style={{
                minHeight: 44,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingHorizontal: 12,
                borderRadius: HOME_RADIUS.sm,
                backgroundColor: 'rgba(239,68,68,0.1)',
              }}
            >
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#EF4444' }}>
                Delete Page
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Manual Channel Add Modal */}
      <Modal
        visible={manualModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setManualModalVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setManualModalVisible(false)}>
          <Pressable style={[styles.manualCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 4 }}>
              Add Channel Manually
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 14 }}>
              Ensure @Gapsubmanagerbot is added as Admin in the channel.
            </Text>

            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary, marginBottom: 4 }}>
              Channel Title *
            </Text>
            <TextInput
              value={manualTitle}
              onChangeText={setManualTitle}
              placeholder="e.g. VIP Nifty Calls"
              placeholderTextColor={colors.textSecondary}
              style={[styles.manualInput, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
            />

            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary, marginBottom: 4, marginTop: 10 }}>
              Telegram Chat ID *
            </Text>
            <TextInput
              value={manualChatId}
              onChangeText={setManualChatId}
              placeholder="-1001234567890"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numbers-and-punctuation"
              style={[styles.manualInput, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
            />

            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary, marginBottom: 4, marginTop: 10 }}>
              Invite Link (Optional)
            </Text>
            <TextInput
              value={manualInviteLink}
              onChangeText={setManualInviteLink}
              placeholder="https://t.me/+..."
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              style={[styles.manualInput, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Pressable
                onPress={() => setManualModalVisible(false)}
                style={[styles.pageBtn, { backgroundColor: colors.backgroundSecondary, borderWidth: 1, borderColor: colors.cardBorder }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveManualChannel}
                disabled={savingManual}
                style={[styles.pageBtn, { backgroundColor: colors.buttonPrimary }]}
              >
                {savingManual ? (
                  <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
                ) : (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.buttonPrimaryForeground }}>Save Channel</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  sectionIconCircle: { width: 32, height: 32, borderRadius: HOME_RADIUS.button, alignItems: 'center', justifyContent: 'center' },
  launchBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: HOME_RADIUS.large,
  },
  launchTitle: { fontSize: 13, fontWeight: '700' },
  readyBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: HOME_RADIUS.button },
  readyBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  launchExpanded: { borderRadius: HOME_RADIUS.large, borderWidth: 1, padding: 14, gap: 10 },
  launchItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 },
  launchItemText: { fontSize: 13, fontWeight: '600' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 12,
    borderWidth: 1,
    minHeight: 44,
  },
  pageBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: HOME_RADIUS.sm,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    minHeight: 44,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  sectionCard: { padding: 16, borderRadius: HOME_RADIUS.large, borderWidth: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  finRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  finLabel: { fontSize: 12, fontWeight: '600' },
  finVal: { fontSize: 15, fontWeight: '800' },
  kycRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kycIconCircle: { width: 32, height: 32, borderRadius: HOME_RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  kycLabel: { fontSize: 13, fontWeight: '600' },
  kycSub: { fontSize: 11, marginTop: 1 },
  filterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: HOME_RADIUS.large, borderWidth: 1 },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: HOME_RADIUS.button,
    marginBottom: 6,
  },
  txnId: { fontSize: 12, fontWeight: '700' },
  txnDate: { fontSize: 10, color: '#64748B', marginTop: 1 },
  txnAmount: { fontSize: 14, fontWeight: '800' },
  txnStatusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: HOME_RADIUS.sm },
  txnStatusSuccess: { backgroundColor: 'rgba(16,185,129,0.12)' },
  txnStatusPending: { backgroundColor: 'rgba(245,158,11,0.12)' },
  txnStatusText: { fontSize: 9, fontWeight: '800' },
  chanTab: { flex: 1, paddingVertical: 9, borderRadius: HOME_RADIUS.button, alignItems: 'center' },
  chanCard: { padding: 12, borderRadius: HOME_RADIUS.card },
  chanAvatar: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: '#6C55C5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chanAvatarText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  chanTitle: { fontSize: 13, fontWeight: '700' },
  chanId: { fontSize: 11, color: '#64748B', marginTop: 1 },
  botActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16,185,129,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.sm,
  },
  chanActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  chanActionBtnText: { fontSize: 11, fontWeight: '600' },
  createPageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#111111',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.sm,
    marginLeft: 'auto',
  },
  createPageBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  qrCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  manualCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 20,
  },
  manualInput: {
    borderWidth: 1,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
});
