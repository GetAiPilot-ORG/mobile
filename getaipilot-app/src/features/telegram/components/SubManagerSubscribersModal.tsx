import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { SubManagerSubscriber, subManagerService } from '../api/subManagerService';

interface SubManagerSubscribersModalProps {
  visible: boolean;
  onClose: () => void;
  pageId?: string;
  pageTitle?: string;
}

export const SubManagerSubscribersModal: React.FC<SubManagerSubscribersModalProps> = ({
  visible,
  onClose,
  pageId,
  pageTitle,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(false);
  const [subscribers, setSubscribers] = useState<SubManagerSubscriber[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setLoading(true);
    subManagerService
      .getSubscribers(pageId)
      .then((list) => {
        if (active) setSubscribers(list);
      })
      .catch(() => {
        if (active) setSubscribers([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, pageId]);

  const filtered = subscribers.filter((sub) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const u = sub.tg_landing_page_users || {};
    return (
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q) ||
      (u.metadata?.telegram_username || '').toLowerCase().includes(q)
    );
  });

  const formatDate = (iso?: string | null) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '—';
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: Platform.OS === 'android' ? insets.top : 12 }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
              {pageTitle ? `${pageTitle} · Subscribers` : 'All Subscribers'}
            </Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
              {subscribers.length} total member{subscribers.length === 1 ? '' : 's'}
            </Text>
          </View>
          <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}>
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
        </View>

        <View style={{ padding: 16, paddingBottom: 8 }}>
          <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Ionicons name="search" size={16} color={colors.textSecondary} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search name, email, phone or @username..."
              placeholderTextColor={colors.textSecondary}
              style={{ flex: 1, fontSize: 13, color: colors.text, paddingVertical: 10 }}
            />
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ marginTop: 10, fontSize: 13, color: colors.textSecondary }}>Loading subscribers...</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 10 }}
            renderItem={({ item }) => {
              const u = item.tg_landing_page_users || {};
              const comm = item.tg_communities || {};
              const isExpired =
                item.status === 'expired' ||
                (item.expires_at ? new Date(item.expires_at) < new Date() : false);
              const tgLabel = u.metadata?.telegram_username
                ? `@${u.metadata.telegram_username}`
                : u.metadata?.telegram_first_name || null;

              return (
                <View style={[styles.rowCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text, flex: 1 }} numberOfLines={1}>
                      {u.full_name || 'Subscriber'}
                    </Text>
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: HOME_RADIUS.pill,
                        backgroundColor: isExpired
                          ? 'rgba(239,68,68,0.12)'
                          : item.status === 'active'
                            ? 'rgba(16,185,129,0.12)'
                            : 'rgba(148,163,184,0.12)',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: isExpired ? '#EF4444' : item.status === 'active' ? '#10B981' : '#64748B',
                        }}
                      >
                        {isExpired ? 'Expired' : item.status}
                      </Text>
                    </View>
                  </View>

                  {tgLabel && (
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primary, marginBottom: 3 }}>
                      Telegram: {tgLabel}
                    </Text>
                  )}
                  <Text style={{ fontSize: 12, color: colors.textSecondary }} numberOfLines={1}>
                    {[u.email, u.phone].filter(Boolean).join(' · ') || 'No contact info'}
                  </Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
                    <Text style={{ fontSize: 11, color: colors.textSecondary }} numberOfLines={1}>
                      {comm.title || 'Channel'}
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                      {formatDate(item.starts_at)} → {formatDate(item.expires_at)}
                    </Text>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.center}>
                <Ionicons name="people-outline" size={32} color={colors.textSecondary} />
                <Text style={{ marginTop: 8, fontSize: 14, fontWeight: '700', color: colors.text }}>
                  No subscribers found
                </Text>
                <Text style={{ marginTop: 4, fontSize: 12, color: colors.textSecondary }}>
                  Share your subscription checkout link to onboard members.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  headerSub: { fontSize: 12, marginTop: 2 },
  closeBtn: { width: 34, height: 34, borderRadius: HOME_RADIUS.button, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 12,
  },
  rowCard: { borderRadius: HOME_RADIUS.card, borderWidth: 1, padding: 14 },
  center: { paddingVertical: 48, alignItems: 'center', justifyContent: 'center' },
});
