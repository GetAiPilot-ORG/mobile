import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getColors } from '@/theme';
import { HOME_RADIUS, HOME_SPACING } from '@/theme/homeTokens';

interface FreeToolShortcut {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  colorLight: string;
  colorDark: string;
  bgLight: string;
  bgDark: string;
}

const FREE_TOOL_SHORTCUTS: FreeToolShortcut[] = [
  {
    id: 'qr-code',
    title: 'QR Code',
    icon: 'qr-code-outline',
    route: '/tools/qr-code',
    colorLight: '#3B82F6',
    colorDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: 'rgba(59, 130, 246, 0.16)',
  },
  {
    id: 'bio-templates',
    title: 'Bio Pages',
    icon: 'phone-portrait-outline',
    route: '/tools/bio-templates',
    colorLight: '#10B981',
    colorDark: '#34D399',
    bgLight: '#ECFDF5',
    bgDark: 'rgba(16, 185, 129, 0.16)',
  },
  {
    id: 'quick-forms',
    title: 'QuickForms',
    icon: 'document-text-outline',
    route: '/tools/quick-forms',
    colorLight: '#4F46E5',
    colorDark: '#818CF8',
    bgLight: '#EEF2FF',
    bgDark: 'rgba(79, 70, 229, 0.16)',
  },
  {
    id: 'link-shortener',
    title: 'Short Links',
    icon: 'link-outline',
    route: '/tools/link-shortener',
    colorLight: '#EF4444',
    colorDark: '#F87171',
    bgLight: '#FEF2F2',
    bgDark: 'rgba(239, 68, 68, 0.16)',
  },
  {
    id: 'file-linker',
    title: 'File Linker',
    icon: 'folder-open-outline',
    route: '/tools/file-linker',
    colorLight: '#7C3AED',
    colorDark: '#A78BFA',
    bgLight: '#F5F3FF',
    bgDark: 'rgba(124, 58, 237, 0.16)',
  },
  {
    id: 'whatsapp-link',
    title: 'WA Link',
    icon: 'logo-whatsapp',
    route: '/tools/whatsapp-link',
    colorLight: '#E11D48',
    colorDark: '#FB7185',
    bgLight: '#FFF1F2',
    bgDark: 'rgba(225, 29, 72, 0.16)',
  },
  {
    id: 'event-links',
    title: 'Events',
    icon: 'calendar-outline',
    route: '/tools/event-links',
    colorLight: '#D97706',
    colorDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: 'rgba(217, 119, 6, 0.16)',
  },
  {
    id: 'speech-to-text',
    title: 'AI Speech',
    icon: 'mic-outline',
    route: '/tools/speech-to-text',
    colorLight: '#6366F1',
    colorDark: '#A5B4FC',
    bgLight: '#EEF2FF',
    bgDark: 'rgba(99, 102, 241, 0.16)',
  },
];

interface FreeToolsTopSectionProps {
  isDark: boolean;
  onOpen: (route: string) => void;
}

export const FreeToolsTopSection: React.FC<FreeToolsTopSectionProps> = ({
  isDark,
  onOpen,
}) => {
  const colors = getColors(isDark);
  const reducedMotion = useReducedMotion();

  const handlePress = (route: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onOpen(route);
  };

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Your Recommended Starting Path
        </Text>
      </View>

      {/* 4-Column Pastel Circle Icon Grid */}
      <View style={styles.gridContainer}>
        {FREE_TOOL_SHORTCUTS.map((tool) => {
          const tint = isDark ? tool.colorDark : tool.colorLight;
          const haloBg = isDark ? tool.bgDark : tool.bgLight;

          return (
            <Pressable
              key={tool.id}
              cssInterop={false}
              onPress={() => handlePress(tool.route)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${tool.title}`}
              style={({ pressed }) => [
                styles.gridItem,
                {
                  transform: [{ scale: pressed && !reducedMotion ? 0.94 : 1 }],
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <View style={[styles.circleHalo, { backgroundColor: haloBg }]}>
                <Ionicons name={tool.icon} size={23} color={tint} />
              </View>
              <Text
                style={[styles.toolTitle, { color: tint }]}
                numberOfLines={1}
              >
                {tool.title}
              </Text>
            </Pressable>
          );
        })}
      </View>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: HOME_SPACING.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: HOME_SPACING.md,
    marginBottom: HOME_SPACING.sm,
  },
  headerTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: HOME_SPACING.sm,
    rowGap: 16,
    paddingVertical: 4,
  },
  gridItem: {
    width: '25%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  circleHalo: {
    width: 54,
    height: 54,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolTitle: {
    marginTop: 7,
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: -0.15,
    textAlign: 'center',
  },

});
