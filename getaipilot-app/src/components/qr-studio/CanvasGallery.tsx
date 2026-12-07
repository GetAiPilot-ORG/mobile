import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CanvasTemplateId, CANVAS_TEMPLATES, CanvasTemplateMeta, CanvasConfig, QRStyles } from './types';
import { NativeCanvasTemplate } from './NativeCanvasTemplate';
import { useTheme, getColors } from '@/theme';
import * as Haptics from 'expo-haptics';

interface CanvasGalleryProps {
  selectedCanvas: CanvasTemplateId;
  onSelectCanvas: (id: CanvasTemplateId) => void;
  onNextStep: () => void;
  config: CanvasConfig;
  styles: QRStyles;
  qrContent: string;
}

const CATEGORIES = [
  'All',
  'General Purpose',
  'Cafes & Bakeries',
  'Creative & Posters',
  'Hospitality & Retail',
  'Nightlife & Dining',
  'Real Estate & Architecture',
  'Character & Gaming',
  'Organic & Wellness',
  'Florists, Spas & Salons',
  'Creative & Art',
  'Salons, Cafes & Studios',
  'Influencers & Creators',
  'Fashion & Retail',
  'Influencers & Musicians',
  'Tech Startups & Web3',
  'Specialty Cafes & Bakeries',
  'Fine Dining & Wineries',
  'Wellness, Spas & Beauty',
  'Restaurants, Cafes & Bars',
  'Retail, Storefronts & Offers',
];

export const CanvasGallery: React.FC<CanvasGalleryProps> = ({
  selectedCanvas,
  onSelectCanvas,
  onNextStep,
  config,
  styles: qrStyles,
  qrContent,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTemplates = useMemo(() => {
    return CANVAS_TEMPLATES.filter((t) => {
      const matchesCategory =
        activeCategory === 'All' || t.category === activeCategory;
      const matchesSearch =
        searchQuery.trim() === '' ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  const handleSelect = (id: CanvasTemplateId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelectCanvas(id);
  };

  return (
    <View style={styles.container}>
      {/* Step Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Step 1: Select Canvas Design
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Choose the physical standee or tabletop format for your business.
          </Text>
        </View>
        <Pressable
          style={[styles.nextButton, { backgroundColor: '#0A4737' }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onNextStep();
          }}
        >
          <Text style={styles.nextButtonText}>Next: Edit Content</Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Search Input */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: isDark ? '#1C1B24' : '#F4F5F7',
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search canvas styles (e.g. menu, acrylic, cafe, pay)..."
          placeholderTextColor={colors.mutedForeground}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      {/* Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setActiveCategory(cat);
              }}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: isActive
                    ? '#0A4737'
                    : isDark
                    ? '#1E1D27'
                    : '#FFFFFF',
                  borderColor: isActive
                    ? '#0A4737'
                    : isDark
                    ? '#2D2B3B'
                    : '#E5E7EB',
                },
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  {
                    color: isActive
                      ? '#FFFFFF'
                      : isDark
                      ? '#E2E8F0'
                      : '#475569',
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Template Cards Grid */}
      <View style={styles.grid}>
        {filteredTemplates.map((item) => {
          const isSelected = selectedCanvas === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => handleSelect(item.id)}
              style={[
                styles.card,
                {
                  backgroundColor: isDark ? '#181722' : '#FFFFFF',
                  borderColor: isSelected
                    ? '#0A4737'
                    : isDark
                    ? '#262435'
                    : '#E2E8F0',
                  borderWidth: isSelected ? 2 : 1,
                  shadowColor: isSelected ? '#0A4737' : '#000000',
                  shadowOpacity: isSelected ? 0.18 : 0.05,
                },
              ]}
            >
              {/* Card Badges Row */}
              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.categoryBadge,
                    { backgroundColor: isDark ? '#262435' : '#F1F5F9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryBadgeText,
                      { color: isDark ? '#94A3B8' : '#64748B' },
                    ]}
                    numberOfLines={1}
                  >
                    {item.category}
                  </Text>
                </View>
                <View
                  style={[
                    styles.featureBadge,
                    {
                      backgroundColor: isSelected
                        ? '#0A4737'
                        : isDark
                        ? '#143126'
                        : '#ECFDF5',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.featureBadgeText,
                      {
                        color: isSelected
                          ? '#FFFFFF'
                          : isDark
                          ? '#6EE7B7'
                          : '#065F46',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {item.badge}
                  </Text>
                </View>
              </View>

              {/* Visual Live Template Mockup Box */}
              <View
                style={[
                  styles.mockupContainer,
                  {
                    backgroundColor: isDark ? '#111018' : '#F8FAFC',
                    borderColor: isSelected
                      ? isDark
                        ? '#1E3A2F'
                        : '#A7F3D0'
                      : isDark
                      ? '#242232'
                      : '#E2E8F0',
                  },
                ]}
              >
                <NativeCanvasTemplate
                  canvasId={item.id}
                  config={config}
                  styles={qrStyles}
                  qrContent={qrContent}
                  scale={0.38}
                />
              </View>

              {/* Title & Tagline */}
              <View style={styles.cardBody}>
                <Text
                  style={[
                    styles.cardTitle,
                    {
                      color: isSelected
                        ? '#0A4737'
                        : isDark
                        ? '#F8FAFC'
                        : '#0F172A',
                    },
                  ]}
                  numberOfLines={2}
                >
                  {item.name}
                </Text>
                <Text
                  style={[
                    styles.cardTagline,
                    { color: isDark ? '#34D399' : '#0A4737' },
                  ]}
                  numberOfLines={1}
                >
                  {item.tagline}
                </Text>
              </View>

              {/* Footer Selection Status */}
              <View
                style={[
                  styles.cardFooter,
                  { borderTopColor: isDark ? '#262435' : '#F1F5F9' },
                ]}
              >
                <View style={styles.statusRow}>
                  <Ionicons
                    name={
                      isSelected
                        ? 'checkmark-circle'
                        : 'radio-button-off-outline'
                    }
                    size={16}
                    color={isSelected ? '#0A4737' : colors.mutedForeground}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: isSelected
                          ? '#0A4737'
                          : colors.mutedForeground,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {isSelected ? 'Selected' : 'Select'}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={isSelected ? '#0A4737' : colors.mutedForeground}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  categoryScroll: {
    paddingBottom: 12,
    gap: 6,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: 11,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  card: {
    width: '48.5%',
    padding: 10,
    borderRadius: 18,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  categoryBadge: {
    flexShrink: 1,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontSize: 8.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  featureBadge: {
    flexShrink: 1,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  featureBadgeText: {
    fontSize: 8.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  mockupContainer: {
    width: '100%',
    height: 196,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  templateImage: {
    width: '100%',
    height: '100%',
    borderRadius: 13,
  },
  cardBody: {
    marginTop: 8,
    flex: 1,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
    lineHeight: 17,
  },
  cardTagline: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
  },
  cardFooter: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusText: {
    fontSize: 11,
  },
});
