import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CrmListSkeleton } from '../../../components/skeletonScreen';
import { CreateContactModal } from '../components/CreateContactModal';
import { LeadCard } from '../components/LeadCard';
import { useContacts, useCreateContact } from '../hooks/useContacts';

interface ContactsScreenProps {
  onSelectContact: (contactId: string) => void;
  onBack?: () => void;
}

export const ContactsScreen: React.FC<ContactsScreenProps> = ({ onSelectContact, onBack }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const { data, isLoading, isRefetching, refetch } = useContacts({
    search: search.trim() || undefined,
  });

  const createContact = useCreateContact();
  const contacts = data?.contacts || [];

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
            <Text style={[styles.title, { color: colors.text }]}>Your contacts</Text>

          </View>
        </View>

        <Pressable
          style={[styles.addBtn, { backgroundColor: colors.buttonPrimary }]}
          onPress={() =>
            setShowAddModal(true)
          }
          hitSlop={8}
        >
          <Ionicons name="person-add" size={16} color={colors.buttonPrimaryForeground} />
          <Text style={[styles.addBtnText, { color: colors.buttonPrimaryForeground }]}>Contact</Text>
        </Pressable>
      </View>

      {/* Search */}
      <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search all contacts & companies..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={16} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* List */}
      {isLoading && !data ? (
        <CrmListSkeleton />
      ) : contacts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="people-outline" size={48} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No contacts found</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
            {search ? `No records matching "${search}"` : 'Your contact book is currently empty.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <LeadCard lead={item} onPress={() => onSelectContact(item.id)} />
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

      {/* Add Contact Modal */}
      <CreateContactModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={async (c) => {
          try {
            await createContact.mutateAsync(c);
            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
            Alert.alert('Contact Created', `${c.first_name || 'Contact'} was added to your CRM directory.`);
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to create contact');
            throw err;
          }
        }}
        isLoading={createContact.isPending}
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: HOME_RADIUS.large,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: 0,
    minHeight: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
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
  },
});
