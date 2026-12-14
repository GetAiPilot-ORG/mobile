import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useTheme, HOME_RADIUS } from '@/theme';

interface LeadFiltersProps {
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
}

export const LeadFilters: React.FC<LeadFiltersProps> = ({
  selectedStatus,
  onSelectStatus,
}) => {
  const { colors } = useTheme();
  const accentColor = colors.buttonPrimary;

  const statuses = [
    { id: 'all', label: 'All Deals' },
    { id: 'active', label: 'Active Pipeline' },
    { id: 'won', label: 'Closed Won' },
    { id: 'lost', label: 'Closed Lost' },
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.container}>
      {statuses.map((st) => {
        const isActive = selectedStatus === st.id;
        return (
          <Pressable
            key={st.id}
            style={[
              styles.pill,
              {
                backgroundColor: isActive ? accentColor : colors.surface,
                borderColor: isActive ? accentColor : colors.border,
              },
            ]}
            onPress={() => onSelectStatus(st.id)}
          >
            <Text
              style={[
                styles.text,
                {
                  color: isActive ? colors.buttonPrimaryForeground : colors.textSecondary,
                  fontWeight: isActive ? '700' : '600',
                },
              ]}
            >
              {st.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 0,
    marginBottom: 12,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: HOME_RADIUS.large,
    marginRight: 8,
    borderWidth: 1,
  },
  text: {
    fontSize: 12,
  },
});
