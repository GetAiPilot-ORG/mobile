import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import {
  SubManagerCommunity,
  SubManagerPage,
  subManagerService,
} from '../api/subManagerService';

interface SubManagerModalProps {
  visible: boolean;
  onClose: () => void;
  communities?: SubManagerCommunity[];
  editingPage?: Partial<SubManagerPage> | null;
  onSuccess?: () => void;
  // Kept for backward compatibility with existing callers
  onSubmit?: (data: any) => Promise<void>;
  isLoading?: boolean;
  chats?: any[];
  initialMode?: 'admin' | 'create';
}

interface PlanDraft {
  id?: string;
  name: string;
  price: string;
  durationDays: number;
  durationLabel: string;
}

const DURATION_PRESETS = [
  { label: '1 Month', days: 30 },
  { label: '3 Months', days: 90 },
  { label: '6 Months', days: 180 },
  { label: '1 Year', days: 365 },
];

export const SubManagerModal: React.FC<SubManagerModalProps> = ({
  visible,
  onClose,
  communities: propCommunities = [],
  editingPage = null,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const insets = useSafeAreaInsets();

  const isEditMode = Boolean(editingPage?.id);

  const [communities, setCommunities] = useState<SubManagerCommunity[]>(propCommunities);
  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [buttonText, setButtonText] = useState('Join Channel');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [pixelId, setPixelId] = useState('');

  const [plans, setPlans] = useState<PlanDraft[]>([]);
  const [planName, setPlanName] = useState('');
  const [planPrice, setPlanPrice] = useState('999');
  const [planDurationDays, setPlanDurationDays] = useState(30);
  const [planDurationLabel, setPlanDurationLabel] = useState('1 Month');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setCommunities(propCommunities);

    if (editingPage?.id) {
      setTitle(editingPage.title || '');
      setSlug(editingPage.slug || '');
      setSlugTouched(true);
      setDescription(editingPage.description || '');
      setLogoUrl(editingPage.logo_url || '');
      setButtonText(editingPage.main_button_text || 'Join Channel');
      setTheme(editingPage.theme === 'dark' ? 'dark' : 'light');
      setPixelId(editingPage.pixel_id || '');
      setSelectedCommunityId(
        editingPage.community_id ? Number(editingPage.community_id) : propCommunities[0]?.id ?? null
      );
      setPlans(
        Array.isArray(editingPage.plans)
          ? editingPage.plans.map((p) => ({
              id: p.id,
              name: p.name,
              price: String(p.price),
              durationDays: Number(p.duration_days) || 30,
              durationLabel:
                DURATION_PRESETS.find((d) => d.days === Number(p.duration_days))?.label ||
                `${p.duration_days} Days`,
            }))
          : []
      );
    } else {
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setDescription('');
      setLogoUrl('');
      setButtonText('Join Channel');
      setTheme('light');
      setPixelId('');
      setSelectedCommunityId(
        editingPage?.community_id
          ? Number(editingPage.community_id)
          : propCommunities[0]?.id ?? null
      );
      setPlans([]);
    }
    setPlanName('');
    setPlanPrice('999');
    setPlanDurationDays(30);
    setPlanDurationLabel('1 Month');
  }, [visible, editingPage, propCommunities]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      const autoSlug = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
      setSlug(autoSlug);
    }
  };

  const handleAddPlan = () => {
    const trimmedName = planName.trim() || `${planDurationLabel} Access`;
    const priceNum = parseFloat(planPrice);
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid price greater than ₹0.');
      return;
    }
    if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
    setPlans((prev) => [
      ...prev,
      {
        name: trimmedName,
        price: String(priceNum),
        durationDays: planDurationDays,
        durationLabel: planDurationLabel,
      },
    ]);
    setPlanName('');
    setPlanPrice('999');
  };

  const handleRemovePlan = (idx: number) => {
    setPlans((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!selectedCommunityId) {
      Alert.alert(
        'Select Channel',
        'Please verify a Telegram channel in the Channels tab first before publishing a page.'
      );
      return;
    }
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter a title for your subscription page.');
      return;
    }
    if (!slug.trim()) {
      Alert.alert('Slug Required', 'Please enter a URL slug (e.g. vip-signals).');
      return;
    }
    if (plans.length === 0) {
      Alert.alert('Add a Plan', 'Please add at least 1 pricing plan before saving.');
      return;
    }

    try {
      setSaving(true);
      if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)).catch(() => {});

      const selectedComm = communities.find((c) => c.id === selectedCommunityId);
      const saved = await subManagerService.saveLandingPage({
        id: editingPage?.id,
        communityId: selectedCommunityId,
        channelId: selectedComm?.telegram_chat_id ?? null,
        title: title.trim(),
        slug: slug.trim(),
        description: description.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
        buttonText: buttonText.trim() || 'Join Channel',
        theme,
        pixelId: pixelId.trim() || undefined,
        plans: plans.map((p) => ({
          id: p.id,
          name: p.name,
          price: parseFloat(p.price) || 0,
          durationDays: p.durationDays,
          currency: 'INR',
        })),
      });

      if (Platform.OS !== 'web') Promise.resolve(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
      Alert.alert(
        isEditMode ? 'Page Updated' : 'Page Published',
        `Live at https://getaipilot.in/p/${saved.slug}`
      );
      onSuccess?.();
      onClose();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Could not save subscription page.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: Platform.OS === 'android' ? insets.top : 12 },
        ]}
      >
        {/* Top Bar */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {isEditMode ? 'Edit Subscription Page' : 'New Subscription Page'}
            </Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
              Hosted checkout at getaipilot.in/p/{slug || 'your-slug'}
            </Text>
          </View>
          <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}>
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 14 }}>
          {/* 1. Target Verified Channel */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>1. Target Telegram Channel *</Text>
            {communities.length === 0 ? (
              <View style={{ padding: 12, borderRadius: HOME_RADIUS.card, backgroundColor: 'rgba(245,158,11,0.1)' }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#B45309' }}>
                  No verified channels yet. Go to SubManager → Channels and verify @Gapsubmanagerbot in a channel first.
                </Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {communities.map((c) => {
                  const active = selectedCommunityId === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => setSelectedCommunityId(c.id)}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: HOME_RADIUS.sm,
                        backgroundColor: active ? colors.buttonPrimary : colors.backgroundSecondary,
                        borderWidth: 1,
                        borderColor: active ? colors.buttonPrimary : colors.cardBorder,
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '700', color: active ? colors.buttonPrimaryForeground : colors.text }}>
                        {c.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* 2. Page Details */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder, gap: 10 }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>2. Page Branding & URL</Text>

            <View>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Page Title *</Text>
              <TextInput
                value={title}
                onChangeText={handleTitleChange}
                placeholder="e.g. Alpha Nifty VIP"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
              />
            </View>

            <View>
              <Text style={[styles.label, { color: colors.textSecondary }]}>URL Slug *</Text>
              <TextInput
                value={slug}
                onChangeText={(t) => {
                  setSlugTouched(true);
                  setSlug(t.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                }}
                autoCapitalize="none"
                placeholder="alpha-nifty-vip"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
              />
            </View>

            <View>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                placeholder="What subscribers get inside your private channel..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { minHeight: 74, textAlignVertical: 'top', color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Button Text</Text>
                <TextInput
                  value={buttonText}
                  onChangeText={setButtonText}
                  placeholder="Join Channel"
                  placeholderTextColor={colors.textSecondary}
                  style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Theme</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(['light', 'dark'] as const).map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setTheme(t)}
                      style={{
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: HOME_RADIUS.sm,
                        alignItems: 'center',
                        backgroundColor: theme === t ? colors.buttonPrimary : colors.backgroundSecondary,
                        borderWidth: 1,
                        borderColor: theme === t ? colors.buttonPrimary : colors.cardBorder,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme === t ? colors.buttonPrimaryForeground : colors.text }}>
                        {t === 'light' ? 'Light' : 'Dark'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Logo URL (Optional)</Text>
              <TextInput
                value={logoUrl}
                onChangeText={setLogoUrl}
                autoCapitalize="none"
                placeholder="https://..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
              />
            </View>

            <View>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Meta Pixel ID (Optional)</Text>
              <TextInput
                value={pixelId}
                onChangeText={setPixelId}
                placeholder="e.g. 123456789012345"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
              />
            </View>
          </View>

          {/* 3. Pricing Plans */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder, gap: 10 }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              3. Pricing Plans ({plans.length}) *
            </Text>

            {plans.map((p, idx) => (
              <View
                key={idx}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 12,
                  borderRadius: HOME_RADIUS.card,
                  backgroundColor: colors.backgroundSecondary,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>{p.name}</Text>
                  <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '700', marginTop: 2 }}>
                    ₹{p.price} · {p.durationLabel} ({p.durationDays}d)
                  </Text>
                </View>
                <Pressable onPress={() => handleRemovePlan(idx)} style={{ padding: 6 }}>
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                </Pressable>
              </View>
            ))}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={planName}
                onChangeText={setPlanName}
                placeholder="Plan name (e.g. VIP Monthly)"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { flex: 1.5, color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
              />
              <TextInput
                value={planPrice}
                onChangeText={setPlanPrice}
                keyboardType="numeric"
                placeholder="₹ Price"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {DURATION_PRESETS.map((d) => {
                const active = planDurationDays === d.days;
                return (
                  <Pressable
                    key={d.days}
                    onPress={() => {
                      setPlanDurationDays(d.days);
                      setPlanDurationLabel(d.label);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: HOME_RADIUS.sm,
                      backgroundColor: active ? colors.buttonPrimary : colors.backgroundSecondary,
                      borderWidth: 1,
                      borderColor: active ? colors.buttonPrimary : colors.cardBorder,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: active ? colors.buttonPrimaryForeground : colors.text }}>
                      {d.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={handleAddPlan}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 10,
                borderRadius: HOME_RADIUS.sm,
                borderWidth: 1,
                borderColor: colors.primary,
                backgroundColor: 'rgba(108,85,197,0.08)',
              }}
            >
              <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>Add Plan</Text>
            </Pressable>
          </View>

          {/* Submit */}
          <Pressable
            onPress={handleSubmit}
            disabled={saving}
            style={[styles.submitBtn, { backgroundColor: colors.buttonPrimary }]}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={18} color={colors.buttonPrimaryForeground} />
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.buttonPrimaryForeground }}>
                  {isEditMode ? 'Save Changes' : 'Publish Subscription Page'}
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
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
  headerTitle: { fontSize: 18, fontWeight: '800' },
  headerSub: { fontSize: 12, marginTop: 2 },
  closeBtn: { width: 34, height: 34, borderRadius: HOME_RADIUS.button, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: HOME_RADIUS.large, borderWidth: 1, padding: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '800', marginBottom: 6 },
  label: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: HOME_RADIUS.button,
  },
});
