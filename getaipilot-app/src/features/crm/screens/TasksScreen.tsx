import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import {
  Ionicons
} from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CrmTaskSkeleton } from '../../../components/skeletonScreen';
import { CreateTaskModal } from '../components/CreateTaskModal';
import { TaskItem } from '../components/TaskItem';
import { useCreateTask, useDeleteTask, useTasks, useToggleTask } from '../hooks/useTasks';
import { CRMTask } from '../types';

const TIMEFRAME_TABS: Array<{ key: 'all' | 'today' | 'upcoming' | 'overdue' | 'completed'; label: string }> = [
  { key: 'all', label: 'All Tasks' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Completed' }
];

interface TasksScreenProps {
  onBack?: () => void;
}

export const TasksScreen: React.FC<TasksScreenProps> = ({ onBack }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [selectedTimeframe, setSelectedTimeframe] = useState<'all' | 'today' | 'upcoming' | 'overdue' | 'completed'>('today');
  const [showAddTask, setShowAddTask] = useState(false);

  const { data: tasks = [], isLoading, isRefetching, refetch } = useTasks({
    timeframe: selectedTimeframe,
  });

  const createTask = useCreateTask();
  const toggleTask = useToggleTask();
  const deleteTask = useDeleteTask();

  const handleDelete = (task: CRMTask) => {
    Alert.alert('Delete Task', `Are you sure you want to delete "${task.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteTask.mutate(task.id),
      },
    ]);
  };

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
            <Text style={[styles.title, { color: colors.text }]}>Your tasks</Text>

          </View>
        </View>

        <Pressable
          style={[styles.addBtn, { backgroundColor: colors.buttonPrimary }]}
          onPress={() => setShowAddTask(true)}
          hitSlop={8}
        >
          <Ionicons name="add" size={18} color={colors.buttonPrimaryForeground} />
          <Text style={[styles.addBtnText, { color: colors.buttonPrimaryForeground }]}>New Task</Text>
        </Pressable>
      </View>

      {/* Timeframe Segment Tabs */}
      <View style={styles.tabContainer}>
        {TIMEFRAME_TABS.map((tab) => {
          const isSelected = selectedTimeframe === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={[
                styles.tabChip,
                { backgroundColor: colors.surface, borderColor: colors.border },
                isSelected && (isDark ? styles.tabChipSelectedDark : styles.tabChipSelectedLight),
              ]}
              onPress={() => setSelectedTimeframe(tab.key)}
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

      {/* Tasks List */}
      {isLoading && !tasks ? (
        <CrmTaskSkeleton />
      ) : tasks.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="checkbox-outline" size={48} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No {selectedTimeframe} tasks</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
            {selectedTimeframe === 'completed'
              ? 'No completed tasks recorded yet.'
              : 'You have no open tasks in this view. Great job keeping up!'}
          </Text>
          <Pressable style={styles.emptyBtn} onPress={() => setShowAddTask(true)}>
            <Text style={styles.emptyBtnText}>+ Create Task</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TaskItem
              task={item}
              onToggle={(done) => toggleTask.mutate({ id: item.id, done })}
              onDelete={() => handleDelete(item)}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => { void refetch(); }}
              tintColor="#6C55C5"
              colors={['#6C55C5']}
            />
          }
        />
      )}

      {/* Add Task Modal */}
      <CreateTaskModal
        visible={showAddTask}
        onClose={() => setShowAddTask(false)}
        onSubmit={async (task) => {
          await createTask.mutateAsync(task);
        }}
        isLoading={createTask.isPending}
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
    padding: 6,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: '#1C1A25',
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
    paddingHorizontal: 12,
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
    flex: 1,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    borderWidth: 1,
  },
  tabChipSelectedDark: {
    backgroundColor: 'rgba(108, 85, 197, 0.15)',
    borderColor: '#6C55C5',
  },
  tabChipSelectedLight: {
    backgroundColor: '#EDE9FE',
    borderColor: '#6C55C5',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '500',
  },
  tabTextSelected: {
    color: '#6C55C5',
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
