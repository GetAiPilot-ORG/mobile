import { getColors, useTheme } from '../../../theme';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from '@/utils/haptics';
import { crmApi } from '../api/crm.api';
import { CreateInvoiceModal } from '../components/CreateInvoiceModal';
import { CRMInvoice, InvoiceStatus } from '../types';
import { HOME_RADIUS } from '@/theme';

const WEB_APP_URL = 'https://getaipilot.in';

const STATUS_COLOR: Record<InvoiceStatus, { bg: string; text: string }> = {
  PAID: { bg: '#ECFDF5', text: '#10B981' },
  DUE: { bg: '#FEF3C7', text: '#F59E0B' },
  PARTIALLY_PAID: { bg: '#F3EFFE', text: '#6C55C5' },
  CANCELLED: { bg: '#FEF2F2', text: '#EF4444' },
};

export interface InvoicesScreenProps {
  onBack?: () => void;
}

export function InvoicesScreen({ onBack }: InvoicesScreenProps = {}) {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<string | undefined>(undefined);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const createInvoiceMutation = useMutation({
    mutationFn: (payload: Partial<Omit<CRMInvoice, 'items'>> & { items?: any[] }) =>
      crmApi.createInvoice(payload as Partial<CRMInvoice>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-invoices'] });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      Alert.alert('Invoice Created', 'Your invoice has been created successfully.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.message || 'Failed to create invoice');
    },
  });

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/products/crm');
    }
  };

  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['crm-invoices', filter],
    queryFn: () => crmApi.getInvoices({ status: filter }),
  });

  const invoices = data?.invoices || [];
  const bg = isDark ? colors.background : colors.background;
  const card = isDark ? colors.surface : colors.surface;
  const text = isDark ? colors.text : colors.text;
  const sub = isDark ? colors.textMuted : colors.textMuted;
  const border = isDark ? colors.border : colors.border;

  const openInvoice = (invoice: CRMInvoice) => {
    Linking.openURL(`${WEB_APP_URL}/dashboard/crm/invoices/${invoice.id}`).catch(() => { });
  };

  const renderInvoice = ({ item }: { item: CRMInvoice }) => {
    const statusStyle = STATUS_COLOR[item.status] || STATUS_COLOR.DUE;
    return (
      <Pressable style={[s.row, { backgroundColor: card, borderColor: border }]} onPress={() => openInvoice(item)}>
        <View style={s.rowLeft}>
          <Text style={[s.invNum, { color: text }]}>{item.invoice_number}</Text>
          <Text style={[s.invContact, { color: sub }]}>
            {item.contact ? `${item.contact.first_name || ''} ${item.contact.last_name || ''}`.trim() : 'No contact'}
          </Text>
          <Text style={[s.invDate, { color: sub }]}>{new Date(item.date).toLocaleDateString('en-IN')}</Text>
        </View>
        <View style={s.rowRight}>
          <Text style={[s.invAmount, { color: text }]}>₹{item.total_amount.toLocaleString('en-IN')}</Text>
          <View style={[s.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[s.statusText, { color: statusStyle.text }]}>{item.status}</Text>
          </View>
          <Ionicons name="open-outline" size={14} color={sub} style={{ marginTop: 4 }} />
        </View>
      </Pressable>
    );
  };

  const FILTERS = [undefined, 'DUE', 'PAID', 'PARTIALLY_PAID', 'CANCELLED'];
  const FILTER_LABELS = ['All', 'Due', 'Paid', 'Partial', 'Cancelled'];

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: bg }]} edges={['top']}>
      <View style={s.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            style={{
              width: 36,
              height: 36,
              borderRadius: HOME_RADIUS.sm,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: card,
            }}
            onPress={handleBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color={text} />
          </Pressable>
          <View>
            <Text style={[s.title, { color: text }]}>Invoices</Text>
            <Text style={[s.subtitle, { color: sub }]}>{data?.total_count ?? 0} total invoices</Text>
          </View>
        </View>
        <Pressable
          style={[s.createBtn, { backgroundColor: colors.buttonPrimary }]}
          onPress={() => setShowCreateModal(true)}
        >
          <Ionicons name="add" size={18} color={colors.buttonPrimaryForeground} />
          <Text style={[s.createBtnText, { color: colors.buttonPrimaryForeground }]}>Create</Text>
        </Pressable>
      </View>

      <View style={s.filterRow}>
        <FlatList
          data={FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, i) => String(i)}
          renderItem={({ item, index }) => (
            <Pressable
              style={[s.filterChip, filter === item && s.filterChipActive, { backgroundColor: filter === item ? colors.buttonPrimary : card, borderColor: filter === item ? colors.buttonPrimary : border }]}
              onPress={() => setFilter(item)}
            >
              <Text style={[s.filterChipText, { color: filter === item ? colors.buttonPrimaryForeground : sub }]}>{FILTER_LABELS[index]}</Text>
            </Pressable>
          )}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        />
      </View>

      {isLoading ? (
        <View style={s.center}><ActivityIndicator color={colors.primary} /></View>
      ) : invoices.length === 0 ? (
        <View style={s.center}>
          <Ionicons name="receipt-outline" size={48} color={sub} />
          <Text style={[s.emptyTitle, { color: text }]}>No Invoices</Text>
          <Text style={[s.emptySub, { color: sub }]}>Tap Create to generate your first invoice</Text>
        </View>
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(i) => i.id}
          renderItem={renderInvoice}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetch();
              }}
              tintColor="#6C55C5"
            />
          }
        />
      )}
      <CreateInvoiceModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        isLoading={createInvoiceMutation.isPending}
        onSubmit={async (payload) => {
          await createInvoiceMutation.mutateAsync(payload);
        }}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 28, fontWeight: '500', letterSpacing: -0.5, lineHeight: 36 },
  subtitle: { fontSize: 13, marginTop: 2 },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#6C55C5', paddingHorizontal: 14, paddingVertical: 9, borderRadius: HOME_RADIUS.button, minHeight: 44 },
  createBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  filterRow: { marginBottom: 12 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: HOME_RADIUS.button, borderWidth: 1 },
  filterChipActive: {},
  filterChipText: { fontSize: 13, fontWeight: '600' },
  list: { paddingHorizontal: 16, paddingBottom: 100, gap: 8 },
  row: { flexDirection: 'row', borderRadius: HOME_RADIUS.card, borderWidth: 1, padding: 14, alignItems: 'flex-start', justifyContent: 'space-between' },
  rowLeft: { flex: 1 },
  invNum: { fontSize: 14, fontWeight: '700' },
  invContact: { fontSize: 12, marginTop: 2 },
  invDate: { fontSize: 11, marginTop: 4 },
  rowRight: { alignItems: 'flex-end' },
  invAmount: { fontSize: 16, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: HOME_RADIUS.sm, marginTop: 4 },
  statusText: { fontSize: 11, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 240 },
});
