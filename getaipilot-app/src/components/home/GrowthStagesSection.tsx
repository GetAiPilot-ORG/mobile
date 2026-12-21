import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { getColors, HOME_RADIUS, HOME_SHADOWS, HOME_SPACING } from '@/theme';

interface GrowthStagesSectionProps {
  isDark: boolean;
  onOpen: (route: string) => void;
}

interface StageToolRow {
  id: string;
  name: string;
  description: string;
  route: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColorLight: string;
  iconColorDark: string;
  iconBgLight: string;
  iconBgDark: string;
}

interface GrowthStageCard {
  eyebrow: string;
  title: string;
  subtitle: string;
  cardBgLight: string;
  cardBgDark: string;
  borderLight: string;
  borderDark: string;
  eyebrowColorLight: string;
  eyebrowColorDark: string;
  items: StageToolRow[];
}

const darkThemeTokens = getColors(true);

const GROWTH_STAGES: GrowthStageCard[] = [
  {
    eyebrow: '01 · ATTRACT',
    title: 'Bring people in',
    subtitle: 'Get discovered and capture inquiries.',
    cardBgLight: '#F0EEFF',
    cardBgDark: darkThemeTokens.card,
    borderLight: 'rgba(91, 79, 207, 0.14)',
    borderDark: 'rgba(167, 139, 250, 0.28)',
    eyebrowColorLight: '#5B4FCF',
    eyebrowColorDark: darkThemeTokens.accent,
    items: [
      {
        id: 'free-tools',
        name: 'Free Growth Tools',
        description: 'Create links, forms & QR codes',
        route: '/(tabs)/tools',
        icon: 'qr-code-outline',
        iconColorLight: '#5B4FCF',
        iconColorDark: '#A78BFA',
        iconBgLight: '#ECE9FE',
        iconBgDark: 'rgba(139, 92, 246, 0.18)',
      },
      {
        id: 'social-pilot',
        name: 'Social Pilot',
        description: 'Schedule content & automate DMs',
        route: '/products/social',
        icon: 'logo-instagram',
        iconColorLight: '#DB2777',
        iconColorDark: '#F472B6',
        iconBgLight: '#FDF2F8',
        iconBgDark: 'rgba(236, 72, 153, 0.18)',
      },
    ],
  },
  {
    eyebrow: '02 · ENGAGE',
    title: 'Stay in the conversation',
    subtitle: 'Reach and reply to customers.',
    cardBgLight: '#E8F8F0',
    cardBgDark: darkThemeTokens.card,
    borderLight: 'rgba(4, 120, 87, 0.14)',
    borderDark: 'rgba(52, 211, 153, 0.28)',
    eyebrowColorLight: '#047857',
    eyebrowColorDark: darkThemeTokens.success,
    items: [
      {
        id: 'whatsapp-hub',
        name: 'WhatsApp Hub',
        description: 'Broadcast, reply & manage chats',
        route: '/products/whatsapp',
        icon: 'chatbubble-outline',
        iconColorLight: '#059669',
        iconColorDark: '#34D399',
        iconBgLight: '#ECFDF5',
        iconBgDark: 'rgba(16, 185, 129, 0.18)',
      },
      {
        id: 'telegram-pilot',
        name: 'Telegram Pilot',
        description: 'Manage channels & VIP access',
        route: '/products/telegram',
        icon: 'paper-plane-outline',
        iconColorLight: '#0284C7',
        iconColorDark: '#38BDF8',
        iconBgLight: '#EFF6FF',
        iconBgDark: 'rgba(2, 132, 199, 0.18)',
      },
      {
        id: 'voice-pilot',
        name: 'Voice Pilot',
        description: 'AI calls, inquiries & follow-ups',
        route: '/products/voice',
        icon: 'call-outline',
        iconColorLight: '#7C3AED',
        iconColorDark: '#C084FC',
        iconBgLight: '#F5F3FF',
        iconBgDark: 'rgba(124, 58, 237, 0.18)',
      },
    ],
  },
  {
    eyebrow: '03 · CONVERT',
    title: 'Move deals forward',
    subtitle: 'Track opportunities and get paid.',
    cardBgLight: '#FEF3E2',
    cardBgDark: darkThemeTokens.card,
    borderLight: 'rgba(180, 83, 9, 0.14)',
    borderDark: 'rgba(251, 191, 36, 0.28)',
    eyebrowColorLight: '#B45309',
    eyebrowColorDark: darkThemeTokens.warning,
    items: [
      {
        id: 'smart-crm',
        name: 'Smart CRM',
        description: 'Leads, deals, invoices & payments',
        route: '/products/crm',
        icon: 'people-outline',
        iconColorLight: '#D97706',
        iconColorDark: '#FBBF24',
        iconBgLight: '#FFFBEB',
        iconBgDark: 'rgba(245, 158, 11, 0.18)',
      },
    ],
  },
];

export const GrowthStagesSection: React.FC<GrowthStagesSectionProps> = ({
  isDark,
  onOpen,
}) => {
  const colors = getColors(isDark);

  const handlePress = (route: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onOpen(route);
  };

  return (
    <View style={styles.container}>
      {GROWTH_STAGES.map((stage) => (
        <View
          key={stage.eyebrow}
          style={[
            styles.stageCard,
            {
              backgroundColor: isDark ? stage.cardBgDark : stage.cardBgLight,
              borderWidth: isDark ? 0 : 1,
              borderColor: isDark ? 'transparent' : stage.borderLight,
            },
            !isDark && HOME_SHADOWS.sm,
          ]}
        >
          <Text
            style={[
              styles.eyebrow,
              {
                color: isDark
                  ? stage.eyebrowColorDark
                  : stage.eyebrowColorLight,
              },
            ]}
          >
            {stage.eyebrow}
          </Text>
          <Text style={[styles.stageTitle, { color: colors.textPrimary }]}>
            {stage.title}
          </Text>
          <Text
            style={[styles.stageSubtitle, { color: colors.textSecondary }]}
          >
            {stage.subtitle}
          </Text>

          <View style={styles.itemsList}>
            {stage.items.map((item) => {
              const iconTint = isDark
                ? item.iconColorDark
                : item.iconColorLight;
              const iconBg = isDark ? item.iconBgDark : item.iconBgLight;

              return (
                <Pressable
                  key={item.id}
                  cssInterop={false}
                  onPress={() => handlePress(item.route)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}. ${item.description}`}
                  style={({ pressed }) => [
                    styles.itemRow,
                    {
                      backgroundColor: isDark
                        ? colors.surfaceSecondary
                        : colors.card,
                      borderWidth: isDark ? 0 : 1,
                      borderColor: isDark
                        ? 'transparent'
                        : 'rgba(15, 23, 42, 0.06)',
                      opacity: pressed ? 0.8 : 1,
                      transform: [{ scale: pressed ? 0.985 : 1 }],
                    },
                  ]}
                >
                  <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                    <Ionicons name={item.icon} size={19} color={iconTint} />
                  </View>

                  <View style={styles.itemTextCol}>
                    <Text
                      style={[styles.itemName, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <Text
                      style={[
                        styles.itemDesc,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {item.description}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.textTertiary}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      {/* Bottom Quick-Start CTA */}
      <View style={styles.ctaFooter}>
        <Text style={[styles.ctaTitle, { color: colors.textPrimary }]}>
          Ready to get started?
        </Text>
        <Text style={[styles.ctaSubtitle, { color: colors.textSecondary }]}>
          Try a free tool before connecting an account.
        </Text>
        <Pressable
          cssInterop={false}
          onPress={() => handlePress('/tools/quick-forms')}
          accessibilityRole="button"
          accessibilityLabel="Create your first lead form"
          style={({ pressed }) => [
            styles.ctaButton,
            {
              backgroundColor: isDark ? '#7C3AED' : '#5850EC',
              opacity: pressed ? 0.88 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <Text style={styles.ctaButtonText}>Create your first lead form</Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: HOME_SPACING.md,
    gap: 14,
    marginBottom: HOME_SPACING.md,
  },
  stageCard: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 16,
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  stageTitle: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  stageSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 14,
  },
  itemsList: {
    gap: 9,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTextCol: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.15,
  },
  itemDesc: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 1,
  },
  ctaFooter: {
    paddingTop: 4,
    alignItems: 'flex-start',
  },
  ctaTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 3,
  },
  ctaSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: HOME_RADIUS.button,
  },
  ctaButtonText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.15,
  },
});
