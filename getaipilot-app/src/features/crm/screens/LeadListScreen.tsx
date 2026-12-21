import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CrmListSkeleton } from '../../../components/skeletonScreen';
import { CreateLeadModal } from '../components/CreateLeadModal';
import { CrmFilterSheet } from '../components/CrmFilterSheet';
import { LeadCard } from '../components/LeadCard';
import { useCreateLead, useLeads } from '../hooks/useLeads';

interface LeadListScreenProps {
  onSelectLead: (leadId: string) => void;
  onBack?: () => void;
}

const STATUS_TABS: Array<{ key: string; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'lead', label: 'Leads' },
  { key: 'prospect', label: 'Prospects' },
  { key: 'customer', label: 'Customers' },
  { key: 'churned', label: 'Churned' },
];

export const LeadListScreen: React.FC<LeadListScreenProps> = ({ onSelectLead, onBack }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);

  const { data, isLoading, isRefetching, refetch } = useLeads({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    assigned_to: assigneeFilter !== 'all' ? assigneeFilter : undefined,
    search: search.trim() || undefined,
  });

  const createLead = useCreateLead();
  const leads = data?.leads || [];
  const totalCount = data?.total_count || leads.length;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {onBack ? (
            <Pressable
              style={[
                styles.backBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? '#2E2B3F' : '#E9E6F2',
                  borderWidth: 1,
                },
              ]}
              onPress={onBack}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
          ) : null}
          <View>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.text }]}>Your leads</Text>
              <View style={[styles.countBadge, { backgroundColor: colors.surface }]}>
                <Text style={styles.countText}>{totalCount}</Text>
              </View>
            </View>

          </View>
        </View>

        <Pressable
          style={[styles.addBtn, { backgroundColor: colors.buttonPrimary }]}
          onPress={() => setShowAddModal(true)}
          hitSlop={8}
        >
          <Ionicons name="add" size={18} color={colors.buttonPrimaryForeground} />
          <Text style={[styles.addBtnText, { color: colors.buttonPrimaryForeground }]}>New Lead</Text>
        </Pressable>
      </View>

      {/* Search Bar & Filter Button */}
      <View style={styles.searchRow}>
        <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search by name, company, email..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            clearButtonMode="while-editing"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          style={[
            styles.filterBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
            (statusFilter !== 'all' || assigneeFilter !== 'all') && styles.filterBtnActive,
          ]}
          onPress={() => setShowFilterSheet(true)}
        >
          <Ionicons
            name="options-outline"
            size={18}
            color={statusFilter !== 'all' || assigneeFilter !== 'all' ? '#8B5CF6' : colors.textMuted}
          />
        </Pressable>
      </View>

      {/* Status Segment Chips */}
      <View style={styles.tabContainer}>
        {STATUS_TABS.map((tab) => {
          const isSelected = statusFilter === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={[
                styles.tabChip,
                { backgroundColor: colors.surface, borderColor: colors.border },
                isSelected && (isDark ? styles.tabChipSelectedDark : styles.tabChipSelectedLight),
              ]}
              onPress={() => setStatusFilter(tab.key)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: colors.textMuted },
                  isSelected && styles.tabTextSelected,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Leads FlatList */}
      {isLoading && !data ? (
        <CrmListSkeleton />
      ) : leads.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="people-outline" size={48} color={colors.text} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching records</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
            {search
              ? `No contacts found matching "${search}"`
              : 'Add your first lead to start building your sales pipeline.'}
          </Text>
          <Pressable style={[styles.emptyAddBtn, { backgroundColor: colors.buttonPrimary }]} onPress={() => setShowAddModal(true)}>
            <Text style={[styles.emptyAddBtnText, { color: colors.buttonPrimaryForeground }]}>+ Add New Lead</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={leads}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <LeadCard lead={item} onPress={() => onSelectLead(item.id)} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetch();
              }}
              tintColor="#6C55C5"
              colors={['#6C55C5']}
            />
          }
        />
      )}

      {/* Modals */}
      <CreateLeadModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={async (lead) => {
          await createLead.mutateAsync(lead);
        }}
        isLoading={createLead.isPending}
      />

      <CrmFilterSheet
        visible={showFilterSheet}
        selectedStatus={statusFilter}
        selectedAssignee={assigneeFilter}
        onApply={({ status, assigned_to }) => {
          setStatusFilter(status || 'all');
          setAssigneeFilter(assigned_to || 'all');
        }}
        onReset={() => {
          setStatusFilter('all');
          setAssigneeFilter('all');
        }}
        onClose={() => setShowFilterSheet(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#14131B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    padding: 6,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: '#1C1A25',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '500',
    letterSpacing: -0.5, lineHeight: 36 },
  countBadge: {
    backgroundColor: '#252230',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.button,
  },
  countText: {
    color: '#8B5CF6',
    fontSize: 12,
    fontWeight: '700',
  },
  subtitle: {
    color: '#696575',
    fontSize: 13,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#6C55C5',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.sm, minHeight: 44 },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#1C1A25',
    borderRadius: HOME_RADIUS.large,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 0,
    borderColor: '#252230', minHeight: 48 },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: '#1C1A25',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#252230',
  },
  filterBtnActive: {
    borderColor: '#8B5CF6',
    backgroundColor: 'rgba(108, 85, 197, 0.14)',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 6,
    marginBottom: 12,
  },
  tabChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: '#1C1A25',
    borderWidth: 1,
    borderColor: '#2E2B3F',
  },
  tabChipSelectedDark: {
    backgroundColor: 'rgba(108, 85, 197, 0.2)',
    borderColor: '#8B5CF6',
  },
  tabChipSelectedLight: {
    backgroundColor: '#EDE9FE',
    borderColor: '#6C55C5',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '500',
  },
  tabTextSelected: {
    color: '#8B5CF6',
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 110,
  },
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    fontSize: 13,
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 18,
  },
  emptyAddBtn: {
    backgroundColor: '#6C55C5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.button, minHeight: 44 },
  emptyAddBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
