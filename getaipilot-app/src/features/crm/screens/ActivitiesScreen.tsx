import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CrmActivitySkeleton } from '../../../components/skeletonScreen';
import { ActivityTimelineItem } from '../components/ActivityTimelineItem';
import { LogActivityModal } from '../components/LogActivityModal';
import { useActivities, useCreateActivity } from '../hooks/useActivities';
import { ActivityType } from '../types';

const ACTIVITY_FILTER_TABS: Array<{ key: string; label: string }> = [
  { key: 'all', label: 'All Events' },
  { key: 'call', label: 'Calls' },
  { key: 'meeting', label: 'Meetings' },
  { key: 'note', label: 'Notes' },
  { key: 'email', label: 'Emails' },
];

interface ActivitiesScreenProps {
  onBack?: () => void;
}

export const ActivitiesScreen: React.FC<ActivitiesScreenProps> = ({ onBack }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [selectedType, setSelectedType] = useState<string>('all');
  const [showLogModal, setShowLogModal] = useState(false);

  const { data: activities = [], isLoading, isRefetching, refetch } = useActivities({
    type: selectedType !== 'all' ? (selectedType as ActivityType) : undefined,
  });

  const createActivity = useCreateActivity();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {onBack ? (
            <Pressable
              style={[styles.backBtn, { backgroundColor: colors.surface }]}
              onPress={onBack}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
          ) : null}
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Your activity</Text>

          </View>
        </View>

        <Pressable
          style={[styles.addBtn, { backgroundColor: colors.buttonPrimary }]}
          onPress={() => setShowLogModal(true)}
          hitSlop={8}
        >
          <Ionicons name="add" size={18} color={colors.buttonPrimaryForeground} />
          <Text style={[styles.addBtnText, { color: colors.buttonPrimaryForeground }]}>Log Event</Text>
        </Pressable>
      </View>

      {/* Filter Chips */}
      <View style={styles.tabContainer}>
        {ACTIVITY_FILTER_TABS.map((tab) => {
          const isSelected = selectedType === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={[
                styles.tabChip,
                { backgroundColor: colors.surface, borderColor: colors.border },
                isSelected && (isDark ? styles.tabChipSelectedDark : styles.tabChipSelectedLight),
              ]}
              onPress={() => setSelectedType(tab.key)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: colors.text },
                  isSelected && styles.tabTextSelected,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Activity List */}
      {isLoading && !activities ? (
        <CrmActivitySkeleton />
      ) : activities.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="time-outline" size={48} color={colors.text} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No events recorded</Text>
          <Text style={[styles.emptySubtitle, { color: colors.text }]}>
            {selectedType !== 'all'
              ? `No ${selectedType} activities logged yet.`
              : 'Log calls, meetings, notes, and emails to build a unified timeline.'}
          </Text>
          <Pressable style={styles.emptyBtn} onPress={() => setShowLogModal(true)}>
            <Text style={styles.emptyBtnText}>+ Log First Event</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <ActivityTimelineItem
              activity={item}
              isLast={index === activities.length - 1}
            />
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

      {/* Log Modal */}
      <LogActivityModal
        visible={showLogModal}
        onClose={() => setShowLogModal(false)}
        onSubmit={async (act) => {
          await createActivity.mutateAsync(act);
        }}
        isLoading={createActivity.isPending}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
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
    padding: 8,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '500',
    letterSpacing: -0.5, lineHeight: 36 },
  subtitle: {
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
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 6,
    marginBottom: 12,
    marginTop: 4,
  },
  tabChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  tabChipSelectedDark: {
    backgroundColor: 'rgba(185, 168, 255, 0.16)',
    borderColor: '#B9A8FF',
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
    color: '#6C55C5',
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 110,
    paddingTop: 8,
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
  },
  emptyBtn: {
    backgroundColor: '#6C55C5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.button,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
