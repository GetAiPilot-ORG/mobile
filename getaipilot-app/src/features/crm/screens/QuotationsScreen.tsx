import {
  Ionicons
} from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from '@/utils/haptics';

import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { crmApi } from '../api/crm.api';
import { CreateQuotationModal } from '../components/CreateQuotationModal';
import { CRMQuotation, QuotationStatus } from '../types';

const WEB_APP_URL = 'https://getaipilot.in';

const PRIMARY = '#8B5CF6';

type StatusStyle = {
  bg: string;
  text: string;
};

const STATUS_COLOR: Record<QuotationStatus, StatusStyle> = {
  DRAFT: {
    bg: '#F0EEF8',
    text: '#696575',
  },
  SENT: {
    bg: '#F3EFFE',
    text: '#6C55C5',
  },
  ACCEPTED: {
    bg: '#ECFDF5',
    text: '#10B981',
  },
  REJECTED: {
    bg: '#FEF2F2',
    text: '#EF4444',
  },
  CONVERTED: {
    bg: '#F5F3FF',
    text: '#8B5CF6',
  },
};

const FILTERS: Array<QuotationStatus | undefined> = [
  undefined,
  'DRAFT',
  'SENT',
  'ACCEPTED',
  'REJECTED',
  'CONVERTED',
];

const LABELS: string[] = [
  'All',
  'Draft',
  'Sent',
  'Accepted',
  'Rejected',
  'Converted',
];

import { useRouter } from 'expo-router';

export interface QuotationsScreenProps {
  onBack?: () => void;
}

export function QuotationsScreen({ onBack }: QuotationsScreenProps = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const createQuotationMutation = useMutation({
    mutationFn: (payload: Partial<Omit<CRMQuotation, 'items'>> & { items?: any[] }) =>
      crmApi.createQuotation(payload as Partial<CRMQuotation>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-quotations'] });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      Alert.alert('Quotation Created', 'Your quotation has been created successfully.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.message || 'Failed to create quotation');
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

  const [filter, setFilter] = useState<QuotationStatus | undefined>(
    undefined,
  );

  const {
    data,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['crm-quotations', filter],
    queryFn: () =>
      crmApi.getQuotations({
        status: filter,
      }),
  });

  const quotations: CRMQuotation[] = data?.quotations ?? [];

  // ---------------------------------------------
  // Theme
  // ---------------------------------------------

  const bg = colors.background;
  const card = colors.surface;
  const text = colors.text;
  const sub = colors.textMuted;
  const border = colors.border;

  // ---------------------------------------------
  // Open quotation
  // ---------------------------------------------

  const openQuotation = (quotation: CRMQuotation) => {
    const url = `${WEB_APP_URL}/dashboard/crm/quotations/${quotation.id}`;

    Linking.openURL(url).catch(() => {
      // Ignore URL open errors
    });
  };

  // ---------------------------------------------
  // Create quotation
  // ---------------------------------------------

  const openCreateQuotation = () => {
    setShowCreateModal(true);
  };

  // ---------------------------------------------
  // Render filter
  // ---------------------------------------------

  const renderFilter = ({
    item,
    index,
  }: {
    item: QuotationStatus | undefined;
    index: number;
  }) => {
    const selected = filter === item;

    return (
      <Pressable cssInterop={false}
        onPress={() => setFilter(item)}
        style={({ pressed }) => [
          styles.filterChip,
          {
            backgroundColor: selected ? PRIMARY : card,
            borderColor: selected ? PRIMARY : border,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.filterText,
            {
              color: selected ? '#FFFFFF' : sub,
            },
          ]}
        >
          {LABELS[index]}
        </Text>
      </Pressable>
    );
  };

  // ---------------------------------------------
  // Render quotation
  // ---------------------------------------------

  const renderQuotation = ({
    item,
  }: {
    item: CRMQuotation;
  }) => {
    /*
     * If your API type defines status as string instead of
     * QuotationStatus, this cast prevents the Record indexing error.
     */
    const status = item.status as QuotationStatus;

    const statusStyle: StatusStyle =
      STATUS_COLOR[status] ?? STATUS_COLOR.DRAFT;

    const clientName = item.contact
      ? `${item.contact.first_name ?? ''} ${item.contact.last_name ?? ''
        }`.trim() || 'No client'
      : 'No client';

    const formattedDate = item.date
      ? new Date(item.date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
      : '-';

    const totalAmount = Number(item.total_amount ?? 0);

    const formattedAmount = totalAmount.toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

    return (
      <Pressable cssInterop={false}
        onPress={() => openQuotation(item)}
        style={({ pressed }) => [
          styles.quotationCard,
          {
            backgroundColor: card,
            borderColor: border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        {/* Left section */}
        <View style={styles.quotationLeft}>
          <View style={styles.numberRow}>
            <View
              style={[
                styles.documentIcon,
                {
                  backgroundColor: isDark
                    ? '#252230'
                    : '#F5F3FF',
                },
              ]}
            >
              <Ionicons
                name="document-text-outline"
                size={19}
                color={PRIMARY}
              />
            </View>

            <View style={styles.numberContainer}>
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[
                  styles.quoteNumber,
                  {
                    color: text,
                  },
                ]}
              >
                {item.quote_number || 'Quotation'}
              </Text>

              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[
                  styles.clientName,
                  {
                    color: sub,
                  },
                ]}
              >
                {clientName}
              </Text>
            </View>
          </View>

          {/* Date */}
          <View style={styles.dateRow}>
            <Ionicons
              name="calendar-outline"
              size={13}
              color={sub}
            />

            <Text
              style={[
                styles.dateText,
                {
                  color: sub,
                },
              ]}
            >
              {formattedDate}
            </Text>
          </View>
        </View>

        {/* Right section */}
        <View style={styles.quotationRight}>
          <Text
            numberOfLines={1}
            style={[
              styles.amount,
              {
                color: text,
              },
            ]}
          >
            ₹{formattedAmount}
          </Text>

          {/* Status */}
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isDark
                  ? `${statusStyle.text}22`
                  : statusStyle.bg,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: statusStyle.text,
                },
              ]}
            />

            <Text
              style={[
                styles.statusText,
                {
                  color: statusStyle.text,
                },
              ]}
            >
              {status}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={17}
            color={sub}
            style={styles.arrow}
          />
        </View>
      </Pressable>
    );
  };

  // ---------------------------------------------
  // Screen
  // ---------------------------------------------

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        {
          backgroundColor: bg,
        },
      ]}
      edges={['top']}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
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
          <View style={styles.headerContent}>
            <Text
              numberOfLines={1}
              style={[
                styles.title,
                {
                  color: text,
                },
              ]}
            >
              Quotations
            </Text>

            <Text
              numberOfLines={1}
              style={[
                styles.subtitle,
                {
                  color: sub,
                },
              ]}
            >
              {data?.total_count ?? 0} total quotations
            </Text>
          </View>
        </View>

        <Pressable cssInterop={false}
          onPress={openCreateQuotation}
          style={({ pressed }) => [
            styles.createButton,
            {
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Ionicons
            name="add"
            size={19}
            color="#FFFFFF"
          />

          <Text style={styles.createButtonText}>
            Create
          </Text>
        </Pressable>
      </View>

      {/* Filters */}
      <View style={styles.filterContainer}>
        <FlatList<QuotationStatus | undefined>
          data={FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, index) => String(index)}
          renderItem={renderFilter}
          contentContainerStyle={styles.filterContent}
        />
      </View>

      {/* Loading */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color={PRIMARY}
          />

          <Text
            style={[
              styles.loadingText,
              {
                color: sub,
              },
            ]}
          >
            Loading quotations...
          </Text>
        </View>
      ) : quotations.length === 0 ? (
        /* Empty state */
        <View style={styles.centerContainer}>
          <View
            style={[
              styles.emptyIconContainer,
              {
                backgroundColor: isDark
                  ? '#252230'
                  : '#F5F3FF',
              },
            ]}
          >
            <Ionicons
              name="document-text-outline"
              size={42}
              color={PRIMARY}
            />
          </View>

          <Text
            style={[
              styles.emptyTitle,
              {
                color: text,
              },
            ]}
          >
            No Quotations
          </Text>

          <Text
            style={[
              styles.emptyDescription,
              {
                color: sub,
              },
            ]}
          >
            {filter
              ? `No ${filter.toLowerCase()} quotations found.`
              : 'You have not created any quotations yet.'}
          </Text>

          {!filter && (
            <Pressable cssInterop={false}
              onPress={openCreateQuotation}
              style={({ pressed }) => [
                styles.emptyCreateButton,
                {
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons
                name="add"
                size={18}
                color="#FFFFFF"
              />

              <Text style={styles.emptyCreateText}>
                Create Quotation
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        /* Quotations */
        <FlatList<CRMQuotation>
          data={quotations}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderQuotation}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={PRIMARY}
              colors={[PRIMARY]}
            />
          }
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => (
            <View style={styles.separator} />
          )}
        />
      )}

      <CreateQuotationModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        isLoading={createQuotationMutation.isPending}
        onSubmit={async (payload) => {
          await createQuotationMutation.mutateAsync(payload);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  // ---------------------------------------------
  // Header
  // ---------------------------------------------

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
  },

  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  headerContent: {
    flex: 1,
    minWidth: 0,
  },

  title: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '500',
    letterSpacing: -0.5,
  },

  subtitle: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '500',
    marginTop: 3,
  },

  // ---------------------------------------------
  // Create button
  // ---------------------------------------------

  createButton: {
    flexShrink: 0,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: HOME_RADIUS.sm,
    backgroundColor: PRIMARY,
    gap: 5,
  },

  createButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // ---------------------------------------------
  // Filters
  // ---------------------------------------------

  filterContainer: {
    marginBottom: 4,
  },

  filterContent: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },

  filterChip: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },

  filterText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },

  // ---------------------------------------------
  // List
  // ---------------------------------------------

  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 110,
  },

  separator: {
    height: 8,
  },

  // ---------------------------------------------
  // Quotation card
  // ---------------------------------------------

  quotationCard: {
    minHeight: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1 },

  quotationLeft: {
    flex: 1,
    paddingRight: 12,
  },

  quotationRight: {
    minWidth: 105,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  // ---------------------------------------------
  // Number / client
  // ---------------------------------------------

  numberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  documentIcon: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  numberContainer: {
    flex: 1,
  },

  quoteNumber: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
  },

  clientName: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    marginTop: 2,
  },

  // ---------------------------------------------
  // Date
  // ---------------------------------------------

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 5,
  },

  dateText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '500',
  },

  // ---------------------------------------------
  // Amount
  // ---------------------------------------------

  amount: {
    maxWidth: 125,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    textAlign: 'right',
  },

  // ---------------------------------------------
  // Status
  // ---------------------------------------------

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 25,
    paddingHorizontal: 8,
    borderRadius: HOME_RADIUS.sm,
    marginTop: 7,
    gap: 5,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
  },

  arrow: {
    marginTop: 7,
  },

  // ---------------------------------------------
  // Loading
  // ---------------------------------------------

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  loadingText: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '500',
  },

  // ---------------------------------------------
  // Empty state
  // ---------------------------------------------

  emptyIconContainer: {
    width: 84,
    height: 84,
    borderRadius: HOME_RADIUS.large,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },

  emptyDescription: {
    maxWidth: 280,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 6,
  },

  emptyCreateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: HOME_RADIUS.sm,
    backgroundColor: PRIMARY,
    marginTop: 18,
    gap: 5,
  },

  emptyCreateText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
