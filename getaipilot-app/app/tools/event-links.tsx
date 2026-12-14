import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from '@/utils/haptics';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Calendar01Icon,
  Calendar03Icon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Copy01Icon,
  Delete02Icon,
  Link01Icon,
  Rocket01Icon,
  Share01Icon,
} from '@/constants/icons';
import { AppScreen } from '../../src/components/AppScreen';
import { AppTopBar } from '../../src/components/AppTopBar';
import { useAuth } from '../../src/contexts/AuthContext';
import { authStorage } from '../../src/core/storage/authStorage';
import { supabase } from '../../src/lib/supabase';
import { useTheme, getColors, AppColors, HOME_RADIUS } from '@/theme';

interface SavedEventLink {
  id: string;
  short_slug: string;
  event_name: string;
  location: string | null;
  event_url: string | null;
  notes: string | null;
  start_time: string;
  end_time: string | null;
  timezone: string;
  clicks: number;
  created_at: string;
}

interface EventTemplate {
  title: string;
  category: string;
  location: string;
  notes: string;
}

const EVENT_BASE_URL = 'https://getaipilot.in/e';
const buildPublicEventUrl = (slug: string) => `${EVENT_BASE_URL}/${slug}`;

const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'IST (India)' },
  { value: 'UTC', label: 'UTC' },
  { value: 'Europe/London', label: 'London' },
  { value: 'US/Eastern', label: 'US Eastern' },
  { value: 'US/Pacific', label: 'US Pacific' },
  { value: 'Asia/Singapore', label: 'Singapore' },
] as const;

const EVENT_TEMPLATES: EventTemplate[] = [
  {
    title: 'AI Automation Masterclass 2026',
    category: 'Webinar',
    location: 'Google Meet (Online)',
    notes: 'Learn how to build multi-channel Telegram & WhatsApp bots with AI telecalling agents.',
  },
  {
    title: '1-on-1 Growth Strategy Call',
    category: 'Consultation',
    location: 'Zoom Meeting',
    notes: 'Deep dive into your CRM pipeline and revenue automation roadmap.',
  },
  {
    title: 'Live Product Launch & Q&A',
    category: 'Live Stream',
    location: 'YouTube Live',
    notes: 'Exclusive first look at GetAiPilot features with live demo & Q&A.',
  },
];

function decodeJwtPayload(token?: string | null): Record<string, any> | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const decoded =
      typeof globalThis.atob === 'function' ? globalThis.atob(padded) : '';
    return decoded ? JSON.parse(decoded) : null;
  } catch {
    return null;
  }
}

function isSupabaseSessionToken(token?: string | null): boolean {
  const payload = decodeJwtPayload(token);
  return typeof payload?.iss === 'string' && payload.iss.includes('supabase.co');
}

function isTokenExpiredSoon(token?: string | null, bufferSec = 30): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return false;
  return payload.exp <= Math.floor(Date.now() / 1000) + bufferSec;
}

function normalizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function formatDateYmd(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getDefaultDateString(): string {
  return formatDateYmd(new Date(Date.now() + 86400000));
}

function generateRandomEventSlug(): string {
  return Math.random().toString(36).substring(2, 8);
}

function addDaysToTodayString(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatDateYmd(d);
}

function parseYmdDate(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  const fallback = new Date(Date.now() + 86400000);
  return {
    year: fallback.getFullYear(),
    month: fallback.getMonth(),
    day: fallback.getDate(),
  };
}

function formatDateLabel(dateStr: string): string {
  const { year, month, day } = parseYmdDate(dateStr);
  const d = new Date(year, month, day);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function buildCalendarGrid(year: number, month: number): (number | null)[] {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function zonedInputToUtcIso(dateStr: string, timeStr: string, tz: string): string | null {
  const cleanDate = dateStr.trim();
  const cleanTime = timeStr.trim() || '18:00';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate) || !/^\d{2}:\d{2}$/.test(cleanTime)) {
    return null;
  }
  const [y, m, d] = cleanDate.split('-').map(Number);
  const [hh, mm] = cleanTime.split(':').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59) {
    return null;
  }
  const utcGuess = Date.UTC(y, m - 1, d, hh, mm, 0);
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(new Date(utcGuess));
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
    const tzHour = get('hour') === 24 ? 0 : get('hour');
    const asUtc = Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      tzHour,
      get('minute'),
      get('second')
    );
    const offsetMs = asUtc - utcGuess;
    return new Date(utcGuess - offsetMs).toISOString();
  } catch {
    const fallback = new Date(`${cleanDate}T${cleanTime}:00`);
    return isNaN(fallback.getTime()) ? null : fallback.toISOString();
  }
}

function utcIsoToDateTimeParts(isoStr: string, tz: string): { date: string; time: string } {
  const date = new Date(isoStr);
  if (isNaN(date.getTime())) {
    return { date: getDefaultDateString(), time: '18:00' };
  }
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
    const hh = get('hour') === '24' ? '00' : get('hour');
    return {
      date: `${get('year')}-${get('month')}-${get('day')}`,
      time: `${hh}:${get('minute')}`,
    };
  } catch {
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
    };
  }
}

function formatReadableEventTime(isoStr: string, tz: string): string {
  const date = new Date(isoStr);
  if (isNaN(date.getTime())) return isoStr;
  try {
    return date.toLocaleString('en-US', {
      timeZone: tz,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}

export default function EventLinksScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const { user } = useAuth();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [eventName, setEventName] = useState('');
  const [shortSlug, setShortSlug] = useState('');
  const [eventDate, setEventDate] = useState(getDefaultDateString);
  const [eventTime, setEventTime] = useState('18:00');
  const [timezone, setTimezone] = useState<string>('Asia/Kolkata');
  const [location, setLocation] = useState('');
  const [eventUrl, setEventUrl] = useState('');
  const [notes, setNotes] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedEvents, setSavedEvents] = useState<SavedEventLink[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<SavedEventLink | null>(null);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const parsed = parseYmdDate(getDefaultDateString());
    return { year: parsed.year, month: parsed.month };
  });

  const openDatePicker = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const parsed = parseYmdDate(eventDate);
    setCalendarMonth({ year: parsed.year, month: parsed.month });
    setShowDatePicker(true);
  };

  const shiftCalendarMonth = (delta: number) => {
    setCalendarMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const handleSelectDay = (day: number) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    setEventDate(
      `${calendarMonth.year}-${pad(calendarMonth.month + 1)}-${pad(day)}`,
    );
    setShowDatePicker(false);
  };

  const calendarCells = useMemo(
    () => buildCalendarGrid(calendarMonth.year, calendarMonth.month),
    [calendarMonth.year, calendarMonth.month],
  );
  const todayDateStr = useMemo(() => formatDateYmd(new Date()), []);

  const ensureSupabaseAuth = useCallback(async (): Promise<string | null> => {
    try {
      const { data: sessionRes } = await supabase.auth.getSession();
      const sbSession = sessionRes?.session;
      if (sbSession?.access_token && sbSession?.user?.id) {
        if (!isTokenExpiredSoon(sbSession.access_token)) {
          return sbSession.user.id;
        }
        const { data: refreshed } = await supabase.auth.refreshSession();
        if (refreshed?.session?.user?.id && refreshed?.session?.access_token) {
          return refreshed.session.user.id;
        }
      }
    } catch {}

    try {
      const { accessToken, refreshToken } = await authStorage.getSession();
      if (accessToken && isSupabaseSessionToken(accessToken)) {
        const { data: hydrated } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken || '',
        });
        if (hydrated?.session?.user?.id && hydrated?.session?.access_token) {
          return hydrated.session.user.id;
        }
      }
    } catch {}

    try {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed?.session?.user?.id && refreshed?.session?.access_token) {
        return refreshed.session.user.id;
      }
    } catch {}

    return user?.id || null;
  }, [user?.id]);

  const fetchSavedEvents = useCallback(async () => {
    const uid = await ensureSupabaseAuth();
    if (!uid) {
      setSavedEvents([]);
      return;
    }
    try {
      setLoadingEvents(true);
      const { data, error } = await supabase
        .from('event_links')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[EventLinks] Failed to fetch events:', error.message);
        return;
      }
      const rows = (data || []) as SavedEventLink[];
      setSavedEvents(rows);
      setSelectedEvent((prev) => {
        if (prev) {
          const match = rows.find((r) => r.id === prev.id);
          if (match) return match;
        }
        return rows[0] || null;
      });
    } catch (err: any) {
      console.warn('[EventLinks] Fetch error:', err?.message);
    } finally {
      setLoadingEvents(false);
    }
  }, [ensureSupabaseAuth]);

  useEffect(() => {
    const loadTimer = setTimeout(() => {
      void fetchSavedEvents();
    }, 0);
    return () => clearTimeout(loadTimer);
  }, [fetchSavedEvents]);

  const resetForm = () => {
    setEditingId(null);
    setEventName('');
    setShortSlug('');
    setEventDate(getDefaultDateString());
    setEventTime('18:00');
    setTimezone('Asia/Kolkata');
    setLocation('');
    setEventUrl('');
    setNotes('');
  };

  const handleApplyTemplate = (tmpl: EventTemplate) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setEventName(tmpl.title);
    setLocation(tmpl.location);
    setNotes(tmpl.notes);
  };

  const handleSaveEvent = async () => {
    if (!eventName.trim()) {
      Alert.alert('Event Title Required', 'Please enter a title for your event.');
      return;
    }

    const startIso = zonedInputToUtcIso(eventDate, eventTime, timezone);
    if (!startIso) {
      Alert.alert(
        'Invalid Date or Time',
        'Please use YYYY-MM-DD for date (e.g. 2026-12-10) and HH:MM for time (e.g. 18:00).'
      );
      return;
    }

    const uid = await ensureSupabaseAuth();
    if (!uid) {
      Alert.alert('Sign In Required', 'Please sign in to save and publish event links.');
      return;
    }

    const sanitizedSlug = shortSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');

    if (shortSlug.trim() && !sanitizedSlug) {
      Alert.alert('Invalid Slug', 'Slug can only contain letters, numbers, hyphens, and underscores.');
      return;
    }

    setSaving(true);
    try {
      const slug = sanitizedSlug || generateRandomEventSlug();
      const payload = {
        user_id: uid,
        event_name: eventName.trim(),
        short_slug: slug,
        location: location.trim() || null,
        event_url: normalizeExternalUrl(eventUrl),
        notes: notes.trim() || null,
        start_time: startIso,
        end_time: null,
        timezone,
      };

      let savedRow: SavedEventLink | null = null;
      if (editingId) {
        const { data, error } = await supabase
          .from('event_links')
          .update(payload)
          .eq('id', editingId)
          .eq('user_id', uid)
          .select()
          .single();

        if (error) {
          if (error.code === '23505') {
            Alert.alert('Slug Taken', 'That short slug is already in use. Please try another.');
            return;
          }
          throw error;
        }
        savedRow = data as SavedEventLink;
        setSavedEvents((prev) => prev.map((item) => (item.id === editingId ? savedRow! : item)));
      } else {
        const { data, error } = await supabase
          .from('event_links')
          .insert([payload])
          .select()
          .single();

        if (error) {
          if (error.code === '23505') {
            Alert.alert('Slug Taken', 'That short slug is already in use. Please try another.');
            return;
          }
          throw error;
        }
        savedRow = data as SavedEventLink;
        setSavedEvents((prev) => [savedRow!, ...prev]);
      }

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setSelectedEvent(savedRow);
      resetForm();
      Alert.alert(
        editingId ? 'Event Updated' : 'Event Link Created',
        `Your live event page is ready at:\n${buildPublicEventUrl(savedRow.short_slug)}`
      );
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 150);
    } catch (err: any) {
      console.error('[EventLinks] Save error:', err);
      Alert.alert('Save Failed', err?.message || 'Could not save event link.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditEvent = (item: SavedEventLink) => {
    const tz = item.timezone || 'UTC';
    const { date, time } = utcIsoToDateTimeParts(item.start_time, tz);
    setEditingId(item.id);
    setEventName(item.event_name);
    setShortSlug(item.short_slug);
    setEventDate(date);
    setEventTime(time);
    setTimezone(tz);
    setLocation(item.location || '');
    setEventUrl(item.event_url || '');
    setNotes(item.notes || '');
    setSelectedEvent(item);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleDeleteEvent = (item: SavedEventLink) => {
    Alert.alert(
      'Delete Event Link?',
      `Are you sure you want to delete "${item.event_name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const uid = await ensureSupabaseAuth();
              if (!uid) return;
              const { error } = await supabase
                .from('event_links')
                .delete()
                .eq('id', item.id)
                .eq('user_id', uid);
              if (error) throw error;
              setSavedEvents((prev) => prev.filter((e) => e.id !== item.id));
              if (selectedEvent?.id === item.id) {
                setSelectedEvent(null);
              }
              if (editingId === item.id) {
                resetForm();
              }
            } catch (err: any) {
              Alert.alert('Delete Failed', err?.message || 'Could not delete event.');
            }
          },
        },
      ]
    );
  };

  const handleCopyUrl = async (slug: string, id: string) => {
    const url = buildPublicEventUrl(slug);
    await Clipboard.setStringAsync(url);
    setCopiedId(id);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 2000);
  };

  const handleShareEvent = async (item: SavedEventLink) => {
    const url = buildPublicEventUrl(item.short_slug);
    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      await Share.share({
        message: `You're invited to "${item.event_name}"!\n📅 ${formatReadableEventTime(item.start_time, item.timezone)} (${item.timezone})\n🔗 RSVP & Add to Calendar:\n${url}`,
        title: item.event_name,
      });
    } catch {}
  };

  const handleOpenUrl = (url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Unable to open link on this device.');
    });
  };

  return (
    <AppScreen safeArea={false} backgroundColor={colors.background}>
      <AppTopBar title="Event Links" showBack={true} />

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Creator / Editor Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.headerIconBubble}>
              <HugeiconsIcon icon={Calendar03Icon} size={20} color="#059669" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.cardTitle}>
                {editingId ? 'Edit Event Link' : 'Create Event Link'}
              </Text>
              <Text style={styles.cardSubtitle}>
                Publish a shareable event page synced with getaipilot.in/e/
              </Text>
            </View>
          </View>

          {/* Starter Templates */}
          {!editingId && (
            <>
              <Text style={styles.inputLabel}>Quick Templates</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.templateScroll}
              >
                {EVENT_TEMPLATES.map((tmpl) => (
                  <Pressable
                    key={tmpl.title}
                    cssInterop={false}
                    style={({ pressed }) => [
                      styles.templateChip,
                      pressed && { opacity: 0.8 },
                    ]}
                    onPress={() => handleApplyTemplate(tmpl)}
                  >
                    <HugeiconsIcon icon={Rocket01Icon} size={14} color={colors.accent} />
                    <Text style={styles.templateChipText}>{tmpl.category}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}

          {/* Event Title */}
          <View style={[styles.inputGroup, { marginTop: 12 }]}>
            <Text style={styles.inputLabel}>Event Title *</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                placeholder="Product Launch Webinar"
                placeholderTextColor={colors.mutedForeground}
                value={eventName}
                onChangeText={setEventName}
              />
            </View>
          </View>

          {/* Custom Short Slug */}
          <View style={[styles.inputGroup, { marginTop: 12 }]}>
            <Text style={styles.inputLabel}>Custom Short Slug (Optional)</Text>
            <View style={styles.inputBox}>
              <Text style={styles.slugPrefix}>getaipilot.in/e/</Text>
              <TextInput
                style={styles.textInput}
                placeholder="auto-generated"
                placeholderTextColor={colors.mutedForeground}
                value={shortSlug}
                onChangeText={setShortSlug}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {/* Date & Time Row */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <View style={[styles.inputGroup, { flex: 1.2 }]}>
              <Text style={styles.inputLabel}>Event Date *</Text>
              <Pressable
                cssInterop={false}
                style={({ pressed }) => [
                  styles.dateSelectorBtn,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={openDatePicker}
              >
                <HugeiconsIcon icon={Calendar01Icon} size={17} color="#059669" />
                <Text style={styles.dateSelectorText} numberOfLines={1}>
                  {formatDateLabel(eventDate)}
                </Text>
              </Pressable>
            </View>
            <View style={[styles.inputGroup, { flex: 0.8 }]}>
              <Text style={styles.inputLabel}>Time (24h HH:MM) *</Text>
              <View style={styles.inputBox}>
                <TextInput
                  style={styles.textInput}
                  placeholder="18:00"
                  placeholderTextColor={colors.mutedForeground}
                  value={eventTime}
                  onChangeText={setEventTime}
                  autoCapitalize="none"
                />
              </View>
            </View>
          </View>

          {/* Quick Date Presets */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingTop: 8, paddingBottom: 2 }}
          >
            {[
              { label: 'Today', date: addDaysToTodayString(0) },
              { label: 'Tomorrow', date: addDaysToTodayString(1) },
              { label: 'In 3 Days', date: addDaysToTodayString(3) },
              { label: 'Next Week', date: addDaysToTodayString(7) },
            ].map((preset) => {
              const active = eventDate === preset.date;
              return (
                <Pressable
                  key={preset.label}
                  cssInterop={false}
                  style={({ pressed }) => [
                    styles.platformChip,
                    active && styles.platformChipActive,
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                    setEventDate(preset.date);
                  }}
                >
                  <Text
                    style={[
                      styles.platformChipText,
                      active && styles.platformChipTextActive,
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Timezone Selector */}
          <View style={[styles.inputGroup, { marginTop: 12 }]}>
            <Text style={styles.inputLabel}>Timezone</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              {TIMEZONES.map((tz) => {
                const active = timezone === tz.value;
                return (
                  <Pressable
                    key={tz.value}
                    cssInterop={false}
                    style={({ pressed }) => [
                      styles.platformChip,
                      active && styles.platformChipActive,
                      pressed && { opacity: 0.85 },
                    ]}
                    onPress={() => setTimezone(tz.value)}
                  >
                    <Text
                      style={[
                        styles.platformChipText,
                        active && styles.platformChipTextActive,
                      ]}
                    >
                      {tz.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Location */}
          <View style={[styles.inputGroup, { marginTop: 10 }]}>
            <Text style={styles.inputLabel}>Location / Venue (Optional)</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                placeholder="Google Meet, Zoom, or Street Address"
                placeholderTextColor={colors.mutedForeground}
                value={location}
                onChangeText={setLocation}
              />
            </View>
          </View>

          {/* Event URL */}
          <View style={[styles.inputGroup, { marginTop: 12 }]}>
            <Text style={styles.inputLabel}>Meeting / Join URL (Optional)</Text>
            <View style={styles.inputBox}>
              <HugeiconsIcon icon={Link01Icon} size={17} color={colors.mutedForeground} />
              <TextInput
                style={styles.textInput}
                placeholder="https://meet.google.com/abc-defg-hij"
                placeholderTextColor={colors.mutedForeground}
                value={eventUrl}
                onChangeText={setEventUrl}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {/* Notes */}
          <View style={[styles.inputGroup, { marginTop: 12 }]}>
            <Text style={styles.inputLabel}>Event Notes (Optional)</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Agenda, instructions, or welcome message..."
              placeholderTextColor={colors.mutedForeground}
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </View>

          {/* Save / Cancel Buttons */}
          <View style={styles.submitRow}>
            {editingId && (
              <Pressable
                cssInterop={false}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={resetForm}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
            )}
            <Pressable
              cssInterop={false}
              disabled={saving}
              style={({ pressed }) => [
                styles.saveBtn,
                { flex: 1 },
                (pressed || saving) && { opacity: 0.88 },
              ]}
              onPress={handleSaveEvent}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
              ) : (
                <HugeiconsIcon icon={Calendar01Icon} size={18} color={colors.buttonPrimaryForeground} />
              )}
              <Text style={styles.saveBtnText}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Event Link'
                    : 'Create Event Link'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Active Selected Event QR & Share Preview */}
        {selectedEvent && (
          <View style={styles.ticketCard}>
            <View style={styles.ticketHeader}>
              <View style={styles.ticketBadge}>
                <HugeiconsIcon icon={Calendar01Icon} size={14} color="#059669" />
                <Text style={styles.ticketBadgeText}>LIVE EVENT PASS</Text>
              </View>
              <View style={styles.platformBadge}>
                <Text style={styles.platformBadgeText}>
                  {selectedEvent.clicks || 0} views
                </Text>
              </View>
            </View>

            <Text style={styles.ticketTitle}>{selectedEvent.event_name}</Text>
            <Text style={styles.ticketUrl} numberOfLines={1} selectable>
              {buildPublicEventUrl(selectedEvent.short_slug)}
            </Text>

            <View style={styles.ticketScheduleRow}>
              <View style={styles.scheduleItem}>
                <Text style={styles.scheduleLabel}>STARTS ({selectedEvent.timezone})</Text>
                <Text style={styles.scheduleValue}>
                  {formatReadableEventTime(selectedEvent.start_time, selectedEvent.timezone)}
                </Text>
              </View>
            </View>

            <View style={styles.qrWrapper}>
              <View style={styles.qrChassis}>
                <QRCode
                  value={buildPublicEventUrl(selectedEvent.short_slug)}
                  size={168}
                  color="#0F172A"
                  backgroundColor="#FFFFFF"
                  ecl="H"
                  logo={require('../../assets/images/logo-white-bg.png')}
                  logoSize={38}
                  logoBackgroundColor="#FFFFFF"
                  logoMargin={4}
                  logoBorderRadius={10}
                />
              </View>
              <Text style={styles.qrHint}>Scan to view event & add to calendar</Text>
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                cssInterop={false}
                style={({ pressed }) => [
                  styles.actionBtnPrimary,
                  pressed && { opacity: 0.88 },
                ]}
                onPress={() => handleOpenUrl(buildPublicEventUrl(selectedEvent.short_slug))}
              >
                <HugeiconsIcon icon={Calendar01Icon} size={15} color={colors.buttonPrimaryForeground} />
                <Text style={styles.actionBtnPrimaryText} numberOfLines={1}>
                  Open
                </Text>
              </Pressable>

              <Pressable
                cssInterop={false}
                style={({ pressed }) => [
                  styles.actionBtnSecondary,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => handleCopyUrl(selectedEvent.short_slug, selectedEvent.id)}
              >
                <HugeiconsIcon
                  icon={copiedId === selectedEvent.id ? CheckmarkCircle01Icon : Copy01Icon}
                  size={15}
                  color={copiedId === selectedEvent.id ? '#10B981' : colors.text}
                />
                <Text style={styles.actionBtnSecondaryText} numberOfLines={1}>
                  {copiedId === selectedEvent.id ? 'Copied!' : 'Copy'}
                </Text>
              </Pressable>

              <Pressable
                cssInterop={false}
                style={({ pressed }) => [
                  styles.actionBtnOutline,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => handleShareEvent(selectedEvent)}
              >
                <HugeiconsIcon icon={Share01Icon} size={15} color={colors.text} />
                <Text style={styles.actionBtnOutlineText} numberOfLines={1}>
                  Share
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Saved Events List (Synced with Web) */}
        <View style={styles.listCard}>
          <View style={styles.listHeaderRow}>
            <Text style={styles.listTitle}>Your Event Links</Text>
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{savedEvents.length}</Text>
            </View>
          </View>

          {loadingEvents ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="small" color="#059669" />
              <Text style={styles.emptyText}>Loading your events...</Text>
            </View>
          ) : savedEvents.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No event links yet. Create one above and it will sync with getaipilot.in.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {savedEvents.map((item) => {
                const isSelected = selectedEvent?.id === item.id;
                return (
                  <Pressable
                    key={item.id}
                    cssInterop={false}
                    onPress={() => setSelectedEvent(item)}
                    style={[
                      styles.savedItem,
                      isSelected && styles.savedItemActive,
                    ]}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.savedItemTitle} numberOfLines={1}>
                        {item.event_name}
                      </Text>
                      <Text style={styles.savedItemUrl} numberOfLines={1}>
                        getaipilot.in/e/{item.short_slug}
                      </Text>
                      <Text style={styles.savedItemMeta} numberOfLines={1}>
                        {formatReadableEventTime(item.start_time, item.timezone)} • {item.clicks || 0} views
                      </Text>
                    </View>
                    <View style={styles.savedItemActions}>
                      <Pressable
                        cssInterop={false}
                        onPress={() => handleEditEvent(item)}
                        style={styles.miniActionBtn}
                      >
                        <Text style={styles.miniActionText}>Edit</Text>
                      </Pressable>
                      <Pressable
                        cssInterop={false}
                        onPress={() => handleDeleteEvent(item)}
                        style={styles.miniDeleteBtn}
                      >
                        <HugeiconsIcon icon={Delete02Icon} size={15} color="#EF4444" />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Interactive Calendar Date Picker Modal */}
      <Modal
        visible={showDatePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDatePicker(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowDatePicker(false)}
        >
          <Pressable
            style={styles.calendarModalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.calendarModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <HugeiconsIcon icon={Calendar01Icon} size={18} color="#059669" />
                <Text style={styles.calendarModalTitle}>Select Event Date</Text>
              </View>
              <Pressable
                cssInterop={false}
                onPress={() => setShowDatePicker(false)}
                style={styles.modalCloseBtn}
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Month Navigation */}
            <View style={styles.calendarNavRow}>
              <Pressable
                cssInterop={false}
                onPress={() => shiftCalendarMonth(-1)}
                style={styles.calendarNavBtn}
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} size={16} color={colors.foreground} />
              </Pressable>
              <Text style={styles.calendarMonthLabel}>
                {MONTH_NAMES[calendarMonth.month]} {calendarMonth.year}
              </Text>
              <Pressable
                cssInterop={false}
                onPress={() => shiftCalendarMonth(1)}
                style={styles.calendarNavBtn}
              >
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} color={colors.foreground} />
              </Pressable>
            </View>

            {/* Weekday Row */}
            <View style={styles.weekdayRow}>
              {WEEKDAY_LABELS.map((dayName) => (
                <Text key={dayName} style={styles.weekdayLabel}>
                  {dayName}
                </Text>
              ))}
            </View>

            {/* Days Grid */}
            <View style={styles.daysGrid}>
              {calendarCells.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const pad = (n: number) => String(n).padStart(2, '0');
                const cellDate = `${calendarMonth.year}-${pad(calendarMonth.month + 1)}-${pad(day)}`;
                const isSelected = cellDate === eventDate;
                const isToday = cellDate === todayDateStr;

                return (
                  <Pressable
                    key={cellDate}
                    cssInterop={false}
                    onPress={() => handleSelectDay(day)}
                    style={({ pressed }) => [
                      styles.dayCell,
                      isToday && !isSelected && styles.dayCellToday,
                      isSelected && styles.dayCellSelected,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayCellText,
                        isToday && !isSelected && styles.dayCellTextToday,
                        isSelected && styles.dayCellTextSelected,
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Footer Shortcuts */}
            <View style={styles.calendarFooter}>
              <Pressable
                cssInterop={false}
                style={styles.calendarTodayBtn}
                onPress={() => {
                  const now = new Date();
                  setCalendarMonth({
                    year: now.getFullYear(),
                    month: now.getMonth(),
                  });
                  setEventDate(formatDateYmd(now));
                  setShowDatePicker(false);
                }}
              >
                <Text style={styles.calendarTodayBtnText}>Today</Text>
              </Pressable>
              <Pressable
                cssInterop={false}
                style={styles.calendarTodayBtn}
                onPress={() => {
                  const tomorrow = addDaysToTodayString(1);
                  const parsed = parseYmdDate(tomorrow);
                  setCalendarMonth({ year: parsed.year, month: parsed.month });
                  setEventDate(tomorrow);
                  setShowDatePicker(false);
                }}
              >
                <Text style={styles.calendarTodayBtnText}>Tomorrow</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </AppScreen>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    scrollContent: {
      padding: 16,
      paddingBottom: 44,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    cardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 16,
    },
    headerIconBubble: {
      width: 42,
      height: 42,
      borderRadius: HOME_RADIUS.card,
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#D1FAE5',
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: {
      fontSize: 16,
      lineHeight: 21,
      fontWeight: '700',
      color: colors.foreground,
    },
    cardSubtitle: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.mutedForeground,
      marginTop: 2,
    },
    inputLabel: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '700',
      color: colors.foreground,
      marginBottom: 6,
    },
    templateScroll: {
      gap: 8,
      paddingVertical: 4,
    },
    templateChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 34,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: HOME_RADIUS.sm,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
    },
    templateChipText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    inputGroup: {
      gap: 4,
    },
    inputBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 46,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.cardBorder,
      borderRadius: HOME_RADIUS.card,
      paddingHorizontal: 12,
      paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    },
    slugPrefix: {
      fontSize: 12.5,
      fontWeight: '700',
      color: colors.mutedForeground,
      includeFontPadding: false,
    },
    textInput: {
      flex: 1,
      fontSize: 14,
      lineHeight: 19,
      color: colors.foreground,
      padding: 0,
      textAlignVertical: 'center',
      includeFontPadding: false,
    },
    textArea: {
      minHeight: 74,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.cardBorder,
      borderRadius: HOME_RADIUS.card,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      lineHeight: 19,
      color: colors.foreground,
      textAlignVertical: 'top',
    },
    platformChip: {
      minHeight: 34,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: HOME_RADIUS.button,
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
    },
    platformChipActive: {
      backgroundColor: colors.buttonPrimary,
      borderColor: colors.buttonPrimary,
    },
    platformChipText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.textSecondary,
      includeFontPadding: false,
    },
    platformChipTextActive: {
      color: colors.buttonPrimaryForeground,
      fontWeight: '700',
    },
    submitRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 18,
    },
    saveBtn: {
      minHeight: 48,
      backgroundColor: colors.buttonPrimary,
      borderRadius: HOME_RADIUS.button,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 16,
    },
    saveBtnText: {
      fontSize: 14.5,
      lineHeight: 19,
      fontWeight: '700',
      color: colors.buttonPrimaryForeground,
      includeFontPadding: false,
    },
    cancelBtn: {
      minHeight: 48,
      paddingHorizontal: 16,
      borderRadius: HOME_RADIUS.button,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border,
    },
    cancelBtnText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    ticketCard: {
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    ticketHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    ticketBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#D1FAE5',
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: HOME_RADIUS.pill,
    },
    ticketBadgeText: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.7,
      color: '#059669',
    },
    platformBadge: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: HOME_RADIUS.sm,
    },
    platformBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    ticketTitle: {
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '800',
      color: colors.foreground,
      marginBottom: 4,
    },
    ticketUrl: {
      fontSize: 12.5,
      fontWeight: '700',
      color: '#059669',
      marginBottom: 12,
    },
    ticketScheduleRow: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : colors.surfaceSecondary,
      padding: 12,
      borderRadius: HOME_RADIUS.card,
      marginBottom: 14,
    },
    scheduleItem: {
      flex: 1,
    },
    scheduleLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.mutedForeground,
      letterSpacing: 0.5,
      marginBottom: 3,
    },
    scheduleValue: {
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.foreground,
    },
    qrWrapper: {
      alignItems: 'center',
      marginBottom: 16,
    },
    qrChassis: {
      backgroundColor: '#FFFFFF',
      padding: 18,
      borderRadius: HOME_RADIUS.large,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 4,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : '#F1F5F9',

    },
    qrHint: {
      fontSize: 11.5,
      fontWeight: '600',
      color: colors.mutedForeground,
      marginTop: 10,
      textAlign: 'center',
    },
    actionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    actionBtnPrimary: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.buttonPrimary,
      paddingHorizontal: 10,
      paddingVertical: 11,
      borderRadius: HOME_RADIUS.button,
    },
    actionBtnPrimaryText: {
      fontSize: 13,
      lineHeight: 17,
      fontWeight: '700',
      color: colors.buttonPrimaryForeground,
      includeFontPadding: false,
    },
    actionBtnSecondary: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(108, 85, 197, 0.18)',
      paddingHorizontal: 10,
      paddingVertical: 11,
      borderRadius: HOME_RADIUS.sm,
    },
    actionBtnSecondaryText: {
      fontSize: 13,
      lineHeight: 17,
      fontWeight: '700',
      color: colors.text,
      includeFontPadding: false,
    },
    actionBtnOutline: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: 'transparent',
      borderWidth: 1.2,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : colors.cardBorder,
      paddingHorizontal: 10,
      paddingVertical: 11,
      borderRadius: HOME_RADIUS.sm,
    },
    actionBtnOutlineText: {
      fontSize: 13,
      lineHeight: 17,
      fontWeight: '700',
      color: colors.text,
      includeFontPadding: false,
    },
    listCard: {
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 18,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    listHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    listTitle: {
      fontSize: 15.5,
      fontWeight: '700',
      color: colors.foreground,
    },
    countPill: {
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.18)' : '#D1FAE5',
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: HOME_RADIUS.pill,
    },
    countPillText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#059669',
    },
    emptyBox: {
      paddingVertical: 18,
      alignItems: 'center',
      gap: 8,
    },
    emptyText: {
      fontSize: 12.5,
      lineHeight: 18,
      textAlign: 'center',
      color: colors.mutedForeground,
    },
    savedItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: HOME_RADIUS.large,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
    },
    savedItemActive: {
      borderColor: '#059669',
    },
    savedItemTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.foreground,
    },
    savedItemUrl: {
      fontSize: 12,
      fontWeight: '600',
      color: '#059669',
      marginTop: 2,
    },
    savedItemMeta: {
      fontSize: 11.5,
      color: colors.mutedForeground,
      marginTop: 2,
    },
    savedItemActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    miniActionBtn: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: HOME_RADIUS.button,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : colors.border,
    },
    miniActionText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.foreground,
    },
    miniDeleteBtn: {
      padding: 7,
      borderRadius: HOME_RADIUS.button,
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.14)' : '#FEE2E2',
    },
    dateSelectorBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 46,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.cardBorder,
      borderRadius: HOME_RADIUS.sm,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    dateSelectorText: {
      flex: 1,
      fontSize: 13.5,
      lineHeight: 18,
      fontWeight: '600',
      color: colors.foreground,
      includeFontPadding: false,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.56)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    calendarModalCard: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 18,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : colors.cardBorder,

    },
    calendarModalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    calendarModalTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.foreground,
    },
    modalCloseBtn: {
      width: 30,
      height: 30,
      borderRadius: HOME_RADIUS.button,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : colors.surfaceSecondary,
    },
    calendarNavRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    calendarNavBtn: {
      width: 34,
      height: 34,
      borderRadius: HOME_RADIUS.button,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary,
    },
    calendarMonthLabel: {
      fontSize: 14.5,
      fontWeight: '700',
      color: colors.foreground,
    },
    weekdayRow: {
      flexDirection: 'row',
      marginBottom: 6,
    },
    weekdayLabel: {
      width: '14.2857%',
      textAlign: 'center',
      fontSize: 11.5,
      fontWeight: '700',
      color: colors.mutedForeground,
      paddingVertical: 4,
    },
    daysGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    dayCell: {
      width: '14.2857%',
      aspectRatio: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: HOME_RADIUS.card,
    },
    dayCellToday: {
      borderWidth: 1,
      borderColor: '#059669',
    },
    dayCellSelected: {
      backgroundColor: '#059669',
    },
    dayCellText: {
      fontSize: 13.5,
      fontWeight: '600',
      color: colors.foreground,
    },
    dayCellTextToday: {
      color: '#059669',
      fontWeight: '700',
    },
    dayCellTextSelected: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    calendarFooter: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 8,
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    calendarTodayBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: HOME_RADIUS.button,
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#D1FAE5',
    },
    calendarTodayBtnText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: '#059669',
    },
  });
