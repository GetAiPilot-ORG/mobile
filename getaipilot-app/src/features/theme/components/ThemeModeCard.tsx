import React from 'react';
import { Pressable, StyleSheet, Text, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { ThemeMode } from '../types';
import { useTheme } from '../context/ThemeContext';
import { getColors } from '../constants/colors';
import { HOME_RADIUS } from '@/theme/homeTokens';

interface ThemeModeCardProps {
  mode: ThemeMode;
  title: string;
  description: string;
  iconName: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  onSelect: (mode: ThemeMode) => void;
}

export const ThemeModeCard: React.FC<ThemeModeCardProps> = ({
  mode,
  title,
  description,
  iconName,
  selected,
  onSelect,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const handlePress = async () => {
    if (Platform.OS !== 'web') {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (e) {
        // ignore
      }
    }
    onSelect(mode);
  };

  return (
    <Pressable cssInterop={false}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: selected ? colors.primary : colors.cardBorder,
        },
        selected && styles.cardSelected,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: selected
                ? colors.primaryMuted
                : colors.surfaceSecondary,
            },
          ]}
        >
          <Ionicons
            name={iconName}
            size={22}
            color={selected ? colors.primary : colors.text}
          />
        </View>

        {selected && (
          <View style={[styles.checkmark, { backgroundColor: colors.buttonPrimary }]}>
            <Ionicons name="checkmark" size={12} color={colors.buttonPrimaryForeground} />
          </View>
        )}
      </View>

      <Text
        style={[
          styles.title,
          { color: selected ? colors.primary : colors.text },
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          styles.description,
          { color: colors.textMuted },
        ]}
        numberOfLines={2}
      >
        {description}
      </Text>

      {/* Mini UI Canvas Preview Box */}
      <View
        style={[
          styles.previewCanvas,
          mode === 'light'
            ? styles.lightPreview
            : mode === 'dark'
            ? styles.darkPreview
            : isDark
            ? styles.darkPreview
            : styles.lightPreview,
        ]}
      >
        <View
          style={[
            styles.previewBar,
            {
              backgroundColor:
                mode === 'light'
                  ? '#0084FF'
                  : mode === 'dark'
                  ? '#0084FF'
                  : colors.primary,
            },
          ]}
        />
        <View
          style={[
            styles.previewLine,
            { backgroundColor: mode === 'dark' ? '#333336' : '#E9E6F2' },
          ]}
        />
        <View
          style={[
            styles.previewLineShort,
            { backgroundColor: mode === 'dark' ? '#242427' : '#CBD5E1' },
          ]}
        />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: HOME_RADIUS.large,
    padding: 14,
    borderWidth: 1,
    minHeight: 140,
    justifyContent: 'space-between',
    position: 'relative',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E9E6F2',
  },
  cardDark: {
    backgroundColor: '#252230',
    borderColor: '#3A3549',
  },
  cardSelected: {
    borderWidth: 2,

  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    width: 20,
    height: 20,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  description: {
    fontSize: 11,
    lineHeight: 15,
    marginBottom: 10,
  },
  previewCanvas: {
    height: 34,
    borderRadius: HOME_RADIUS.sm,
    padding: 6,
    justifyContent: 'space-around',
    borderWidth: 1,
  },
  lightPreview: {
    backgroundColor: '#F5F3FB',
    borderColor: '#E9E6F2',
  },
  darkPreview: {
    backgroundColor: '#000000',
    borderColor: '#3A3549',
  },
  previewBar: {
    height: 4,
    width: '40%',
    borderRadius: 2,
  },
  previewLine: {
    height: 3,
    width: '85%',
    borderRadius: 1.5,
  },
  previewLineShort: {
    height: 3,
    width: '60%',
    borderRadius: 1.5,
  },
});
