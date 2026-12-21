import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DatePickerField } from '../../../components/DatePickerModal';
import { useContacts } from '../hooks/useContacts';
import { CRMInvoice } from '../types';

interface CreateInvoiceModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (invoice: Partial<Omit<CRMInvoice, 'items'>> & { items?: any[] }) => Promise<void>;
  isLoading?: boolean;
}

const GST_RATES = [0, 5, 12, 18, 28];

const makeDefaultInvoiceNumber = () => `INV-${Date.now().toString().slice(-6)}`;
const todayIso = () => new Date().toISOString().split('T')[0];

export const CreateInvoiceModal: React.FC<CreateInvoiceModalProps> = ({
  visible,
  onClose,
  onSubmit,
  isLoading = false,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [invoiceNumber, setInvoiceNumber] = useState(makeDefaultInvoiceNumber);
  const [contactId, setContactId] = useState('');
  const [invoiceType, setInvoiceType] = useState<'GST' | 'NON-GST'>('GST');
  const [gstMode, setGstMode] = useState<'EXCLUSIVE' | 'INCLUSIVE'>('EXCLUSIVE');
  const [date, setDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [rate, setRate] = useState('');
  const [gstRate, setGstRate] = useState<number>(18);
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const { data: contactsData } = useContacts({ limit: 50 });

  const totals = useMemo(() => {
    const qty = Math.max(Number.parseFloat(quantity) || 0, 0);
    const unitRate = Math.max(Number.parseFloat(rate) || 0, 0);
    const rawAmount = qty * unitRate;
    const effectiveGst = invoiceType === 'GST' ? gstRate : 0;

    if (gstMode === 'INCLUSIVE' && effectiveGst > 0) {
      const subtotal = rawAmount / (1 + effectiveGst / 100);
      const tax = rawAmount - subtotal;
      return {
        subtotal: Number(subtotal.toFixed(2)),
        tax: Number(tax.toFixed(2)),
        total: Number(rawAmount.toFixed(2)),
      };
    }

    const tax = (rawAmount * effectiveGst) / 100;
    return {
      subtotal: Number(rawAmount.toFixed(2)),
      tax: Number(tax.toFixed(2)),
      total: Number((rawAmount + tax).toFixed(2)),
    };
  }, [quantity, rate, gstRate, invoiceType, gstMode]);

  const resetForm = () => {
    setInvoiceNumber(makeDefaultInvoiceNumber());
    setContactId('');
    setInvoiceType('GST');
    setGstMode('EXCLUSIVE');
    setDate(todayIso());
    setDueDate('');
    setItemDesc('');
    setQuantity('1');
    setRate('');
    setGstRate(18);
    setNotes('');
    setErrorMessage('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!invoiceNumber.trim()) {
      setErrorMessage('Invoice number is required');
      return;
    }
    if (!itemDesc.trim()) {
      setErrorMessage('Item description is required');
      return;
    }
    if (!rate.trim() || Number.isNaN(Number(rate)) || Number(rate) <= 0) {
      setErrorMessage('Enter a valid item rate greater than 0');
      return;
    }

    try {
      setErrorMessage('');
      const halfTax = Number((totals.tax / 2).toFixed(2));
      await onSubmit({
        invoice_number: invoiceNumber.trim(),
        contact_id: contactId || null,
        invoice_type: invoiceType,
        gst_mode: gstMode,
        date: date || todayIso(),
        due_date: dueDate || null,
        status: 'DUE',
        subtotal: totals.subtotal,
        cgst_total: invoiceType === 'GST' ? halfTax : 0,
        sgst_total: invoiceType === 'GST' ? halfTax : 0,
        igst_total: 0,
        tax_total: totals.tax,
        total_amount: totals.total,
        amount_paid: 0,
        notes: notes.trim() || null,
        items: [
          {
            description: itemDesc.trim(),
            quantity: Number.parseFloat(quantity) || 1,
            rate: Number.parseFloat(rate) || 0,
            amount: totals.subtotal,
            gst_rate: invoiceType === 'GST' ? gstRate : 0,
            total_amount: totals.total,
          },
        ],
      });
      handleClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to create invoice');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
      >
        <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Create Invoice</Text>
              <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
                Generate GST or Non-GST invoice
              </Text>
            </View>
            <Pressable
              style={[styles.closeBtn, { backgroundColor: isDark ? '#252230' : '#F0EEF8' }]}
              onPress={handleClose}
              hitSlop={8}
            >
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Invoice Number *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: isDark ? '#202027' : '#F5F3FB', borderColor: colors.border, color: colors.text }]}
                value={invoiceNumber}
                onChangeText={setInvoiceNumber}
                placeholder="INV-0001"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Client / Contact (Optional)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
                <Pressable
                  style={[
                    styles.chip,
                    { backgroundColor: !contactId ? '#6C55C5' : isDark ? '#252230' : '#F0EEF8', borderColor: !contactId ? '#6C55C5' : colors.border },
                  ]}
                  onPress={() => setContactId('')}
                >
                  <Text style={{ color: !contactId ? '#FFF' : colors.text, fontSize: 12, fontWeight: '600' }}>None</Text>
                </Pressable>
                {(contactsData?.contacts || []).map((c) => {
                  const selected = contactId === c.id;
                  const label = `${c.first_name || ''} ${c.last_name || ''}`.trim() || c.email || 'Contact';
                  return (
                    <Pressable
                      key={c.id}
                      style={[
                        styles.chip,
                        { backgroundColor: selected ? '#6C55C5' : isDark ? '#252230' : '#F0EEF8', borderColor: selected ? '#6C55C5' : colors.border },
                      ]}
                      onPress={() => setContactId(c.id)}
                    >
                      <Text style={{ color: selected ? '#FFF' : colors.text, fontSize: 12, fontWeight: '600' }}>{label}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={[styles.label, { color: colors.textMuted }]}>Invoice Type</Text>
                <View style={styles.toggleRow}>
                  {(['GST', 'NON-GST'] as const).map((t) => (
                    <Pressable
                      key={t}
                      style={[
                        styles.toggleChip,
                        { backgroundColor: invoiceType === t ? '#6C55C5' : isDark ? '#252230' : '#F0EEF8' },
                      ]}
                      onPress={() => setInvoiceType(t)}
                    >
                      <Text style={{ color: invoiceType === t ? '#FFF' : colors.text, fontSize: 12, fontWeight: '700' }}>{t}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              {invoiceType === 'GST' && (
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={[styles.label, { color: colors.textMuted }]}>GST Mode</Text>
                  <View style={styles.toggleRow}>
                    {(['EXCLUSIVE', 'INCLUSIVE'] as const).map((m) => (
                      <Pressable
                        key={m}
                        style={[
                          styles.toggleChip,
                          { backgroundColor: gstMode === m ? '#6C55C5' : isDark ? '#252230' : '#F0EEF8' },
                        ]}
                        onPress={() => setGstMode(m)}
                      >
                        <Text style={{ color: gstMode === m ? '#FFF' : colors.text, fontSize: 11, fontWeight: '700' }}>
                          {m === 'EXCLUSIVE' ? 'Excl.' : 'Incl.'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <DatePickerField label="Invoice Date" value={date} onChangeDate={setDate} placeholder="YYYY-MM-DD" />
              </View>
              <View style={{ flex: 1 }}>
                <DatePickerField label="Due Date" value={dueDate} onChangeDate={setDueDate} placeholder="Optional" />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Item / Service Description *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: isDark ? '#202027' : '#F5F3FB', borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Social Media Retainer"
                placeholderTextColor={colors.textMuted}
                value={itemDesc}
                onChangeText={setItemDesc}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={[styles.label, { color: colors.textMuted }]}>Qty</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: isDark ? '#202027' : '#F5F3FB', borderColor: colors.border, color: colors.text }]}
                  keyboardType="numeric"
                  value={quantity}
                  onChangeText={setQuantity}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 2 }]}>
                <Text style={[styles.label, { color: colors.textMuted }]}>Rate (₹) *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: isDark ? '#202027' : '#F5F3FB', borderColor: colors.border, color: colors.text }]}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  value={rate}
                  onChangeText={setRate}
                />
              </View>
            </View>

            {invoiceType === 'GST' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textMuted }]}>GST Rate (%)</Text>
                <View style={styles.toggleRow}>
                  {GST_RATES.map((r) => (
                    <Pressable
                      key={r}
                      style={[
                        styles.toggleChip,
                        { backgroundColor: gstRate === r ? '#6C55C5' : isDark ? '#252230' : '#F0EEF8' },
                      ]}
                      onPress={() => setGstRate(r)}
                    >
                      <Text style={{ color: gstRate === r ? '#FFF' : colors.text, fontSize: 12, fontWeight: '700' }}>{r}%</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            <View style={[styles.summaryCard, { backgroundColor: isDark ? '#202027' : '#F5F3FB', borderColor: colors.border }]}>
              <View style={styles.summaryRow}>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>Subtotal</Text>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>₹{totals.subtotal.toLocaleString('en-IN')}</Text>
              </View>
              {invoiceType === 'GST' && (
                <View style={styles.summaryRow}>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>GST ({gstRate}%)</Text>
                  <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>₹{totals.tax.toLocaleString('en-IN')}</Text>
                </View>
              )}
              <View style={[styles.summaryRow, { marginTop: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.border }]}>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '800' }}>Total Amount</Text>
                <Text style={{ color: '#6C55C5', fontSize: 16, fontWeight: '800' }}>₹{totals.total.toLocaleString('en-IN')}</Text>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Notes</Text>
              <TextInput
                style={[styles.input, { backgroundColor: isDark ? '#202027' : '#F5F3FB', borderColor: colors.border, color: colors.text, minHeight: 60 }]}
                placeholder="Optional payment terms or notes..."
                placeholderTextColor={colors.textMuted}
                multiline
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Pressable
              style={[styles.cancelBtn, { backgroundColor: isDark ? '#252230' : '#F0EEF8' }]}
              onPress={handleClose}
              disabled={isLoading}
            >
              <Text style={[styles.cancelBtnText, { color: colors.text }]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.submitBtn, { backgroundColor: colors.buttonPrimary, opacity: isLoading ? 0.7 : 1 }]}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                }
                void handleSubmit();
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
              ) : (
                <>
                  <Ionicons name="receipt" size={16} color={colors.buttonPrimaryForeground} />
                  <Text style={[styles.submitBtnText, { color: colors.buttonPrimaryForeground }]}>Create Invoice</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: HOME_RADIUS.large, borderTopRightRadius: HOME_RADIUS.large, maxHeight: '90%', paddingBottom: 24, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  closeBtn: { width: 32, height: 32, borderRadius: HOME_RADIUS.button, alignItems: 'center', justifyContent: 'center' },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 20, marginTop: 10, padding: 10, borderRadius: HOME_RADIUS.button, backgroundColor: 'rgba(239,68,68,0.1)' },
  errorText: { color: '#EF4444', fontSize: 12, fontWeight: '600', flex: 1 },
  formScroll: { paddingHorizontal: 20, paddingTop: 14 },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: { borderRadius: HOME_RADIUS.card, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: HOME_RADIUS.button, borderWidth: 1, marginRight: 8 },
  toggleRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  toggleChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: HOME_RADIUS.button },
  summaryCard: { borderRadius: HOME_RADIUS.card, borderWidth: 1, padding: 12, marginBottom: 14, gap: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1 },
  cancelBtn: { flex: 1, paddingVertical: 13, borderRadius: HOME_RADIUS.button, alignItems: 'center' },
  cancelBtnText: { fontSize: 14, fontWeight: '700' },
  submitBtn: { flex: 2, flexDirection: 'row', gap: 6, paddingVertical: 13, borderRadius: HOME_RADIUS.button, alignItems: 'center', justifyContent: 'center' },
  submitBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
