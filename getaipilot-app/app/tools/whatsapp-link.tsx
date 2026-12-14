import React, { useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  Share,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from '@/utils/haptics';
import QRCode from 'react-native-qrcode-svg';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  WhatsappIcon,
  Copy01Icon,
  Share01Icon,
  QrCode01Icon,
  CheckmarkCircle01Icon,
  BubbleChatIcon,
  SmartPhone01Icon,
  ArrowUpRight01Icon,
} from '@/constants/icons';
import { AppScreen } from '../../src/components/AppScreen';
import { AppTopBar } from '../../src/components/AppTopBar';
import { useTheme, getColors, AppColors, HOME_RADIUS } from '@/theme';

interface CountryCodePreset {
  code: string;
  flag: string;
  name: string;
}

const COUNTRY_PRESETS: CountryCodePreset[] = [
  { code: '91', flag: '🇮🇳', name: '+91' },
  { code: '1', flag: '🇺🇸', name: '+1' },
  { code: '44', flag: '🇬🇧', name: '+44' },
  { code: '971', flag: '🇦🇪', name: '+971' },
  { code: '61', flag: '🇦🇺', name: '+61' },
  { code: '65', flag: '🇸🇬', name: '+65' },
];

interface MessageTemplate {
  label: string;
  text: string;
}

const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    label: '💼 Product Inquiry',
    text: 'Hi! I am interested in learning more about your products and services.',
  },
  {
    label: '📅 Consultation',
    text: 'Hello, I would like to schedule a 1-on-1 strategy call with your team.',
  },
  {
    label: '🛠️ Support',
    text: 'Hi GetAiPilot Support, I have a quick question regarding my account setup.',
  },
  {
    label: '🏷️ Pricing & Quote',
    text: 'Hello, could you please share your latest pricing packages and features?',
  },
];

type WhatsAppPlatformType = 'standard' | 'business';

interface PlatformOption {
  id: WhatsAppPlatformType;
  label: string;
  subtitle: string;
}

const PLATFORM_OPTIONS: PlatformOption[] = [
  { id: 'standard', label: 'WhatsApp', subtitle: 'Personal / Standard' },
  { id: 'business', label: 'WA Business', subtitle: 'WhatsApp Business' },
];

function buildWhatsAppUrls(
  cleanNumber: string,
  rawMessage: string,
  platform: WhatsAppPlatformType,
) {
  const trimmed = rawMessage.trim();
  const encoded = trimmed ? encodeURIComponent(trimmed) : '';
  const queryParams = `phone=${cleanNumber}${encoded ? `&text=${encoded}` : ''}`;

  const standardWebUrl = encoded
    ? `https://wa.me/${cleanNumber}?text=${encoded}`
    : `https://wa.me/${cleanNumber}`;
  const businessWebUrl = `https://api.whatsapp.com/send?${queryParams}`;

  const standardSchemeUrl = `whatsapp://send?${queryParams}`;
  const businessSchemeUrl = `whatsapp-smb://send?${queryParams}`;

  return {
    webUrl: platform === 'business' ? businessWebUrl : standardWebUrl,
    directAppUrl: platform === 'business' ? businessSchemeUrl : standardSchemeUrl,
    fallbackSchemeUrl: standardSchemeUrl,
  };
}

export default function WhatsAppLinkGeneratorScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [platformType, setPlatformType] = useState<WhatsAppPlatformType>('standard');
  const [selectedCountry, setSelectedCountry] = useState('91');
  const [phoneDigits, setPhoneDigits] = useState('9876543210');
  const [message, setMessage] = useState('Hi! I want to explore GetAiPilot automation.');
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [generatedDirectUrl, setGeneratedDirectUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedDirect, setCopiedDirect] = useState(false);
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Auto-generate URL when inputs change
  const currentFullPhone = useMemo(() => {
    const rawDigits = phoneDigits.replace(/[^0-9]/g, '');
    if (rawDigits.startsWith(selectedCountry)) {
      return rawDigits;
    }
    return `${selectedCountry}${rawDigits}`;
  }, [selectedCountry, phoneDigits]);

  const handleSelectPlatform = (nextPlatform: WhatsAppPlatformType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPlatformType(nextPlatform);
    if (generatedUrl) {
      const cleanNumber = currentFullPhone.replace(/[^0-9]/g, '');
      if (cleanNumber.length >= 7) {
        const urls = buildWhatsAppUrls(cleanNumber, message, nextPlatform);
        setGeneratedUrl(urls.webUrl);
        setGeneratedDirectUrl(urls.directAppUrl);
      }
    }
  };

  const handleSelectCountry = (code: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedCountry(code);
  };

  const handleApplyTemplate = (tmpl: MessageTemplate) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMessage(tmpl.text);
  };

  const handleGenerate = () => {
    const cleanNumber = currentFullPhone.replace(/[^0-9]/g, '');
    if (cleanNumber.length < 7) {
      Alert.alert('Invalid Number', 'Please enter a valid phone number with country code.');
      return;
    }

    setIsGenerating(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const urls = buildWhatsAppUrls(cleanNumber, message, platformType);

    setGeneratedUrl(urls.webUrl);
    setGeneratedDirectUrl(urls.directAppUrl);
    setTimeout(() => {
      setIsGenerating(false);
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  const handleCopy = async (linkText: string, isDirectUri = false) => {
    await Clipboard.setStringAsync(linkText);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (isDirectUri) {
      setCopiedDirect(true);
      setTimeout(() => setCopiedDirect(false), 2000);
    } else {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (!generatedUrl) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const label =
        platformType === 'business' ? 'WhatsApp Business' : 'WhatsApp';
      await Share.share({
        message: `Chat directly on ${label}:\n\n${generatedUrl}`,
        title: `${label} Direct Chat Link`,
      });
    } catch {}
  };

  const handleOpenWhatsApp = async () => {
    if (!generatedUrl) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const cleanNumber = currentFullPhone.replace(/[^0-9]/g, '');
    const urls = buildWhatsAppUrls(cleanNumber, message, platformType);

    if (platformType === 'business') {
      // On iOS, whatsapp-smb:// opens WhatsApp Business directly.
      // On Android / Web, https://api.whatsapp.com/send avoids wa.me's normal-WhatsApp redirect.
      if (Platform.OS === 'ios') {
        try {
          const canOpenSmb = await Linking.canOpenURL(urls.directAppUrl);
          if (canOpenSmb) {
            await Linking.openURL(urls.directAppUrl);
            return;
          }
        } catch {}
      }

      try {
        await Linking.openURL(urls.webUrl);
        return;
      } catch {
        try {
          await Linking.openURL(urls.fallbackSchemeUrl);
          return;
        } catch {
          Alert.alert(
            'Notice',
            'Unable to launch WhatsApp Business on this device.',
          );
        }
      }
      return;
    }

    // Standard WhatsApp: prefer whatsapp:// direct launch on native when available, fallback to wa.me
    if (Platform.OS !== 'web') {
      try {
        const canOpenWa = await Linking.canOpenURL(urls.directAppUrl);
        if (canOpenWa) {
          await Linking.openURL(urls.directAppUrl);
          return;
        }
      } catch {}
    }

    Linking.openURL(urls.webUrl).catch(() => {
      Alert.alert('Notice', 'Unable to launch WhatsApp on this device.');
    });
  };

  return (
    <AppScreen safeArea={false} backgroundColor={colors.background}>
      <AppTopBar title="WhatsApp Link Generator" showBack={true} />

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Creator Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View
              style={[
                styles.headerIconBubble,
                {
                  backgroundColor: isDark
                    ? 'rgba(22, 163, 74, 0.18)'
                    : 'rgba(22, 163, 74, 0.12)',
                  borderColor: isDark
                    ? 'rgba(34, 197, 94, 0.28)'
                    : 'rgba(22, 163, 74, 0.2)',
                },
              ]}
            >
              <HugeiconsIcon icon={WhatsappIcon} size={22} color="#16A34A" />
            </View>
            <View style={styles.cardHeaderTextCol}>
              <Text style={styles.cardTitle}>Direct Click-to-Chat</Text>
              <Text style={styles.cardSubtitle}>
                Let customers message you on WhatsApp without saving your number
              </Text>
            </View>
          </View>

          {/* Platform Type Selector */}
          <Text style={styles.inputLabel}>Platform Type</Text>
          <View style={styles.platformRow}>
            {PLATFORM_OPTIONS.map((opt) => {
              const active = platformType === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  cssInterop={false}
                  style={({ pressed }) => [
                    styles.platformCard,
                    active && styles.platformCardActive,
                    pressed && { opacity: 0.88 },
                  ]}
                  onPress={() => handleSelectPlatform(opt.id)}
                >
                  <View style={styles.platformCardTopRow}>
                    <HugeiconsIcon
                      icon={opt.id === 'business' ? SmartPhone01Icon : WhatsappIcon}
                      size={16}
                      color={active ? '#FFFFFF' : '#16A34A'}
                    />
                    <Text
                      style={[
                        styles.platformCardTitle,
                        active && styles.platformCardTitleActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.platformCardSubtitle,
                      active && styles.platformCardSubtitleActive,
                    ]}
                    numberOfLines={1}
                  >
                    {opt.subtitle}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Quick Country Code Chips */}
          <Text style={[styles.inputLabel, { marginTop: 12 }]}>Dialing Country Code</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.countryScroll}
          >
            {COUNTRY_PRESETS.map((p) => {
              const active = selectedCountry === p.code;
              return (
                <Pressable
                  key={p.code}
                  style={[
                    styles.countryChip,
                    active && styles.countryChipActive,
                  ]}
                  onPress={() => handleSelectCountry(p.code)}
                >
                  <Text style={styles.countryFlagText}>{p.flag}</Text>
                  <Text
                    style={[
                      styles.countryChipText,
                      active && styles.countryChipTextActive,
                    ]}
                  >
                    {p.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Phone Input */}
          <View style={[styles.inputGroup, { marginTop: 12 }]}>
            <Text style={styles.inputLabel}>WhatsApp Phone Number</Text>
            <View style={styles.inputBox}>
              <View style={styles.countryPrefixBox}>
                <Text style={styles.countryPrefixText}>+{selectedCountry}</Text>
              </View>
              <TextInput
                style={styles.textInput}
                placeholder="9876543210"
                placeholderTextColor={colors.mutedForeground}
                value={phoneDigits}
                onChangeText={setPhoneDigits}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Quick Message Templates */}
          <View style={[styles.inputGroup, { marginTop: 14 }]}>
            <Text style={styles.inputLabel}>Quick Message Presets</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.templateScroll}
            >
              {MESSAGE_TEMPLATES.map((tmpl) => (
                <Pressable
                  key={tmpl.label}
                  style={styles.templateChip}
                  onPress={() => handleApplyTemplate(tmpl)}
                >
                  <Text style={styles.templateChipText}>{tmpl.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={[styles.inputLabel, { marginTop: 10 }]}>Prefilled Message (Optional)</Text>
            <TextInput
              style={[styles.textInputArea, { minHeight: 80 }]}
              placeholder="Hi! I want to ask about..."
              placeholderTextColor={colors.mutedForeground}
              value={message}
              onChangeText={setMessage}
              multiline
            />
          </View>

          {/* Generate Button */}
          <Pressable
            cssInterop={false}
            disabled={isGenerating}
            accessibilityRole="button"
            accessibilityLabel="Generate WhatsApp Link"
            style={({ pressed }) => [
              styles.generateBtn,
              { opacity: pressed || isGenerating ? 0.88 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
            ]}
            onPress={handleGenerate}
          >
            <View style={styles.generateBtnIconWrap}>
              {isGenerating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <HugeiconsIcon icon={WhatsappIcon} size={20} color="#FFFFFF" strokeWidth={2.3} />
              )}
            </View>
            <View style={styles.generateBtnTextCol}>
              <Text style={styles.generateBtnText}>
                {isGenerating ? 'Generating Link...' : 'Generate WhatsApp Link'}
              </Text>
              <Text style={styles.generateBtnSubText}>
                Tap to create your shareable wa.me link & QR code
              </Text>
            </View>
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={18} color="#FFFFFF" strokeWidth={2.3} />
          </Pressable>
        </View>

        {/* Live WhatsApp Chat Bubble Preview */}
        <View style={styles.previewContainer}>
          <View style={styles.previewHeaderRow}>
            <View style={styles.previewBadge}>
              <HugeiconsIcon icon={BubbleChatIcon} size={14} color="#16A34A" />
              <Text style={styles.previewBadgeText}>CLIENT CHAT PREVIEW</Text>
            </View>
            <Text style={styles.previewPhoneHint} numberOfLines={1}>
              +{currentFullPhone}
            </Text>
          </View>

          {/* Simulated WhatsApp Chat Room */}
          <View style={styles.chatWall}>
            <View style={styles.chatBubbleOutgoing}>
              <Text style={styles.chatBubbleText}>
                {message.trim() || 'Hi! I would like to get in touch.'}
              </Text>
              <View style={styles.chatMetaRow}>
                <Text style={styles.chatTime}>10:45 AM</Text>
                <Text style={styles.chatTicks}>✓✓</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Generated Result Section */}
        {generatedUrl ? (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View style={styles.resultStatusBadge}>
                <HugeiconsIcon icon={CheckmarkCircle01Icon} size={13} color="#16A34A" />
                <Text style={styles.resultStatusText}>
                  {platformType === 'business'
                    ? 'WA BUSINESS READY'
                    : 'WHATSAPP READY'}
                </Text>
              </View>
              <Pressable
                onPress={() => setShowQr(!showQr)}
                style={[styles.qrToggleBtn, showQr && styles.qrToggleBtnActive]}
              >
                <HugeiconsIcon
                  icon={QrCode01Icon}
                  size={15}
                  color={showQr ? colors.accent : colors.textSecondary}
                />
                <Text style={[styles.qrToggleText, showQr && { color: colors.accent, fontWeight: '700' }]}>
                  {showQr ? 'Hide QR' : 'Show QR'}
                </Text>
              </Pressable>
            </View>

            {/* Generated URL Box */}
            <View style={styles.urlContainer}>
              <Text style={styles.urlText} numberOfLines={2} selectable>
                {generatedUrl}
              </Text>
            </View>

            {platformType === 'business' && generatedDirectUrl ? (
              <View style={styles.directSchemeBox}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.directSchemeLabel}>DIRECT BUSINESS APP URI</Text>
                  <Text style={styles.directSchemeText} numberOfLines={1} selectable>
                    {generatedDirectUrl}
                  </Text>
                </View>
                <Pressable
                  cssInterop={false}
                  style={({ pressed }) => [
                    styles.directCopyBtn,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() => handleCopy(generatedDirectUrl, true)}
                >
                  <HugeiconsIcon
                    icon={copiedDirect ? CheckmarkCircle01Icon : Copy01Icon}
                    size={14}
                    color={copiedDirect ? '#16A34A' : colors.text}
                  />
                  <Text style={styles.directCopyBtnText}>
                    {copiedDirect ? 'Copied' : 'Copy URI'}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {/* Scannable WhatsApp QR Code */}
            {showQr && (
              <View style={styles.qrExpandWrapper}>
                <View style={styles.qrFrameInner}>
                  <QRCode value={generatedUrl} size={160} color="#16A34A" backgroundColor="#FFFFFF" />
                </View>
                <Text style={styles.qrScanHint}>Scan to open WhatsApp conversation directly</Text>
              </View>
            )}

            {/* 3 Action Buttons */}
            <View style={styles.actionsRow}>
              <Pressable
                cssInterop={false}
                style={({ pressed }) => [
                  styles.actionBtnPrimary,
                  pressed && { opacity: 0.88 },
                ]}
                onPress={handleOpenWhatsApp}
              >
                <HugeiconsIcon icon={WhatsappIcon} size={16} color="#FFFFFF" />
                <Text style={styles.actionBtnPrimaryText} numberOfLines={1}>
                  {platformType === 'business' ? 'Open Business' : 'Chat'}
                </Text>
              </Pressable>

              <Pressable
                cssInterop={false}
                style={({ pressed }) => [
                  styles.actionBtnSecondary,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => handleCopy(generatedUrl)}
              >
                <HugeiconsIcon
                  icon={copied ? CheckmarkCircle01Icon : Copy01Icon}
                  size={16}
                  color={copied ? '#16A34A' : colors.text}
                />
                <Text style={styles.actionBtnSecondaryText} numberOfLines={1}>
                  {copied ? 'Copied!' : 'Copy'}
                </Text>
              </Pressable>

              <Pressable
                cssInterop={false}
                style={({ pressed }) => [
                  styles.actionBtnOutline,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={handleShare}
              >
                <HugeiconsIcon icon={Share01Icon} size={16} color={colors.text} />
                <Text style={styles.actionBtnOutlineText} numberOfLines={1}>
                  Share
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </AppScreen>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    scrollContent: {
      padding: 16,
      paddingBottom: 40,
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
      marginBottom: 18,
    },
    cardHeaderTextCol: {
      flex: 1,
      minWidth: 0,
      justifyContent: 'center',
    },
    headerIconBubble: {
      width: 44,
      height: 44,
      borderRadius: HOME_RADIUS.card,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: {
      fontSize: 16.5,
      lineHeight: 21,
      fontWeight: '700',
      color: colors.foreground,
      letterSpacing: -0.2,
    },
    cardSubtitle: {
      fontSize: 12.5,
      lineHeight: 17,
      color: colors.mutedForeground,
      marginTop: 2,
    },
    inputLabel: {
      fontSize: 12.5,
      lineHeight: 17,
      fontWeight: '700',
      color: colors.foreground,
      marginBottom: 6,
    },
    platformRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 4,
    },
    platformCard: {
      flex: 1,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: HOME_RADIUS.card,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
      gap: 3,
    },
    platformCardActive: {
      backgroundColor: '#16A34A',
      borderColor: '#16A34A',
    },
    platformCardTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    platformCardTitle: {
      fontSize: 13.5,
      lineHeight: 18,
      fontWeight: '700',
      color: colors.foreground,
      includeFontPadding: false,
    },
    platformCardTitleActive: {
      color: '#FFFFFF',
    },
    platformCardSubtitle: {
      fontSize: 11,
      lineHeight: 14,
      color: colors.mutedForeground,
      includeFontPadding: false,
    },
    platformCardSubtitleActive: {
      color: 'rgba(255, 255, 255, 0.86)',
    },
    countryScroll: {
      gap: 8,
      paddingVertical: 4,
      marginBottom: 4,
    },
    countryChip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 36,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: HOME_RADIUS.sm,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
    },
    countryFlagText: {
      fontSize: 14,
      lineHeight: 18,
      includeFontPadding: false,
    },
    countryChipActive: {
      backgroundColor: colors.buttonPrimary,
      borderColor: colors.buttonPrimary,
    },
    countryChipText: {
      fontSize: 12.5,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.textSecondary,
      includeFontPadding: false,
    },
    countryChipTextActive: {
      color: colors.buttonPrimaryForeground,
      fontWeight: '700',
    },
    inputGroup: {
      gap: 6,
    },
    inputBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 48,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.cardBorder,
      borderRadius: HOME_RADIUS.card,
      paddingHorizontal: 12,
      paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    },
    countryPrefixBox: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surfaceSecondary,
      paddingHorizontal: 10,
      paddingVertical: 5,
      minHeight: 30,
      borderRadius: HOME_RADIUS.button,
      alignItems: 'center',
      justifyContent: 'center',
    },
    countryPrefixText: {
      fontSize: 13.5,
      lineHeight: 18,
      fontWeight: '700',
      color: colors.foreground,
      includeFontPadding: false,
    },
    textInput: {
      flex: 1,
      fontSize: 14.5,
      lineHeight: 20,
      color: colors.foreground,
      padding: 0,
      textAlignVertical: 'center',
      includeFontPadding: false,
    },
    templateScroll: {
      gap: 8,
      paddingVertical: 4,
      marginBottom: 4,
    },
    templateChip: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      paddingHorizontal: 12,
      paddingVertical: 7,
      minHeight: 34,
      borderRadius: HOME_RADIUS.sm,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
    },
    templateChipText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.textSecondary,
      includeFontPadding: false,
    },
    textInputArea: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.cardBorder,
      borderRadius: HOME_RADIUS.card,
      paddingHorizontal: 13,
      paddingVertical: 12,
      fontSize: 14,
      lineHeight: 20,
      color: colors.foreground,
      textAlignVertical: 'top',
    },
    generateBtn: {
      marginTop: 18,
      minHeight: 56,
      backgroundColor: '#16A34A',
      borderWidth: 1,
      borderColor: '#22C55E',
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: HOME_RADIUS.large,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      shadowColor: '#16A34A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.34,
      shadowRadius: 12,
      elevation: 5,
    },
    generateBtnIconWrap: {
      width: 36,
      height: 36,
      borderRadius: HOME_RADIUS.card,
      backgroundColor: 'rgba(255, 255, 255, 0.18)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    generateBtnTextCol: {
      flex: 1,
    },
    generateBtnText: {
      fontSize: 15.5,
      lineHeight: 20,
      fontWeight: '800',
      color: '#FFFFFF',
      includeFontPadding: false,
    },
    generateBtnSubText: {
      fontSize: 11.5,
      lineHeight: 15,
      fontWeight: '500',
      color: 'rgba(255, 255, 255, 0.88)',
      marginTop: 2,
      includeFontPadding: false,
    },
    previewContainer: {
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 16,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    previewHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      marginBottom: 12,
    },
    previewBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: 'rgba(22, 163, 74, 0.12)',
      paddingHorizontal: 10,
      paddingVertical: 4.5,
      borderRadius: HOME_RADIUS.pill,
    },
    previewBadgeText: {
      fontSize: 10,
      lineHeight: 13,
      fontWeight: '800',
      letterSpacing: 0.6,
      color: '#16A34A',
      includeFontPadding: false,
    },
    previewPhoneHint: {
      flexShrink: 1,
      textAlign: 'right',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.mutedForeground,
    },
    chatWall: {
      backgroundColor: isDark ? '#0B141A' : '#EFEAE2',
      borderRadius: HOME_RADIUS.large,
      padding: 14,
      minHeight: 92,
      justifyContent: 'center',
    },
    chatBubbleOutgoing: {
      backgroundColor: isDark ? '#005C4B' : '#E7FFDB',
      alignSelf: 'flex-end',
      borderRadius: HOME_RADIUS.card,
      borderTopRightRadius: 2,
      paddingHorizontal: 12,
      paddingTop: 9,
      paddingBottom: 7,
      minWidth: 110,
      maxWidth: '88%',

    },
    chatBubbleText: {
      fontSize: 13.5,
      lineHeight: 19,
      color: isDark ? '#E9EDEF' : '#111B21',
    },
    chatMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 4,
      marginTop: 4,
    },
    chatTime: {
      fontSize: 10,
      lineHeight: 13,
      color: isDark ? 'rgba(233, 237, 239, 0.65)' : '#667781',
      includeFontPadding: false,
    },
    chatTicks: {
      fontSize: 11,
      lineHeight: 13,
      fontWeight: '700',
      color: '#53BDEB',
      includeFontPadding: false,
    },
    resultCard: {
      backgroundColor: colors.card,
      borderRadius: HOME_RADIUS.large,
      padding: 18,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    resultHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    resultStatusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: 'rgba(22, 163, 74, 0.12)',
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: HOME_RADIUS.pill,
    },
    resultStatusText: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.6,
      color: '#16A34A',
    },
    qrToggleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      paddingHorizontal: 9,
      paddingVertical: 4.5,
      borderRadius: HOME_RADIUS.sm,
    },
    qrToggleBtnActive: {
      backgroundColor: colors.accentSoft,
    },
    qrToggleText: {
      fontSize: 11.5,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    urlContainer: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: HOME_RADIUS.card,
      marginBottom: 14,
    },
    directSchemeBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: isDark ? 'rgba(22, 163, 74, 0.1)' : 'rgba(22, 163, 74, 0.06)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(34, 197, 94, 0.25)' : 'rgba(22, 163, 74, 0.2)',
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: HOME_RADIUS.card,
      marginBottom: 14,
    },
    directSchemeLabel: {
      fontSize: 9.5,
      fontWeight: '800',
      letterSpacing: 0.5,
      color: '#16A34A',
      marginBottom: 2,
    },
    directSchemeText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    directCopyBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: HOME_RADIUS.button,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : colors.cardBorder,
    },
    directCopyBtnText: {
      fontSize: 11.5,
      fontWeight: '700',
      color: colors.text,
    },
    urlText: {
      fontSize: 13,
      lineHeight: 19,
      fontWeight: '600',
      color: colors.foreground,
    },
    qrExpandWrapper: {
      alignItems: 'center',
      paddingVertical: 14,
      marginBottom: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.cardBorder,
    },
    qrFrameInner: {
      backgroundColor: '#FFFFFF',
      padding: 12,
      borderRadius: HOME_RADIUS.large,

      marginBottom: 8,
    },
    qrScanHint: {
      fontSize: 11.5,
      lineHeight: 16,
      textAlign: 'center',
      color: colors.mutedForeground,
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
      backgroundColor: '#16A34A',
      paddingHorizontal: 10,
      paddingVertical: 11,
      borderRadius: HOME_RADIUS.sm,
    },
    actionBtnPrimaryText: {
      fontSize: 13,
      lineHeight: 17,
      fontWeight: '700',
      color: '#FFFFFF',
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
  });
