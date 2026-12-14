import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DatePickerField } from '../../../components/DatePickerModal';
import { BirthdayEntry, CompanyHoliday } from '../../crm/types';
import { teamApi } from '../api/team.api';

type TabType = 'birthdays' | 'holidays';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function PlannerScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('birthdays');
  const [showBirthdayModal, setShowBirthdayModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);

  // Birthday form state
  const [bdayMemberId, setBdayMemberId] = useState('');
  const [bdayName, setBdayName] = useState('');
  const [bdayEmail, setBdayEmail] = useState('');
  const [bdayRole, setBdayRole] = useState('');
  const [bdayDate, setBdayDate] = useState('');

  // Event / Holiday form state
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventCategory, setEventCategory] = useState('Company Event');
  const [eventDescription, setEventDescription] = useState('');

  const bg = colors.background;
  const card = colors.surface;
  const text = colors.text;
  const sub = colors.textSecondary;
  const border = colors.border;

  const { data: bdayData, isLoading: bdayLoading, refetch: refetchBday, isRefetching: bdayRefetching } = useQuery({
    queryKey: ['team-birthdays'],
    queryFn: teamApi.getBirthdays,
    enabled: activeTab === 'birthdays',
  });

  const { data: holidayData, isLoading: holidayLoading, refetch: refetchHolidays, isRefetching: holidayRefetching } = useQuery({
    queryKey: ['team-holidays'],
    queryFn: teamApi.getHolidays,
    enabled: activeTab === 'holidays',
  });

  const { data: membersData } = useQuery({
    queryKey: ['team-members'],
    queryFn: teamApi.getMembers,
    enabled: showBirthdayModal,
  });

  const createBirthdayMutation = useMutation({
    mutationFn: teamApi.createBirthday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-birthdays'] });
      queryClient.invalidateQueries({ queryKey: ['team-members'] });
      setShowBirthdayModal(false);
      setBdayMemberId('');
      setBdayName('');
      setBdayEmail('');
      setBdayRole('');
      setBdayDate('');
      Alert.alert('Saved', 'Birthday entry added to planner.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.message || 'Failed to add birthday entry');
    },
  });

  const createHolidayMutation = useMutation({
    mutationFn: teamApi.createHoliday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-holidays'] });
      setShowEventModal(false);
      setEventTitle('');
      setEventDate('');
      setEventCategory('Company Event');
      setEventDescription('');
      Alert.alert('Saved', 'Event added to planner.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.message || 'Failed to add event');
    },
  });

  const isLoading = activeTab === 'birthdays' ? bdayLoading : holidayLoading;
  const isRefetching = activeTab === 'birthdays' ? bdayRefetching : holidayRefetching;
  const onRefresh = () => activeTab === 'birthdays' ? refetchBday() : refetchHolidays();

  const renderBirthday = ({ item }: { item: BirthdayEntry }) => {
    const bday = new Date(item.birthday);
    const isToday = item.days_until === 0;
    const isSoon = item.days_until <= 7;
    return (
      <View style={[s.card, { backgroundColor: card, borderColor: isToday ? '#EC4899' : border }]}>
        <View style={[s.dateBox, { backgroundColor: isToday ? '#FDF2F8' : isSoon ? '#FFF7F0' : colors.surface }]}>
          <Text style={[s.dateDay, { color: isToday ? '#EC4899' : isSoon ? '#F59E0B' : sub }]}>{bday.getDate()}</Text>
          <Text style={[s.dateMonth, { color: sub }]}>{MONTH_NAMES[bday.getMonth()]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.name, { color: text }]}>{item.name}</Text>
          <Text style={[s.roleText, { color: sub }]}>{item.role}</Text>
          <Text style={[s.roleText, { color: sub }]}>{item.email}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          {isToday ? (
            <View style={[s.badge, { backgroundColor: '#FDF2F8', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
              <Ionicons name="sparkles" size={11} color="#EC4899" />
              <Text style={{ color: '#EC4899', fontSize: 11, fontWeight: '700' }}>Today!</Text>
            </View>
          ) : (
            <View style={[s.badge, { backgroundColor: isSoon ? '#FFF7F0' : colors.surface }]}>
              <Text style={{ color: isSoon ? '#F59E0B' : sub, fontSize: 11, fontWeight: '600' }}>
                in {item.days_until}d
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderHoliday = ({ item }: { item: CompanyHoliday }) => {
    const hdate = new Date(item.holiday_date);
    const daysUntil = Math.ceil((hdate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    const isUpcoming = daysUntil <= 7;
    return (
      <View style={[s.card, { backgroundColor: card, borderColor: isUpcoming ? '#F59E0B' : border }]}>
        <View style={[s.dateBox, { backgroundColor: isUpcoming ? '#FFFBEB' : colors.surface }]}>
          <Text style={[s.dateDay, { color: isUpcoming ? '#F59E0B' : sub }]}>{hdate.getDate()}</Text>
          <Text style={[s.dateMonth, { color: sub }]}>{MONTH_NAMES[hdate.getMonth()]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.name, { color: text }]}>{item.title}</Text>
          {item.description && <Text style={[s.roleText, { color: sub }]} numberOfLines={2}>{item.description}</Text>}
          {item.category && (
            <View style={[s.badge, { backgroundColor: colors.surface, alignSelf: 'flex-start', marginTop: 4 }]}>
              <Text style={{ color: sub, fontSize: 10 }}>{item.category}</Text>
            </View>
          )}
        </View>
        {daysUntil >= 0 && (
          <View style={[s.badge, { backgroundColor: isUpcoming ? '#FFFBEB' : colors.surface }]}>
            <Text style={{ color: isUpcoming ? '#F59E0B' : sub, fontSize: 11, fontWeight: '600' }}>
              {daysUntil === 0 ? 'Today' : `in ${daysUntil}d`}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const data = activeTab === 'birthdays'
    ? (bdayData?.birthdays || [])
    : (holidayData?.holidays || []);

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: bg }]} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: text }]}>Annual Planner</Text>
          <Text style={[s.subtitle, { color: sub }]}>Team birthdays & company events</Text>
        </View>
        <Pressable
          style={[s.addBtn, { backgroundColor: colors.buttonPrimary }]}
          onPress={() => {
            if (activeTab === 'birthdays') setShowBirthdayModal(true);
            else setShowEventModal(true);
          }}
        >
          <Ionicons name="add" size={18} color={colors.buttonPrimaryForeground} />
          <Text style={[s.addBtnText, { color: colors.buttonPrimaryForeground }]}>
            {activeTab === 'birthdays' ? 'Birthday' : 'Event'}
          </Text>
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={[s.tabRow, { backgroundColor: card, borderColor: border }]}>
        {(['birthdays', 'holidays'] as TabType[]).map((tab) => (
          <Pressable
            key={tab}
            style={[s.tabBtn, activeTab === tab && [s.tabBtnActive, { backgroundColor: colors.buttonPrimary }]]}
            onPress={() => setActiveTab(tab)}
          >
            <Ionicons
              name={tab === 'birthdays' ? 'gift' : 'sunny'}
              size={16}
              color={activeTab === tab ? colors.buttonPrimaryForeground : sub}
            />
            <Text style={[s.tabBtnText, { color: activeTab === tab ? colors.buttonPrimaryForeground : sub }]}>
              {tab === 'birthdays' ? 'Birthdays' : 'Holidays'}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Summary Row */}
      <View style={s.summaryRow}>
        {activeTab === 'birthdays' ? (
          <>
            <View
              style={[
                s.summaryCard,
                {
                  backgroundColor: isDark ? 'rgba(236, 72, 153, 0.12)' : '#FDF2F8',
                  borderColor: isDark ? 'rgba(236, 72, 153, 0.28)' : '#FBCFE8',
                },
              ]}
            >
              <Text style={[s.summaryValue, { color: '#EC4899' }]}>
                {bdayData?.birthdays.filter(b => b.days_until === 0).length ?? 0}
              </Text>
              <Text style={[s.summaryLabel, { color: isDark ? '#F472B6' : '#BE185D' }]}>Today</Text>
            </View>
            <View
              style={[
                s.summaryCard,
                {
                  backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFF7F0',
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.28)' : '#FED7AA',
                },
              ]}
            >
              <Text style={[s.summaryValue, { color: '#F59E0B' }]}>
                {bdayData?.birthdays.filter(b => b.days_until <= 7 && b.days_until > 0).length ?? 0}
              </Text>
              <Text style={[s.summaryLabel, { color: isDark ? '#FBBF24' : '#D97706' }]}>This Week</Text>
            </View>
            <View
              style={[
                s.summaryCard,
                {
                  backgroundColor: isDark ? 'rgba(139, 92, 246, 0.14)' : '#F5F3FF',
                  borderColor: isDark ? 'rgba(139, 92, 246, 0.3)' : '#DDD6FE',
                },
              ]}
            >
              <Text style={[s.summaryValue, { color: '#8B5CF6' }]}>
                {bdayData?.birthdays.length ?? 0}
              </Text>
              <Text style={[s.summaryLabel, { color: isDark ? '#C4B5FD' : '#6C55C5' }]}>Total</Text>
            </View>
          </>
        ) : (
          <>
            <View
              style={[
                s.summaryCard,
                {
                  backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFFBEB',
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.28)' : '#FDE68A',
                },
              ]}
            >
              <Text style={[s.summaryValue, { color: '#F59E0B' }]}>
                {holidayData?.holidays.filter(h => Math.ceil((new Date(h.holiday_date).getTime() - Date.now()) / 86400000) <= 7).length ?? 0}
              </Text>
              <Text style={[s.summaryLabel, { color: isDark ? '#FBBF24' : '#D97706' }]}>This Week</Text>
            </View>
            <View
              style={[
                s.summaryCard,
                {
                  backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5',
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.28)' : '#A7F3D0',
                },
              ]}
            >
              <Text style={[s.summaryValue, { color: '#10B981' }]}>
                {holidayData?.holidays.length ?? 0}
              </Text>
              <Text style={[s.summaryLabel, { color: isDark ? '#34D399' : '#059669' }]}>Upcoming</Text>
            </View>
          </>
        )}
      </View>

      {isLoading ? (
        <View style={s.center}><ActivityIndicator color="#6C55C5" /></View>
      ) : data.length === 0 ? (
        <View style={s.center}>
          <Ionicons name={activeTab === 'birthdays' ? 'gift-outline' : 'sunny-outline'} size={48} color={sub} />
          <Text style={[s.emptyText, { color: text }]}>
            {activeTab === 'birthdays' ? 'No upcoming birthdays' : 'No upcoming holidays'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item: any) => item.id}
          renderItem={activeTab === 'birthdays' ? renderBirthday : renderHoliday as any}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 110 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void onRefresh();
              }}
              tintColor="#6C55C5"
            />
          }
        />
      )}

      {/* Create Birthday Entry Modal */}
      <Modal
        visible={showBirthdayModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowBirthdayModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
        >
          <View style={[s.modalCard, { backgroundColor: card, borderColor: border }]}>
            <View style={[s.modalHeader, { borderBottomColor: border }]}>
              <Text style={[s.modalTitle, { color: text }]}>Add Birthday Entry</Text>
              <Pressable onPress={() => setShowBirthdayModal(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={sub} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
              {(membersData?.members || []).length > 0 && (
                <View style={s.fieldGroup}>
                  <Text style={[s.fieldLabel, { color: sub }]}>Select Existing Member (Optional)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <Pressable
                      style={[
                        s.memberChip,
                        { backgroundColor: !bdayMemberId ? colors.buttonPrimary : colors.background, borderColor: border },
                      ]}
                      onPress={() => setBdayMemberId('')}
                    >
                      <Text style={{ color: !bdayMemberId ? colors.buttonPrimaryForeground : text, fontSize: 12, fontWeight: '600' }}>New Entry</Text>
                    </Pressable>
                    {(membersData?.members || []).map((m) => {
                      const selected = bdayMemberId === m.id;
                      return (
                        <Pressable
                          key={m.id}
                          style={[
                            s.memberChip,
                            { backgroundColor: selected ? colors.buttonPrimary : colors.background, borderColor: border },
                          ]}
                          onPress={() => setBdayMemberId(m.id)}
                        >
                          <Text style={{ color: selected ? colors.buttonPrimaryForeground : text, fontSize: 12, fontWeight: '600' }}>{m.name}</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {!bdayMemberId && (
                <>
                  <View style={s.fieldGroup}>
                    <Text style={[s.fieldLabel, { color: sub }]}>Name *</Text>
                    <TextInput
                      style={[s.input, { backgroundColor: colors.background, borderColor: border, color: text }]}
                      placeholder="e.g. Priya Verma"
                      placeholderTextColor={sub}
                      value={bdayName}
                      onChangeText={setBdayName}
                    />
                  </View>
                  <View style={s.fieldGroup}>
                    <Text style={[s.fieldLabel, { color: sub }]}>Email (Optional)</Text>
                    <TextInput
                      style={[s.input, { backgroundColor: colors.background, borderColor: border, color: text }]}
                      placeholder="priya@company.com"
                      placeholderTextColor={sub}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={bdayEmail}
                      onChangeText={setBdayEmail}
                    />
                  </View>
                  <View style={s.fieldGroup}>
                    <Text style={[s.fieldLabel, { color: sub }]}>Role (Optional)</Text>
                    <TextInput
                      style={[s.input, { backgroundColor: colors.background, borderColor: border, color: text }]}
                      placeholder="e.g. Designer"
                      placeholderTextColor={sub}
                      value={bdayRole}
                      onChangeText={setBdayRole}
                    />
                  </View>
                </>
              )}

              <DatePickerField label="Birthday Date *" value={bdayDate} onChangeDate={setBdayDate} placeholder="YYYY-MM-DD" />
            </ScrollView>

            <Pressable
              style={[s.saveBtn, { backgroundColor: colors.buttonPrimary, opacity: createBirthdayMutation.isPending ? 0.7 : 1 }]}
              disabled={createBirthdayMutation.isPending}
              onPress={() => {
                if (!bdayMemberId && !bdayName.trim()) {
                  Alert.alert('Validation', 'Please select a member or enter a name.');
                  return;
                }
                if (!bdayDate.trim()) {
                  Alert.alert('Validation', 'Please pick a birthday date.');
                  return;
                }
                createBirthdayMutation.mutate({
                  member_id: bdayMemberId || undefined,
                  name: bdayName.trim() || undefined,
                  email: bdayEmail.trim() || undefined,
                  role: bdayRole.trim() || undefined,
                  birthday: bdayDate.trim(),
                });
              }}
            >
              {createBirthdayMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
              ) : (
                <Text style={[s.saveBtnText, { color: colors.buttonPrimaryForeground }]}>Save Birthday</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Create Event / Holiday Entry Modal */}
      <Modal
        visible={showEventModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowEventModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
        >
          <View style={[s.modalCard, { backgroundColor: card, borderColor: border }]}>
            <View style={[s.modalHeader, { borderBottomColor: border }]}>
              <Text style={[s.modalTitle, { color: text }]}>Add Event / Holiday</Text>
              <Pressable onPress={() => setShowEventModal(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={sub} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
              <View style={s.fieldGroup}>
                <Text style={[s.fieldLabel, { color: sub }]}>Event Title *</Text>
                <TextInput
                  style={[s.input, { backgroundColor: colors.background, borderColor: border, color: text }]}
                  placeholder="e.g. Annual Townhall / Diwali Holiday"
                  placeholderTextColor={sub}
                  value={eventTitle}
                  onChangeText={setEventTitle}
                />
              </View>

              <DatePickerField label="Event Date *" value={eventDate} onChangeDate={setEventDate} placeholder="YYYY-MM-DD" />

              <View style={s.fieldGroup}>
                <Text style={[s.fieldLabel, { color: sub }]}>Category</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {['Company Event', 'Public Holiday', 'Celebration', 'Team Offsite'].map((cat) => (
                    <Pressable
                      key={cat}
                      style={[
                        s.memberChip,
                        { backgroundColor: eventCategory === cat ? colors.buttonPrimary : colors.background, borderColor: border },
                      ]}
                      onPress={() => setEventCategory(cat)}
                    >
                      <Text style={{ color: eventCategory === cat ? colors.buttonPrimaryForeground : text, fontSize: 12, fontWeight: '600' }}>{cat}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={s.fieldGroup}>
                <Text style={[s.fieldLabel, { color: sub }]}>Description (Optional)</Text>
                <TextInput
                  style={[s.input, { backgroundColor: colors.background, borderColor: border, color: text, minHeight: 64 }]}
                  placeholder="Optional details..."
                  placeholderTextColor={sub}
                  multiline
                  value={eventDescription}
                  onChangeText={setEventDescription}
                />
              </View>
            </ScrollView>

            <Pressable
              style={[s.saveBtn, { backgroundColor: colors.buttonPrimary, opacity: createHolidayMutation.isPending ? 0.7 : 1 }]}
              disabled={createHolidayMutation.isPending}
              onPress={() => {
                if (!eventTitle.trim()) {
                  Alert.alert('Validation', 'Please enter an event title.');
                  return;
                }
                if (!eventDate.trim()) {
                  Alert.alert('Validation', 'Please pick an event date.');
                  return;
                }
                createHolidayMutation.mutate({
                  title: eventTitle.trim(),
                  holiday_date: eventDate.trim(),
                  category: eventCategory,
                  description: eventDescription.trim() || undefined,
                });
              }}
            >
              {createHolidayMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
              ) : (
                <Text style={[s.saveBtnText, { color: colors.buttonPrimaryForeground }]}>Save Event</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#6C55C5', paddingHorizontal: 14, paddingVertical: 9, borderRadius: HOME_RADIUS.button },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: HOME_RADIUS.large, borderTopRightRadius: HOME_RADIUS.large, padding: 20, borderWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 12, marginBottom: 14, borderBottomWidth: 1 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  fieldGroup: { marginBottom: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: { borderRadius: HOME_RADIUS.card, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  memberChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: HOME_RADIUS.button, borderWidth: 1, marginRight: 6 },
  saveBtn: { backgroundColor: '#6C55C5', borderRadius: HOME_RADIUS.button, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, marginTop: 2 },
  tabRow: { flexDirection: 'row', marginHorizontal: 16, borderRadius: HOME_RADIUS.card, padding: 4, borderWidth: 1, marginBottom: 12 },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: HOME_RADIUS.button },
  tabBtnActive: { backgroundColor: '#6C55C5' },
  tabBtnText: { fontSize: 14, fontWeight: '700' },
  summaryRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 12 },
  summaryCard: { flex: 1, borderRadius: HOME_RADIUS.large, borderWidth: 1, padding: 12, alignItems: 'center' },
  summaryValue: { fontSize: 24, fontWeight: '800' },
  summaryLabel: { fontSize: 11, marginTop: 2, fontWeight: '600' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: HOME_RADIUS.large, borderWidth: 1, padding: 14 },
  dateBox: { width: 52, height: 52, borderRadius: HOME_RADIUS.card, alignItems: 'center', justifyContent: 'center' },
  dateDay: { fontSize: 20, fontWeight: '800' },
  dateMonth: { fontSize: 10, fontWeight: '600', marginTop: -2 },
  name: { fontSize: 14, fontWeight: '700' },
  roleText: { fontSize: 12, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: HOME_RADIUS.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyText: { fontSize: 15, fontWeight: '600' },
});
