import {
  Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import React,
  { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AutoDMAccount, AutoDMAutomationItem } from '../../../types';
import { openSocialHandoff } from '../../../utils/socialHandoff';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

export interface AutoDMAutomationsViewProps {
  dynamicAutomations: AutoDMAutomationItem[];
  isLoading: boolean;
  activeAutoDMAccount?: AutoDMAccount;
  onToggleRule: (id: string, currentActive?: boolean) => void;
}

export const AutoDMAutomationsView: React.FC<AutoDMAutomationsViewProps> = ({
  dynamicAutomations,
  isLoading,
  activeAutoDMAccount,
  onToggleRule,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [autodmSearch, setAutodmSearch] = useState('');
  const [autodmStatusFilter, setAutodmStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const filteredAutomations = dynamicAutomations.filter((a) => {
    if (autodmStatusFilter === 'active' && !a.is_active) return false;
    if (autodmStatusFilter === 'inactive' && a.is_active) return false;
    if (autodmSearch.trim()) {
      const q = autodmSearch.toLowerCase().trim();
      const nameMatch = (a.name || '').toLowerCase().includes(q);
      const keyMatch = (a.keywords || [a.keyword]).some((k) =>
        (k || '').toLowerCase().includes(q)
      );
      const textMatch = (a.comment_reply_text || a.reply_text || '').toLowerCase().includes(q);
      if (!nameMatch && !keyMatch && !textMatch) return false;
    }
    return true;
  });

  return (
    <View style={{ gap: 12 }}>
      {/* Search & Filter Controls */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? '#1C1A25' : '#ffffff',
            borderColor: isDark ? '#252230' : '#E9E6F2',
            padding: 12,
            gap: 10,
          },
        ]}
      >
        <View
          style={[
            styles.inboxSearchInputBox,
            {
              backgroundColor: isDark ? '#252230' : '#F5F3FB',
              borderColor: isDark ? '#2E2B3F' : '#E9E6F2',
            },
          ]}
        >
          <Ionicons name="search" size={15} color={isDark ? '#ACA6BB' : '#696575'} />
          <TextInput
            style={[styles.inboxSearchInput, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}
            placeholder="Search automations by keyword, title..."
            placeholderTextColor={isDark ? '#696575' : '#ACA6BB'}
            value={autodmSearch}
            onChangeText={setAutodmSearch}
          />
          {Boolean(autodmSearch) && (
            <Pressable onPress={() => setAutodmSearch('')}>
              <Ionicons name="close-circle" size={16} color={isDark ? '#ACA6BB' : '#696575'} />
            </Pressable>
          )}
        </View>

        {/* Status Chips */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['all', 'active', 'inactive'] as const).map((st) => {
            const isSelected = autodmStatusFilter === st;
            return (
              <Pressable
                key={st}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setAutodmStatusFilter(st);
                }}
                style={[
                  styles.statusChip,
                  {
                    backgroundColor: isSelected
                      ? 'rgba(108, 85, 197, 0.14)'
                      : isDark
                        ? '#252230'
                        : '#F0EEF8',
                    borderColor: isSelected ? '#6C55C5' : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    {
                      color: isSelected ? '#6C55C5' : isDark ? '#ACA6BB' : '#696575',
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {st === 'all' ? 'All Automations' : st === 'active' ? 'Active' : 'Paused'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Dynamic Automations List */}
      {isLoading && dynamicAutomations.length === 0 ? (
        <View style={{ paddingVertical: 36, alignItems: 'center', gap: 8 }}>
          <ActivityIndicator size="small" color="#6C55C5" />
          <Text style={{ fontSize: 13, color: isDark ? '#ACA6BB' : '#696575', fontWeight: '500' }}>
            Loading active Instagram automations...
          </Text>
        </View>
      ) : dynamicAutomations.length > 0 ? (
        <View style={{ gap: 14 }}>
          {filteredAutomations.map((item) => {
            const keywordsList =
              item.keywords && item.keywords.length > 0
                ? item.keywords
                : item.keyword
                  ? [item.keyword]
                  : ['link'];

            const openingMsg =
              item.response_flow?.opening_message ||
              item.response_flow?.nodes?.[0]?.content;
            const openingBtn = item.response_flow?.opening_button;
            const buttonNodes: Array<{ id?: string; url?: string; title?: string }> = [];
            item.response_flow?.nodes?.forEach((node) => {
              if (node.buttons && Array.isArray(node.buttons)) {
                buttonNodes.push(...node.buttons);
              }
            });

            const formattedCreatedDate = new Date(item.created_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            const formattedEndDate = item.ends_at
              ? new Date(item.ends_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })
              : null;

            return (
              <View
                key={item.id}
                style={[
                  styles.autodmItemCard,
                  {
                    backgroundColor: isDark ? '#1C1A25' : '#ffffff',
                    borderColor: item.is_active
                      ? isDark
                        ? 'rgba(108, 85, 197, 0.4)'
                        : 'rgba(108, 85, 197, 0.3)'
                      : isDark
                        ? '#252230'
                        : '#E9E6F2',
                  },
                ]}
              >
                {/* Card Top Strip: Channel & Status & Toggle */}
                <View style={styles.autodmItemHeader}>
                  <View style={styles.autodmItemHeaderLeft}>
                    <View
                      style={[
                        styles.autodmItemIconCircle,
                        {
                          backgroundColor: item.is_active
                            ? 'rgba(108, 85, 197, 0.12)'
                            : isDark
                              ? '#252230'
                              : '#F0EEF8',
                        },
                      ]}
                    >
                      <Ionicons
                        name="logo-instagram"
                        size={20}
                        color={item.is_active ? '#6C55C5' : isDark ? '#696575' : '#ACA6BB'}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text
                          style={[
                            styles.autodmItemTitle,
                            { color: isDark ? '#F5F3FB' : '#1C1A25' },
                          ]}
                          numberOfLines={1}
                        >
                          {item.name || 'Untitled Automation'}
                        </Text>
                        <View
                          style={[
                            styles.autodmStatusTag,
                            {
                              backgroundColor: item.is_active
                                ? 'rgba(34, 197, 94, 0.12)'
                                : isDark
                                  ? '#252230'
                                  : '#F0EEF8',
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.autodmStatusDot,
                              { backgroundColor: item.is_active ? '#22c55e' : '#ACA6BB' },
                            ]}
                          />
                          <Text
                            style={[
                              styles.autodmStatusTagText,
                              { color: item.is_active ? '#16a34a' : '#696575' },
                            ]}
                          >
                            {item.is_active ? 'Active' : 'Paused'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.autodmItemSubDate}>
                        Created {formattedCreatedDate}
                        {formattedEndDate ? ` · Active until ${formattedEndDate}` : ''}
                      </Text>
                    </View>
                  </View>

                  <Switch
                    value={item.is_active}
                    onValueChange={() => onToggleRule(item.id, item.is_active)}
                    trackColor={{ false: isDark ? '#2E2B3F' : '#E9E6F2', true: '#6C55C5' }}
                    thumbColor="#ffffff"
                  />
                </View>

                {/* Trigger & Condition Badges Strip */}
                <View style={styles.autodmBadgesRow}>
                  <View style={styles.autodmTriggerPill}>
                    <Ionicons name="chatbubble-ellipses" size={12} color="#6C55C5" />
                    <Text style={styles.autodmTriggerPillText}>Comment on Post</Text>
                  </View>

                  {keywordsList.map((kw, i) => (
                    <View key={i} style={styles.autodmKeywordBadge}>
                      <Text style={styles.autodmKeywordBadgeHash}>#</Text>
                      <Text style={styles.autodmKeywordBadgeText}>{kw}</Text>
                    </View>
                  ))}

                  <View style={[styles.autodmMetaPill, { backgroundColor: isDark ? '#252230' : '#F0EEF8' }]}>
                    <Text style={[styles.autodmMetaPillText, { color: isDark ? '#ACA6BB' : '#696575' }]}>
                      {item.is_case_sensitive ? 'Aa Case Sensitive' : 'Case Insensitive'}
                    </Text>
                  </View>

                  <View style={[styles.autodmMetaPill, { backgroundColor: isDark ? '#252230' : '#F0EEF8', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                    <Ionicons name="person-outline" size={11} color={isDark ? '#ACA6BB' : '#696575'} />
                    <Text style={[styles.autodmMetaPillText, { color: isDark ? '#ACA6BB' : '#696575' }]}>
                      {item.require_follow ? 'Must Follow' : 'No Follow Req'}
                    </Text>
                  </View>
                </View>

                {/* 2-Step Interactive Themed Funnel Visualizer */}
                <View
                  style={[
                    styles.autodmFunnelContainer,
                    {
                      backgroundColor: isDark ? '#14131B' : '#F5F3FB',
                      borderColor: isDark ? '#252230' : '#E9E6F2',
                    },
                  ]}
                >
                  {/* Step 1: Public Comment Trigger & Reply */}
                  <View style={styles.autodmStepBlock}>
                    <View style={styles.autodmStepHeader}>
                      <View style={styles.autodmStepNumberBadge}>
                        <Text style={styles.autodmStepNumberText}>1</Text>
                      </View>
                      <Text style={[styles.autodmStepTitle, { color: isDark ? '#E9E6F2' : '#696575' }]}>
                        PUBLIC COMMENT AUTO-REPLY
                      </Text>
                    </View>

                    {Boolean(item.comment_reply_text) ? (
                      <View
                        style={[
                          styles.autodmCommentBubble,
                          {
                            backgroundColor: isDark ? '#252230' : '#ffffff',
                            borderColor: isDark ? '#2E2B3F' : '#E9E6F2',
                          },
                        ]}
                      >
                        <View style={styles.autodmBubbleAuthorRow}>
                          <Ionicons name="logo-instagram" size={12} color="#e1306c" />
                          <Text style={[styles.autodmBubbleAuthor, { color: '#6C55C5' }]}>
                            @{activeAutoDMAccount?.username || 'account'}
                          </Text>
                          <View style={styles.autodmBotTagPill}>
                            <Text style={styles.autodmBotTag}>BOT</Text>
                          </View>
                        </View>
                        <Text style={[styles.autodmBubbleText, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
                          &quot;{item.comment_reply_text}&quot;
                        </Text>
                      </View>
                    ) : (
                      <Text style={[styles.autodmEmptyStepText, { color: isDark ? '#696575' : '#ACA6BB' }]}>
                        No public reply configured (Instant DM only)
                      </Text>
                    )}
                  </View>

                  {/* Connector Arrow */}
                  <View style={styles.autodmFunnelConnector}>
                    <View style={[styles.autodmFunnelLine, { backgroundColor: isDark ? '#252230' : '#E9E6F2' }]} />
                    <View
                      style={[
                        styles.autodmFunnelBadge,
                        {
                          backgroundColor: isDark ? '#252230' : '#ffffff',
                          borderColor: isDark ? '#2E2B3F' : '#E9E6F2',
                        },
                      ]}
                    >
                      <Ionicons name="arrow-down" size={11} color="#6C55C5" />
                      <Text style={styles.autodmFunnelBadgeText}>Instant DM Triggered</Text>
                    </View>
                    <View style={[styles.autodmFunnelLine, { backgroundColor: isDark ? '#252230' : '#E9E6F2' }]} />
                  </View>

                  {/* Step 2: Private DM Flow */}
                  <View style={styles.autodmStepBlock}>
                    <View style={styles.autodmStepHeader}>
                      <View style={[styles.autodmStepNumberBadge, { backgroundColor: '#6C55C5' }]}>
                        <Text style={styles.autodmStepNumberText}>2</Text>
                      </View>
                      <Text style={[styles.autodmStepTitle, { color: isDark ? '#E9E6F2' : '#696575' }]}>
                        INSTAGRAM DM FUNNEL
                      </Text>
                    </View>

                    {Boolean(openingMsg) ? (
                      <View
                        style={[
                          styles.autodmDMBubble,
                          {
                            backgroundColor: isDark ? '#252230' : '#ffffff',
                            borderColor: isDark ? '#2E2B3F' : '#E9E6F2',
                          },
                        ]}
                      >
                        <View style={styles.autodmBubbleAuthorRow}>
                          <Ionicons name="paper-plane" size={12} color="#6C55C5" />
                          <Text style={[styles.autodmBubbleAuthor, { color: '#6C55C5' }]}>
                            Direct Message Sequence
                          </Text>
                        </View>
                        <Text style={[styles.autodmBubbleText, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
                          &quot;{openingMsg}&quot;
                        </Text>

                        {/* Interactive Button Preview */}
                        {Boolean(openingBtn) && (
                          <View style={styles.autodmBtnPreviewPill}>
                            <Ionicons name="flash" size={12} color="#ffffff" />
                            <Text style={styles.autodmBtnPreviewText}>{openingBtn}</Text>
                          </View>
                        )}

                        {/* Node URL Button Preview */}
                        {buttonNodes.map((btn, bIdx) => (
                          <View key={bIdx} style={styles.autodmLinkBtnPreviewPill}>
                            <Ionicons name="link" size={12} color="#6C55C5" />
                            <Text style={styles.autodmLinkBtnPreviewText}>
                              {btn.title || 'Open link'} ({btn.url})
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text style={[styles.autodmEmptyStepText, { color: isDark ? '#696575' : '#ACA6BB' }]}>
                        No DM sequence configured
                      </Text>
                    )}
                  </View>
                </View>

                {/* Card Telemetry Details Grid */}
                <View
                  style={[
                    styles.autodmCardTelemetryGrid,
                    {
                      backgroundColor: isDark ? '#14131B' : '#F5F3FB',
                      borderColor: isDark ? '#252230' : '#E9E6F2',
                    },
                  ]}
                >
                  <View style={styles.autodmCardTelemetryCol}>
                    <Text style={[styles.autodmCardTelemetryNum, { color: '#6C55C5' }]}>
                      {item.comments ?? 0}
                    </Text>
                    <Text style={styles.autodmCardTelemetryLabel}>Comments Replied</Text>
                  </View>
                  <View style={styles.autodmCardTelemetryCol}>
                    <Text style={[styles.autodmCardTelemetryNum, { color: '#22c55e' }]}>
                      {item.dms_sent ?? 0}
                    </Text>
                    <Text style={styles.autodmCardTelemetryLabel}>DMs Delivered</Text>
                  </View>
                  <View style={styles.autodmCardTelemetryCol}>
                    <Text style={[styles.autodmCardTelemetryNum, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
                      {item.follower_count_at_create ?? 0}
                    </Text>
                    <Text style={styles.autodmCardTelemetryLabel}>Setup Followers</Text>
                  </View>
                  <View style={styles.autodmCardTelemetryCol}>
                    <Text style={[styles.autodmCardTelemetryNum, { color: '#6C55C5' }]}>
                      {item.schedule_type ? '7 Days' : 'Active'}
                    </Text>
                    <Text style={styles.autodmCardTelemetryLabel}>Active Window</Text>
                  </View>
                </View>

                {/* Card Footer */}
                <View style={styles.autodmItemFooter}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="shield-checkmark" size={13} color="#16a34a" />
                    <Text style={{ fontSize: 11, color: isDark ? '#ACA6BB' : '#696575' }}>
                      Verified Graph API Automation
                    </Text>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: HOME_RADIUS.sm,
                      backgroundColor: item.is_active ? 'rgba(34, 197, 94, 0.12)' : isDark ? '#2E2B3F' : '#E9E6F2',
                    }}
                  >
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: item.is_active ? '#22c55e' : '#ACA6BB',
                      }}
                    />
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '700',
                        color: item.is_active ? '#22c55e' : isDark ? '#ACA6BB' : '#696575',
                      }}
                    >
                      {item.is_active ? 'Active' : 'Paused'}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#1C1A25' : '#ffffff',
              borderColor: isDark ? '#252230' : '#E9E6F2',
              paddingVertical: 32,
              alignItems: 'center',
              gap: 8,
            },
          ]}
        >
          <Ionicons name="flash-outline" size={38} color={isDark ? '#696575' : '#E9E6F2'} />
          <Text style={[styles.emptyTitle, { color: isDark ? '#F5F3FB' : '#1C1A25' }]}>
            No Automations Found
          </Text>
          <Text style={[styles.emptyDesc, { color: isDark ? '#ACA6BB' : '#696575' }]}>
            Create keyword triggers to automatically comment back and send instant Instagram DMs.
          </Text>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              openSocialHandoff('new-automation');
            }}
            style={[styles.primaryActionBtn, { backgroundColor: colors.buttonPrimary, marginTop: 6 }]}
          >
            <Ionicons name="add" size={14} color={colors.buttonPrimaryForeground} />
            <Text style={[styles.primaryActionBtnText, { color: colors.buttonPrimaryForeground }]}>Create Automation</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: HOME_RADIUS.large,
    padding: 16,
    borderWidth: 0,

  },
  inboxSearchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: HOME_RADIUS.button,
    paddingHorizontal: 10,
    height: 38,
    gap: 6,
  },
  inboxSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  statusChipText: {
    fontSize: 12,
  },
  autodmItemCard: {
    borderWidth: 0,
    borderRadius: HOME_RADIUS.large,
    padding: 14,
    gap: 12},
  autodmItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  autodmItemHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  autodmItemIconCircle: {
    width: 38,
    height: 38,
    borderRadius: HOME_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autodmItemTitle: {
    fontSize: 14,
    fontWeight: '800',
    maxWidth: 180,
  },
  autodmStatusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: HOME_RADIUS.sm,
  },
  autodmStatusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  autodmStatusTagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  autodmItemSubDate: {
    fontSize: 13,
    color: '#696575',
    marginTop: 2,
  },
  autodmBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  autodmTriggerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(108, 85, 197, 0.1)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
  },
  autodmTriggerPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6C55C5',
  },
  autodmKeywordBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(108, 85, 197, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.sm,
  },
  autodmKeywordBadgeHash: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6C55C5',
  },
  autodmKeywordBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6C55C5',
    textTransform: 'uppercase',
  },
  autodmMetaPill: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: HOME_RADIUS.sm,
  },
  autodmMetaPillText: {
    fontSize: 10,
    fontWeight: '600',
  },
  autodmFunnelContainer: {
    borderRadius: HOME_RADIUS.card,
    padding: 12,
    borderWidth: 1,
    gap: 8,
  },
  autodmStepBlock: {
    gap: 6,
  },
  autodmStepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  autodmStepNumberBadge: {
    width: 16,
    height: 16,
    borderRadius: HOME_RADIUS.pill,
    backgroundColor: '#6C55C5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  autodmStepNumberText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
  },
  autodmStepTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  autodmCommentBubble: {
    borderRadius: HOME_RADIUS.button,
    padding: 10,
    borderWidth: 1,
    gap: 4,
  },
  autodmBubbleAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  autodmBubbleAuthor: {
    fontSize: 11,
    fontWeight: '700',
  },
  autodmBotTagPill: {
    backgroundColor: 'rgba(108, 85, 197, 0.12)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  autodmBotTag: {
    fontSize: 8,
    fontWeight: '900',
    color: '#6C55C5',
  },
  autodmBubbleText: {
    fontSize: 12,
    lineHeight: 16,
    fontStyle: 'italic',
  },
  autodmEmptyStepText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  autodmFunnelConnector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 2,
  },
  autodmFunnelLine: {
    flex: 1,
    height: 1,
  },
  autodmFunnelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  autodmFunnelBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#6C55C5',
  },
  autodmDMBubble: {
    borderRadius: HOME_RADIUS.button,
    padding: 10,
    borderWidth: 1,
    gap: 6,
  },
  autodmBtnPreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#6C55C5',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: HOME_RADIUS.sm,
    marginTop: 2,
  },
  autodmBtnPreviewText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffffff',
  },
  autodmLinkBtnPreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(108, 85, 197, 0.08)',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: HOME_RADIUS.sm,
  },
  autodmLinkBtnPreviewText: {
    fontSize: 11,
    color: '#6C55C5',
    fontWeight: '600',
  },
  autodmCardTelemetryGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0},
  autodmCardTelemetryCol: {
    alignItems: 'center', borderRadius: HOME_RADIUS.large , borderWidth: 0 },
  autodmCardTelemetryNum: {
    fontSize: 14,
    fontWeight: '800', borderRadius: HOME_RADIUS.large , borderWidth: 0 },
  autodmCardTelemetryLabel: {
    fontSize: 9,
    color: '#ACA6BB',
    marginTop: 2, borderRadius: HOME_RADIUS.large , borderWidth: 0 },
  autodmItemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  autodmActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  autodmActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 18,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.button, backgroundColor: '#6C55C5' , minHeight: 44 },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
});
