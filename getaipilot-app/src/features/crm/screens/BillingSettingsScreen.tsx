import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from '@/utils/haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { crmApi } from '../api/crm.api';

export interface BillingSettingsScreenProps {
  onBack?: () => void;
}

export function BillingSettingsScreen({ onBack }: BillingSettingsScreenProps = {}) {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const router = useRouter();
  const queryClient = useQueryClient();

  const handleBack = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/products/crm');
  };

  const { data: settings, isLoading } = useQuery({
    queryKey: ['crm-billing-settings'],
    queryFn: () => crmApi.getBillingSettings(),
  });

  const [form, setForm] = useState({
    company_name: '',
    company_gstin: '',
    company_pan: '',
    company_address: '',
    company_state: 'Madhya Pradesh',
    company_state_code: '23',
    billing_email: '',
    contact_number: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_ifsc: '',
    bank_name: '',
    invoice_prefix_gst: 'MB',
    invoice_prefix_nongst: 'MBU',
    quotation_prefix: 'QTN',
    financial_year: '25-26',
    default_gst_rate: '18',
    terms_conditions: '',
  });

  useEffect(() => {
    if (settings && Object.keys(settings).length > 0) {
      setForm({
        company_name: settings.company_name || '',
        company_gstin: settings.company_gstin || '',
        company_pan: settings.company_pan || '',
        company_address: settings.company_address || '',
        company_state: settings.company_state || 'Madhya Pradesh',
        company_state_code: settings.company_state_code || '23',
        billing_email: settings.billing_email || '',
        contact_number: settings.contact_number || '',
        bank_account_name: settings.bank_account_name || '',
        bank_account_number: settings.bank_account_number || '',
        bank_ifsc: settings.bank_ifsc || '',
        bank_name: settings.bank_name || '',
        invoice_prefix_gst: settings.invoice_prefix_gst || 'MB',
        invoice_prefix_nongst: settings.invoice_prefix_nongst || 'MBU',
        quotation_prefix: settings.quotation_prefix || 'QTN',
        financial_year: settings.financial_year || '25-26',
        default_gst_rate: String(settings.default_gst_rate ?? 18),
        terms_conditions: settings.terms_conditions || '',
      });
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () =>
      crmApi.updateBillingSettings({
        ...form,
        default_gst_rate: Number(form.default_gst_rate) || 18,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-billing-settings'] });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      Alert.alert('Saved', 'Billing settings updated successfully.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.message || 'Failed to save billing settings');
    },
  });

  const renderField = (
    label: string,
    key: keyof typeof form,
    opts?: { placeholder?: string; keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad'; multiline?: boolean; autoCapitalize?: 'none' | 'characters' | 'sentences' }
  ) => (
    <View style={s.fieldGroup}>
      <Text style={[s.label, { color: colors.textMuted }]}>{label}</Text>
      <TextInput
        style={[
          s.input,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            color: colors.text,
            minHeight: opts?.multiline ? 72 : 44,
          },
        ]}
        value={form[key]}
        onChangeText={(val) => setForm((p) => ({ ...p, [key]: val }))}
        placeholder={opts?.placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={opts?.keyboardType || 'default'}
        multiline={opts?.multiline}
        autoCapitalize={opts?.autoCapitalize || 'sentences'}
      />
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={s.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            style={[s.backBtn, { backgroundColor: colors.surface }]}
            onPress={handleBack}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <View>
            <Text style={[s.title, { color: colors.text }]}>Billing Settings</Text>
            <Text style={[s.subtitle, { color: colors.textMuted }]}>Company tax, bank & invoice prefixes</Text>
          </View>
        </View>
        <Pressable
          style={[s.saveBtn, { backgroundColor: colors.buttonPrimary, opacity: saveMutation.isPending ? 0.7 : 1 }]}
          disabled={saveMutation.isPending}
          onPress={() => saveMutation.mutate()}
        >
          {saveMutation.isPending ? (
            <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
          ) : (
            <>
              <Ionicons name="save-outline" size={16} color={colors.buttonPrimaryForeground} />
              <Text style={[s.saveBtnText, { color: colors.buttonPrimaryForeground }]}>Save</Text>
            </>
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color="#6C55C5" />
        </View>
      ) : (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={[s.sectionTitle, { color: colors.text }]}>Company & Tax Details</Text>
            {renderField('Company Legal Name', 'company_name', { placeholder: 'e.g. Acme Technologies Pvt Ltd' })}
            {renderField('GSTIN', 'company_gstin', { placeholder: '23XXXXX1234X1Z5', autoCapitalize: 'characters' })}
            {renderField('PAN', 'company_pan', { placeholder: 'XXXXX1234X', autoCapitalize: 'characters' })}
            {renderField('Company Address', 'company_address', { placeholder: 'Full registered address', multiline: true })}
            <View style={s.row}>
              <View style={{ flex: 2, marginRight: 8 }}>{renderField('State', 'company_state')}</View>
              <View style={{ flex: 1 }}>{renderField('State Code', 'company_state_code', { keyboardType: 'numeric' })}</View>
            </View>
            {renderField('Billing Email', 'billing_email', { placeholder: 'billing@company.com', keyboardType: 'email-address', autoCapitalize: 'none' })}
            {renderField('Contact Number', 'contact_number', { placeholder: '+91 9876543210', keyboardType: 'phone-pad' })}

            <Text style={[s.sectionTitle, { color: colors.text, marginTop: 12 }]}>Bank Details</Text>
            {renderField('Account Holder Name', 'bank_account_name')}
            {renderField('Account Number', 'bank_account_number', { keyboardType: 'numeric' })}
            <View style={s.row}>
              <View style={{ flex: 1, marginRight: 8 }}>{renderField('IFSC Code', 'bank_ifsc', { autoCapitalize: 'characters' })}</View>
              <View style={{ flex: 1 }}>{renderField('Bank Name', 'bank_name')}</View>
            </View>

            <Text style={[s.sectionTitle, { color: colors.text, marginTop: 12 }]}>Numbering & Defaults</Text>
            <View style={s.row}>
              <View style={{ flex: 1, marginRight: 8 }}>{renderField('GST Prefix', 'invoice_prefix_gst', { autoCapitalize: 'characters' })}</View>
              <View style={{ flex: 1, marginRight: 8 }}>{renderField('Non-GST Prefix', 'invoice_prefix_nongst', { autoCapitalize: 'characters' })}</View>
              <View style={{ flex: 1 }}>{renderField('Quote Prefix', 'quotation_prefix', { autoCapitalize: 'characters' })}</View>
            </View>
            <View style={s.row}>
              <View style={{ flex: 1, marginRight: 8 }}>{renderField('Financial Year', 'financial_year', { placeholder: '25-26' })}</View>
              <View style={{ flex: 1 }}>{renderField('Default GST %', 'default_gst_rate', { keyboardType: 'numeric' })}</View>
            </View>
            {renderField('Terms & Conditions', 'terms_conditions', { placeholder: 'Default invoice/quotation terms...', multiline: true })}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 36, height: 36, borderRadius: HOME_RADIUS.button, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 12, marginTop: 2 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#6C55C5', paddingHorizontal: 14, paddingVertical: 9, borderRadius: HOME_RADIUS.button },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 80 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 10 },
  fieldGroup: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 5 },
  input: { borderRadius: HOME_RADIUS.card, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  row: { flexDirection: 'row' },
});
