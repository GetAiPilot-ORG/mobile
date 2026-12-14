import { getColors, useTheme } from '../../../theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { crmApi } from '../api/crm.api';
import { RecordPaymentModal } from '../components/RecordPaymentModal';
import { useCreatePayment } from '../hooks/usePayments';
import { CRMPayment } from '../types';

const WEB_APP_URL = 'https://getaipilot.in';

const METHOD_ICON: Record<string, string> = {
  bank_transfer: 'business-outline',
  upi: 'phone-portrait-outline',
  cash: 'cash-outline',
  cheque: 'document-outline',
  card: 'card-outline',
};

import { useRouter } from 'expo-router';
import { HOME_RADIUS } from '@/theme';

export interface PaymentsScreenProps {
  onBack?: () => void;
}

export function PaymentsScreen({ onBack }: PaymentsScreenProps = {}) {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [showRecordModal, setShowRecordModal] = useState(false);
  const createPayment = useCreatePayment();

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
    queryKey: ['crm-payments'],
    queryFn: () => crmApi.getPayments(),
  });

  const payments = data?.payments || [];
  const bg = colors.background;
  const card = colors.surface;
  const text = colors.text;
  const sub = colors.textMuted;
  const border = colors.border;

  const open = (p: CRMPayment) => {
    if (p.invoice_id) {
      Linking.openURL(`${WEB_APP_URL}/dashboard/crm/invoices/${p.invoice_id}`).catch(() => { });
    }
  };

  const totalCollected = payments.reduce((s, p) => s + (p.amount || 0), 0);

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: bg }]} edges={['top']}>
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
            <Text style={[s.title, { color: text }]}>Payments</Text>
            <Text style={[s.subtitle, { color: sub }]}>₹{totalCollected.toLocaleString('en-IN')} collected</Text>
          </View>
        </View>
        <Pressable
          style={[s.createBtn, { backgroundColor: colors.buttonPrimary }]}
          onPress={() => {
            if (Platform.OS !== 'web') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            }
            setShowRecordModal(true);
          }}
        >
          <Ionicons name="add" size={18} color={colors.buttonPrimaryForeground} />
          <Text style={[s.createBtnText, { color: colors.buttonPrimaryForeground }]}>Record</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={s.center}><ActivityIndicator color="#6C55C5" /></View>
      ) : payments.length === 0 ? (
        <View style={s.center}>
          <Ionicons name="cash-outline" size={48} color={sub} />
          <Text style={[s.emptyTitle, { color: text }]}>No Payments</Text>
        </View>
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(p) => p.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor="#6C55C5" />}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const methodIcon = (METHOD_ICON[item.payment_method || ''] || 'cash-outline') as any;
            return (
              <Pressable style={[s.row, { backgroundColor: card, borderColor: border }]} onPress={() => open(item)}>
                <View style={[s.methodIcon, { backgroundColor: '#EDE9FE' }]}>
                  <Ionicons name={methodIcon} size={20} color="#6C55C5" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.paymentMethod, { color: text }]}>
                    {(item.payment_method || 'Unknown').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                  </Text>
                  {item.invoice && (
                    <Text style={[s.invRef, { color: sub }]}>Invoice: {item.invoice.invoice_number}</Text>
                  )}
                  {item.utr_number && <Text style={[s.utr, { color: sub }]}>UTR: {item.utr_number}</Text>}
                  <Text style={[s.date, { color: sub }]}>{new Date(item.payment_date).toLocaleDateString('en-IN')}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[s.amount, { color: '#10B981' }]}>+₹{item.amount.toLocaleString('en-IN')}</Text>
                  {item.invoice_id && <Ionicons name="open-outline" size={14} color={sub} />}
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* Record Payment Modal */}
      <RecordPaymentModal
        visible={showRecordModal}
        onClose={() => setShowRecordModal(false)}
        onSubmit={async (payment) => {
          try {
            await createPayment.mutateAsync(payment);
            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            }
            Alert.alert('Payment Recorded', `₹${payment.amount} payment was logged successfully.`);
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to record payment');
            throw err;
          }
        }}
        isLoading={createPayment.isPending}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 28, fontWeight: '500', letterSpacing: -0.5, lineHeight: 36 },
  subtitle: { fontSize: 13, marginTop: 2 },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#6C55C5', paddingHorizontal: 14, paddingVertical: 9, borderRadius: HOME_RADIUS.button, minHeight: 44 },
  createBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: HOME_RADIUS.large, borderWidth: 1, padding: 18 },
  methodIcon: { width: 44, height: 44, borderRadius: HOME_RADIUS.card, alignItems: 'center', justifyContent: 'center' },
  paymentMethod: { fontSize: 14, fontWeight: '700' },
  invRef: { fontSize: 12, marginTop: 2 },
  utr: { fontSize: 11, marginTop: 1 },
  date: { fontSize: 11, marginTop: 2 },
  amount: { fontSize: 17, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
});
