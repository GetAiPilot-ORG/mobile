import { getColors, useTheme, HOME_RADIUS } from '@/theme';
import {
  Ionicons
} from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import React, { useState } from 'react';
import {
  FlatList,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ProductHeading, ProductMetrics } from "@/components/ProductUI";
import { TelegramToolKey } from '../types';

type AfSection = 'mappings' | 'filters' | 'blocked' | 'delays' | 'headers';

interface AutoForwardScreenProps {
  forwardRules: any[];
  summary?: any;
  onOpenModal: (key: TelegramToolKey) => void;
}

export const AutoForwardScreen: React.FC<AutoForwardScreenProps> = ({ forwardRules, summary, onOpenModal }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 375;
  const isTablet = width >= 768;

  const [afSection, setAfSection] = useState<AfSection>('mappings');
  const [selectedDelay, setSelectedDelay] = useState(0);

  const card = { backgroundColor: colors.card, borderColor: colors.cardBorder };
  const txt = { color: colors.text };
  const border = { borderColor: colors.cardBorder };

  const dbFilters = summary?.loadedFilters || [];
  const dbBlacklist = summary?.loadedBlacklist || [];
  const dbSettings = summary?.loadedForwardSettings || null;

  const filtersList = dbFilters.length > 0
    ? dbFilters.map((f: any) => ({
      from: f.from_name || f.keyword || f.find_text || f.word || '',
      to: f.to_name || f.replacement || f.replace_text || f.replace_with || '',
    }))
    : forwardRules.flatMap(r => r.keywords_filter || []).map((f: string) => {
      const parts = f.split('->');
      return { from: parts[0] || f, to: parts[1] || '' };
    });

  const filtersCount = filtersList.length;

  const blacklistList: string[] = dbBlacklist.length > 0
    ? dbBlacklist.map((b: any) => b.word || b.word_lower || b.keyword || b.blacklisted_word).filter(Boolean)
    : [...new Set(forwardRules.flatMap(r => r.blacklist_keywords || []))];

  const blockedCount = blacklistList.length;

  const delaySec = dbSettings?.delay_seconds ?? Math.max(...forwardRules.map(r => r.delay_seconds || 0), 0);

  const targetCount = [
    ...new Set(
      forwardRules.flatMap((r) =>
        r.receivers_names || r.receivers || (r.target_chat_title ? [r.target_chat_title] : [])
      ).filter(Boolean)
    ),
  ].length;

  const AF_CATEGORIES: { key: AfSection; label: string; icon: keyof typeof Ionicons.glyphMap; count?: number }[] = [
    { key: 'mappings', label: 'Routing Rules', icon: 'git-compare-outline', count: (forwardRules || []).length },
    { key: 'filters', label: 'Word Filters', icon: 'filter-outline', count: filtersCount },
    { key: 'blocked', label: 'Blocked Words', icon: 'shield-outline', count: blockedCount },
    { key: 'delays', label: 'Delay Buffer', icon: 'time-outline' },
    { key: 'headers', label: 'Custom Headers', icon: 'text-outline' },
  ];

  const kpiItems = [
    { label: 'ACTIVE MAPPINGS', value: (forwardRules || []).length, color: '#6C55C5', icon: 'arrow-redo', bg: 'rgba(108, 85, 197,0.12)', tab: 'mappings', sub: 'Source routes' },
    { label: 'TARGET CHANNELS', value: targetCount || (forwardRules.length > 0 ? forwardRules.length : 0), color: '#06B6D4', icon: 'paper-plane', bg: 'rgba(6,182,212,0.12)', tab: 'mappings', sub: 'Receiving chats' },
    { label: 'TEXT FILTERS', value: filtersCount, color: '#8B5CF6', icon: 'filter', bg: 'rgba(139,92,246,0.12)', tab: 'filters', sub: 'Word replace' },
    { label: 'BLOCKED WORDS', value: blockedCount, color: '#EF4444', icon: 'shield', bg: 'rgba(239,68,68,0.12)', tab: 'blocked', sub: 'Blacklist terms' },
    { label: 'DELAY BUFFER', value: `${delaySec}s`, color: '#F59E0B', icon: 'time', bg: 'rgba(245,158,11,0.12)', tab: 'delays', sub: 'Anti-flood delay' },
    { label: 'TEXT ACTIONS', value: forwardRules.some(r => r.header || r.footer) ? 'Configured' : 'None', color: '#10B981', icon: 'document-text', bg: 'rgba(16,185,129,0.12)', tab: 'headers', sub: 'Prefix & Suffix' },
  ];

  const itemsPerRow = isTablet ? 3 : 2;
  const kpiRows: (typeof kpiItems)[] = [];
  for (let i = 0; i < kpiItems.length; i += itemsPerRow) {
    kpiRows.push(kpiItems.slice(i, i + itemsPerRow));
  }

  return (
    <>
      {/* HERO: Command Center (Responsive Header with Telegram Graphic) */}
      <ProductHeading
        title="Forward messages"
        action="Open bot"
        onAction={() => Linking.openURL('https://t.me/Gapautoforwardingbot')}
      />

      {/* Metrics */}
      <ProductMetrics
        items={[
          {
            label: "Active routes",
            value: (forwardRules || []).length,
            onPress: () => setAfSection("mappings"),
          },
          {
            label: "Target chats",
            value:
              targetCount ||
              (forwardRules.length > 0 ? forwardRules.length : 0),
            onPress: () => setAfSection("mappings"),
          },
          {
            label: "Word filters",
            value: filtersCount,
            onPress: () => setAfSection("filters"),
          },
        ]}
      />

      {/* Category Filter Pill Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
      >
        {AF_CATEGORIES.map((cat) => {
          const isSelected = afSection === cat.key;
          return (
            <Pressable
              key={cat.key}
              onPress={() => {
                if (Platform.OS !== "web")
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setAfSection(cat.key);
              }}
              style={{
                borderRadius: HOME_RADIUS.button,
                paddingHorizontal: 16,
                paddingVertical: 10,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                backgroundColor: isSelected ? colors.buttonPrimary : colors.card,
              }}
            >
              <Ionicons
                name={cat.icon}
                size={14}
                color={isSelected ? colors.buttonPrimaryForeground : colors.textSecondary}
              />
              <Text
                style={{
                  color: isSelected ? colors.buttonPrimaryForeground : colors.textSecondary,
                  fontSize: 12.5,
                  fontWeight: isSelected ? "700" : "500",
                }}
              >
                {cat.label}
                {cat.count !== undefined ? ` (${cat.count})` : ""}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* SECTION 1: ROUTING RULES (MAPPINGS) */}
      {afSection === 'mappings' && (
        <View style={[styles.sectionCard, card]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(108, 85, 197,0.12)' }]}>
              <Ionicons name="arrow-redo" size={14} color="#6C55C5" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>Active Routing Rules</Text>
              <Text style={styles.sectionSub} numberOfLines={1}>{(forwardRules || []).length} channels configured</Text>
            </View>
            <Pressable
              style={[styles.addMiniBtn, { backgroundColor: colors.buttonPrimary }]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                Linking.openURL('https://t.me/Gapautoforwardingbot').catch(() => {});
              }}
            >
              <Ionicons name="add" size={13} color={colors.buttonPrimaryForeground} />
              <Text style={[styles.addMiniBtnText, { color: colors.buttonPrimaryForeground }]}>Add Rule</Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 8 }}>
            <FlatList
              data={forwardRules || []}
              keyExtractor={(rule, idx) => `rule_${rule.id || idx}`}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
              renderItem={({ item: rule }) => {
                const sourceLabel = rule.source_chat_title || rule.sender_name || (rule.sender_id ? `id:${rule.sender_id}` : 'Source Channel');
                const targetLabel = rule.target_chat_title || (Array.isArray(rule.receivers_names) && rule.receivers_names.length > 0 ? rule.receivers_names.join(', ') : (Array.isArray(rule.receivers) && rule.receivers.length > 0 ? rule.receivers.map((r: any) => `id:${r}`).join(', ') : 'Target Channel'));
                return (
                  <View style={[styles.mappingRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                    {/* Source Row */}
                    <View style={styles.routeHeaderRow}>
                      <View style={styles.routeChannelLeft}>
                        <View style={styles.channelIconMini}>
                          <Ionicons name="megaphone-outline" size={12} color="#6C55C5" />
                        </View>
                        <Text style={[styles.channelTitleText, txt]} numberOfLines={1}>{sourceLabel}</Text>
                      </View>
                      <View style={styles.activeTagMini}>
                        <View style={styles.activeDot} />
                        <Text style={styles.activeTagText}>Active</Text>
                      </View>
                    </View>

                    {/* Route Connector */}
                    <View style={styles.connectorRow}>
                      <View style={[styles.connectorLine, { backgroundColor: isDark ? '#27272A' : '#E9E6F2' }]} />
                      <View style={styles.connectorPill}>
                        <Ionicons name="arrow-forward" size={11} color="#6C55C5" />
                        <Text style={styles.connectorPillText}>Auto-Forward</Text>
                      </View>
                      <View style={[styles.connectorLine, { backgroundColor: isDark ? '#27272A' : '#E9E6F2' }]} />
                    </View>

                    {/* Target Row */}
                    <View style={styles.routeFooterRow}>
                      <View style={styles.routeChannelLeft}>
                        <View style={[styles.channelIconMini, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
                          <Ionicons name="paper-plane-outline" size={12} color="#10B981" />
                        </View>
                        <Text style={[styles.targetTitleText, { color: isDark ? '#94A3B8' : '#475569' }]} numberOfLines={1}>
                          {targetLabel}
                        </Text>
                      </View>
                      {rule.delay_seconds ? (
                        <View style={styles.delayTagMini}>
                          <Ionicons name="time-outline" size={10} color="#F59E0B" />
                          <Text style={styles.delayTagText}>{rule.delay_seconds}s</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <Ionicons name="git-compare-outline" size={28} color="#64748B" style={{ marginBottom: 6 }} />
                  <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>No active forwarding rules configured.</Text>
                </View>
              }
            />
          </View>
        </View>
      )}

      {/* SECTION 2: FILTERS */}
      {afSection === 'filters' && (
        <View style={[styles.sectionCard, card]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(139,92,246,0.12)' }]}>
              <Ionicons name="filter-outline" size={14} color="#8B5CF6" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>Word Filters & Replacements</Text>
              <Text style={styles.sectionSub} numberOfLines={1}>Automatic link and username substitution</Text>
            </View>
            <Pressable
              style={[styles.addMiniBtn, { backgroundColor: colors.buttonPrimary }]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                Linking.openURL('https://t.me/Gapautoforwardingbot').catch(() => {});
              }}
            >
              <Ionicons name="add" size={13} color={colors.buttonPrimaryForeground} />
              <Text style={[styles.addMiniBtnText, { color: colors.buttonPrimaryForeground }]}>Add Filter</Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 8 }}>
            <FlatList
              data={filtersList}
              keyExtractor={(_, idx) => String(idx)}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              renderItem={({ item }) => (
                <View style={[styles.filterItem, { backgroundColor: colors.backgroundSecondary, borderColor: colors.cardBorder }]}>
                  <View style={styles.filterChipFrom}>
                    <Text style={styles.filterFrom} numberOfLines={1}>{item.from}</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={12} color="#94A3B8" style={{ marginHorizontal: 6 }} />
                  <View style={styles.filterChipTo}>
                    <Text style={styles.filterTo} numberOfLines={1}>{item.to || '(Removed)'}</Text>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <Text style={{ fontSize: 12, color: '#64748B', padding: 12, textAlign: 'center' }}>No filters configured.</Text>
              }
            />
          </View>
        </View>
      )}

      {/* SECTION 3: BLOCKED */}
      {afSection === 'blocked' && (
        <View style={[styles.sectionCard, card]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(239,68,68,0.12)' }]}>
              <Ionicons name="shield-outline" size={14} color="#EF4444" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>Blacklisted Keywords</Text>
              <Text style={styles.sectionSub} numberOfLines={1}>Messages with these keywords are dropped</Text>
            </View>
            <Pressable
              style={[styles.addMiniBtn, { backgroundColor: '#EF4444' }]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                Linking.openURL('https://t.me/Gapautoforwardingbot').catch(() => {});
              }}
            >
              <Ionicons name="add" size={13} color="#FFFFFF" />
              <Text style={styles.addMiniBtnText}>Add Word</Text>
            </Pressable>
          </View>

          <View style={styles.chipsWrap}>
            {blacklistList.length === 0 ? (
              <Text style={{ fontSize: 12, color: '#64748B', padding: 12, width: '100%', textAlign: 'center' }}>No blocked keywords.</Text>
            ) : (
              blacklistList.map((chip: string, idx: number) => (
                <View key={idx} style={[styles.blockedChip, { maxWidth: Math.max(width - 64, 180) }]}>
                  <Text style={styles.blockedChipText} numberOfLines={1}>{chip}</Text>
                  <Ionicons name="close-circle" size={12} color="#EF4444" />
                </View>
              ))
            )}
          </View>
        </View>
      )}

      {/* SECTION 4: DELAYS */}
      {afSection === 'delays' && (
        <View style={[styles.sectionCard, card]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(245,158,11,0.12)' }]}>
              <Ionicons name="time-outline" size={14} color="#F59E0B" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>Forwarding Delay Interval</Text>
              <Text style={styles.sectionSub} numberOfLines={1}>Prevent Telegram rate-limiting & anti-flood</Text>
            </View>
          </View>

          <View style={[styles.delayBigBox, { backgroundColor: colors.backgroundSecondary, borderColor: colors.cardBorder }]}>
            <Text style={[styles.delayBigNumber, txt]}>{selectedDelay || delaySec}</Text>
            <Text style={styles.delayBigLabel}>seconds delay interval active</Text>
          </View>

          <View style={styles.delayPresetsRow}>
            {[0, 5, 15, 30, 60].map((sec) => {
              const isActive = (selectedDelay || delaySec) === sec;
              return (
                <Pressable
                  key={sec}
                  style={[
                    styles.delayPresetBtn,
                    {
                      backgroundColor: isActive ? colors.buttonPrimary : colors.backgroundSecondary,
                      borderColor: isActive ? colors.buttonPrimary : colors.cardBorder,
                    },
                  ]}
                  onPress={() => setSelectedDelay(sec)}
                >
                  <Text
                    style={[
                      styles.delayPresetText,
                      txt,
                      isActive && { color: colors.buttonPrimaryForeground },
                      isSmallScreen && { fontSize: 11 },
                    ]}
                    numberOfLines={1}
                  >
                    {sec === 0 ? 'Instant' : `${sec}s`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* SECTION 5: HEADERS */}
      {afSection === 'headers' && (
        <View style={[styles.sectionCard, card]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconCircle, { backgroundColor: 'rgba(16,185,129,0.12)' }]}>
              <Ionicons name="text-outline" size={14} color="#10B981" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionTitle, txt]} numberOfLines={1}>Prefix & Suffix Headers</Text>
              <Text style={styles.sectionSub} numberOfLines={1}>Brand messages with custom headers & signatures</Text>
            </View>
          </View>

          <View style={[styles.previewBox, { backgroundColor: isDark ? 'rgba(108, 85, 197,0.08)' : 'rgba(108, 85, 197,0.05)', borderColor: 'rgba(108, 85, 197,0.2)' }]}>
            {(() => {
              const ruleWithHeader = forwardRules.find(r => r.header);
              const ruleWithFooter = forwardRules.find(r => r.footer);
              const header = dbSettings?.header_text || ruleWithHeader?.header || '(No custom header configured)';
              const footer = dbSettings?.footer_text || ruleWithFooter?.footer || '(No custom footer configured)';
              return (
                <>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#6C55C5', marginBottom: 4 }}>{header}</Text>
                  <Text style={[styles.previewText, txt]}>Buy BankNifty 51,200 CE at 340-350 | Target 420 | SL 290. Strict trailing.</Text>
                  <Text style={{ fontSize: 10, fontWeight: '600', color: '#10B981', marginTop: 4 }}>{footer}</Text>
                </>
              );
            })()}
          </View>

          <Pressable
            style={[styles.primaryBtn, { backgroundColor: colors.buttonPrimary }]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL('https://t.me/Gapautoforwardingbot').catch(() => {});
            }}
          >
            <Ionicons name="create-outline" size={15} color={colors.buttonPrimaryForeground} />
            <Text style={[styles.primaryBtnText, { color: colors.buttonPrimaryForeground }]}>Customize Header & Footer</Text>
          </Pressable>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  sectionCard: { padding: 16, borderRadius: HOME_RADIUS.large, borderWidth: 1, marginBottom: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sectionIconCircle: { width: 34, height: 34, borderRadius: HOME_RADIUS.button, backgroundColor: 'rgba(108, 85, 197,0.12)', alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  sectionSub: { fontSize: 12, color: '#716B7C', marginTop: 1 },
  addMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    flexShrink: 0,
  },
  addMiniBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  mappingRow: {
    flexDirection: 'column',
    padding: 14,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    gap: 8,
  },
  routeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  routeFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  routeChannelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  channelIconMini: {
    width: 22,
    height: 22,
    borderRadius: HOME_RADIUS.sm,
    backgroundColor: 'rgba(108, 85, 197,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  channelTitleText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  targetTitleText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  activeTagMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(16,185,129,0.12)',
    flexShrink: 0,
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#10B981',
  },
  activeTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10B981',
  },
  delayTagMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(245,158,11,0.12)',
    flexShrink: 0,
  },
  delayTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F59E0B',
  },
  connectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 6,
    paddingHorizontal: 2,
  },
  connectorLine: {
    flex: 1,
    height: 1,
  },
  connectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: 'rgba(108, 85, 197,0.1)',
  },
  connectorPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6C55C5',
  },
  filterItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1 },
  filterChipFrom: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
  },
  filterFrom: { fontSize: 11, color: '#EF4444', fontWeight: '600', flex: 1 },
  filterChipTo: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.button,
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.2)',
  },
  filterTo: { fontSize: 11, color: '#10B981', fontWeight: '600', flex: 1 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  blockedChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(239,68,68,0.08)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: HOME_RADIUS.large, borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)' },
  blockedChipText: { fontSize: 11, color: '#EF4444', fontWeight: '600' },
  delayBigBox: { alignItems: 'center', padding: 20, borderRadius: HOME_RADIUS.card, marginVertical: 12 },
  delayBigNumber: { fontSize: 48, fontWeight: '900', letterSpacing: -2 },
  delayBigLabel: { fontSize: 12, color: '#64748B', fontWeight: '600', marginTop: 4 },
  delayPresetsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  delayPresetBtn: { flex: 1, paddingVertical: 10, borderRadius: HOME_RADIUS.button, borderWidth: 1, alignItems: 'center' },
  delayPresetText: { fontSize: 12, fontWeight: '700' },
  previewBox: { backgroundColor: 'rgba(108, 85, 197,0.06)', borderRadius: HOME_RADIUS.button, padding: 12, marginVertical: 12 },
  previewText: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#6C55C5', borderRadius: HOME_RADIUS.button, paddingVertical: 13, marginBottom: 12 , minHeight: 44 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
