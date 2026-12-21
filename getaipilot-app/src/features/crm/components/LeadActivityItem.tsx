import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, getColors } from '@/features/theme';
import { CRMActivity } from '../types';
import { HOME_RADIUS } from '@/theme';

interface LeadActivityItemProps {
  activity: CRMActivity;
}

const TYPE_ICONS: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  message: { icon: 'chatbubble-ellipses-outline', color: '#22c55e' },
  call: { icon: 'call-outline', color: '#a855f7' },
  meeting: { icon: 'calendar-outline', color: '#8b5cf6' },
  note: { icon: 'document-text-outline', color: '#6C55C5' },
  task: { icon: 'checkmark-circle-outline', color: '#6366f1' },
  follow_up: { icon: 'alarm-outline', color: '#ec4899' },
  email: { icon: 'mail-outline', color: '#6C55C5' },
  stage_change: { icon: 'swap-horizontal-outline', color: '#f59e0b' },
  assignment: { icon: 'person-outline', color: '#ec4899' },
  form_submission: { icon: 'reader-outline', color: '#0ea5e9' },
};

export const LeadActivityItem: React.FC<LeadActivityItemProps> = ({ activity }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const meta = TYPE_ICONS[activity.type] || { icon: 'bookmark-outline', color: '#6366f1' };
  const time = new Date(activity.created_at).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <View style={[styles.iconBox, { backgroundColor: isDark ? `${meta.color}25` : `${meta.color}15` }]}>
        <Ionicons name={meta.icon} size={15} color={meta.color} />
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {activity.subject || activity.title || 'Activity'}
          </Text>
          <Text style={[styles.time, { color: colors.textMuted }]}>{time}</Text>
        </View>
        {activity.description ? (
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {activity.description}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  iconText: {
    fontSize: 16,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '500', lineHeight: 36 , letterSpacing: -0.5 },
  time: {
    fontSize: 11,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
});
