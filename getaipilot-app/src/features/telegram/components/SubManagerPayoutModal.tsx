import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { SubManagerLinkedAccount, subManagerService } from '../api/subManagerService';

interface SubManagerPayoutModalProps {
  visible: boolean;
  onClose: () => void;
  linkedAccount: SubManagerLinkedAccount | null;
  onSuccess: () => void;
}

const BUSINESS_TYPES = [
  { key: 'proprietorship', label: 'Proprietorship' },
  { key: 'partnership', label: 'Partnership' },
  { key: 'llp', label: 'LLP' },
  { key: 'private_limited', label: 'Private Limited' },
  { key: 'public_limited', label: 'Public Limited' },
];

export const SubManagerPayoutModal: React.FC<SubManagerPayoutModalProps> = ({
  visible,
  onClose,
  linkedAccount,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const insets = useSafeAreaInsets();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('proprietorship');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [tncAccepted, setTncAccepted] = useState(false);

  useEffect(() => {
    if (visible) {
      if (linkedAccount) {
        setEditing(false);
        setBusinessName(linkedAccount.business_name || '');
        setBusinessType(linkedAccount.business_type || 'proprietorship');
        setEmail(linkedAccount.client_email || '');
        setPhone(linkedAccount.client_phone || '');
        setAccountName(linkedAccount.bank_account_name || '');
        const acctNo = linkedAccount.bank_account_number || '';
        setAccountNumber(acctNo === '0000000000' || acctNo === 'Pending' ? '' : acctNo);
        const ifsc = linkedAccount.bank_ifsc_code || '';
        setIfscCode(ifsc === 'Pending' ? '' : ifsc);
      } else {
        setEditing(true);
        setBusinessName('');
        setBusinessType('proprietorship');
        setEmail('');
        setPhone('');
        setAccountName('');
        setAccountNumber('');
        setIfscCode('');
      }
      setTncAccepted(false);
    }
  }, [visible, linkedAccount]);

  const statusLower = String(linkedAccount?.razorpay_account_status || '').toLowerCase();
  const isVerified = statusLower === 'active' || statusLower === 'activated';

  const handleSubmit = async () => {
    if (!businessName.trim() || !email.trim() || !phone.trim() || !accountName.trim() || !accountNumber.trim() || !ifscCode.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all required business and bank details.');
      return;
    }
    if (!linkedAccount && (!street.trim() || !city.trim() || !stateName.trim() || !/^[1-9]\d{5}$/.test(postalCode.trim()))) {
      Alert.alert('Registered Address Required', 'Please enter your street address, city, state, and valid 6-digit PIN code.');
      return;
    }
    if (!tncAccepted) {
      Alert.alert('Terms Required', 'Please accept the Razorpay Route & payout terms to continue.');
      return;
    }

    try {
      setSaving(true);
      if (Platform.OS !== 'web') Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)).catch(() => {});
      const res = await subManagerService.saveLinkedAccount({
        business_name: businessName.trim(),
        business_type: businessType,
        client_email: email.trim(),
        client_phone: phone.trim(),
        bank_account_name: accountName.trim(),
        bank_account_number: accountNumber.trim(),
        bank_ifsc_code: ifscCode.trim().toUpperCase(),
        address_street: street.trim() || undefined,
        address_city: city.trim() || undefined,
        address_state: stateName.trim() || undefined,
        address_postal_code: postalCode.trim() || undefined,
        tnc_accepted: true,
      });

      if (Platform.OS !== 'web') Promise.resolve(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
      Alert.alert('Success', res?.message || 'Payout bank account connected successfully.');
      onSuccess();
      onClose();
    } catch (err: any) {
      Alert.alert('Setup Failed', err?.message || 'Could not connect bank account.');
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = () => {
    if (!linkedAccount) return;
    Alert.alert(
      'Disconnect Bank Account',
      'Are you sure you want to disconnect this payout bank account? New checkouts will be paused until you reconnect one.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            try {
              setDisconnecting(true);
              await subManagerService.disconnectLinkedAccount(linkedAccount.id);
              Alert.alert('Disconnected', 'Payout bank account has been disconnected.');
              onSuccess();
              onClose();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to disconnect account.');
            } finally {
              setDisconnecting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: Platform.OS === 'android' ? insets.top : 12 }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Bank & Payout KYC</Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
              90% creator share with 24-hour rolling security hold
            </Text>
          </View>
          <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.backgroundSecondary }]}>
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 16 }}>
          {linkedAccount && !editing ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={[styles.iconBadge, { backgroundColor: isVerified ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)' }]}>
                    <Ionicons
                      name={isVerified ? 'shield-checkmark' : 'time-outline'}
                      size={20}
                      color={isVerified ? '#10B981' : '#F59E0B'}
                    />
                  </View>
                  <View>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>{linkedAccount.business_name}</Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {linkedAccount.razorpay_account_id || 'Pending ID'}
                    </Text>
                  </View>
                </View>
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: HOME_RADIUS.pill,
                    backgroundColor: isVerified ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isVerified ? '#10B981' : '#F59E0B' }}>
                    {isVerified ? 'Verified' : linkedAccount.razorpay_account_status || 'Pending'}
                  </Text>
                </View>
              </View>

              {[
                { label: 'Account Holder', value: linkedAccount.bank_account_name || '—' },
                {
                  label: 'Account Number',
                  value: linkedAccount.bank_account_number
                    ? `•••• ${linkedAccount.bank_account_number.slice(-4)}`
                    : '—',
                },
                { label: 'IFSC Code', value: linkedAccount.bank_ifsc_code || '—' },
                { label: 'Email', value: linkedAccount.client_email || '—' },
                { label: 'Phone', value: linkedAccount.client_phone || '—' },
              ].map((row, idx) => (
                <View key={idx} style={[styles.detailRow, { borderBottomColor: colors.border }]}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>{row.label}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>{row.value}</Text>
                </View>
              ))}

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                <Pressable
                  onPress={() => setEditing(true)}
                  style={[styles.secondaryBtn, { flex: 1, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                >
                  <Ionicons name="create-outline" size={16} color={colors.text} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>Update Bank</Text>
                </Pressable>
                <Pressable
                  onPress={handleDisconnect}
                  disabled={disconnecting}
                  style={[styles.secondaryBtn, { flex: 1, borderColor: 'rgba(239,68,68,0.3)', backgroundColor: 'rgba(239,68,68,0.08)' }]}
                >
                  {disconnecting ? (
                    <ActivityIndicator size="small" color="#EF4444" />
                  ) : (
                    <>
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#EF4444' }}>Disconnect</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder, gap: 12 }]}>
                <Text style={[styles.sectionLabel, { color: colors.text }]}>Business & Contact Details</Text>

                <View>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Business / Creator Name *</Text>
                  <TextInput
                    value={businessName}
                    onChangeText={setBusinessName}
                    placeholder="e.g. Alpha Signals Research"
                    placeholderTextColor={colors.textSecondary}
                    style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                  />
                </View>

                <View>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Business Type</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {BUSINESS_TYPES.map((bt) => {
                      const active = businessType === bt.key;
                      return (
                        <Pressable
                          key={bt.key}
                          onPress={() => setBusinessType(bt.key)}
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
                            {bt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Email *</Text>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="you@domain.com"
                      placeholderTextColor={colors.textSecondary}
                      style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Phone *</Text>
                    <TextInput
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                      placeholder="9876543210"
                      placeholderTextColor={colors.textSecondary}
                      style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                    />
                  </View>
                </View>
              </View>

              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder, gap: 12 }]}>
                <Text style={[styles.sectionLabel, { color: colors.text }]}>Bank Account (IMPS / NEFT)</Text>

                <View>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Account Holder Name *</Text>
                  <TextInput
                    value={accountName}
                    onChangeText={setAccountName}
                    placeholder="Exact name as per bank"
                    placeholderTextColor={colors.textSecondary}
                    style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                  />
                </View>

                <View>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Bank Account Number *</Text>
                  <TextInput
                    value={accountNumber}
                    onChangeText={setAccountNumber}
                    keyboardType="number-pad"
                    placeholder="Enter account number"
                    placeholderTextColor={colors.textSecondary}
                    style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                  />
                </View>

                <View>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>IFSC Code *</Text>
                  <TextInput
                    value={ifscCode}
                    onChangeText={(t) => setIfscCode(t.toUpperCase())}
                    autoCapitalize="characters"
                    placeholder="e.g. HDFC0001234"
                    placeholderTextColor={colors.textSecondary}
                    style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>City *</Text>
                    <TextInput
                      value={city}
                      onChangeText={setCity}
                      placeholder="Mumbai"
                      placeholderTextColor={colors.textSecondary}
                      style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>State *</Text>
                    <TextInput
                      value={stateName}
                      onChangeText={setStateName}
                      placeholder="Maharashtra"
                      placeholderTextColor={colors.textSecondary}
                      style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 2 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Street Address *</Text>
                    <TextInput
                      value={street}
                      onChangeText={setStreet}
                      placeholder="Building, Street, Area"
                      placeholderTextColor={colors.textSecondary}
                      style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>PIN Code *</Text>
                    <TextInput
                      value={postalCode}
                      onChangeText={setPostalCode}
                      keyboardType="number-pad"
                      maxLength={6}
                      placeholder="400001"
                      placeholderTextColor={colors.textSecondary}
                      style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                    />
                  </View>
                </View>
              </View>

              <Pressable
                onPress={() => setTncAccepted(!tncAccepted)}
                style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 4 }}
              >
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: HOME_RADIUS.sm,
                    borderWidth: 1.5,
                    borderColor: tncAccepted ? colors.buttonPrimary : colors.cardBorder,
                    backgroundColor: tncAccepted ? colors.buttonPrimary : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 2,
                  }}
                >
                  {tncAccepted && <Ionicons name="checkmark" size={14} color={colors.buttonPrimaryForeground} />}
                </View>
                <Text style={{ flex: 1, fontSize: 12, lineHeight: 18, color: colors.textSecondary }}>
                  I accept the Razorpay Route Linked Account terms, 10% platform fee, and 24-hour rolling security hold policy.
                </Text>
              </Pressable>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                {linkedAccount && (
                  <Pressable
                    onPress={() => setEditing(false)}
                    style={[styles.secondaryBtn, { flex: 1, borderColor: colors.cardBorder, backgroundColor: colors.backgroundSecondary }]}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>Cancel</Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={handleSubmit}
                  disabled={saving}
                  style={[styles.primaryBtn, { flex: 2, backgroundColor: colors.buttonPrimary }]}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
                  ) : (
                    <>
                      <Ionicons name="shield-checkmark-outline" size={17} color={colors.buttonPrimaryForeground} />
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.buttonPrimaryForeground }}>
                        {linkedAccount ? 'Save Bank Details' : 'Connect Payout Account'}
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          )}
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
  iconBadge: { width: 40, height: 40, borderRadius: HOME_RADIUS.card, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  sectionLabel: { fontSize: 14, fontWeight: '800', marginBottom: 2 },
  fieldLabel: { fontSize: 11, fontWeight: '700', marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderRadius: HOME_RADIUS.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: HOME_RADIUS.button,
    paddingVertical: 13,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
    paddingVertical: 12,
  },
});
