import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SkeletonCircle, SkeletonText } from '@/components/Skeleton';
import { useTheme, getColors, getPlatformCardShadow, HOME_RADIUS } from '@/theme';

const SKELETON_ROWS = [1, 2, 3, 4, 5, 6];

/**
 * Grouped card list skeleton rows matching ConversationRow geometry (44px avatar + 2 text lines).
 */
export const InboxSkeleton: React.FC = () => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={[styles.container, { backgroundColor: colors.inbox.pageBg }]}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderWidth: isDark ? 0 : 1,
            borderColor: colors.cardBorder,
          },
          getPlatformCardShadow(isDark, 'sm'),
        ]}
      >
        {SKELETON_ROWS.map((i, idx) => (
          <View key={i}>
            <View style={styles.row}>
              <SkeletonCircle size={44} style={{ marginRight: 12 }} />
              <View style={styles.textColumn}>
                <View style={styles.topRow}>
                  <SkeletonText width={136} height={15} style={{ borderRadius: HOME_RADIUS.sm }} />
                  <SkeletonText width={44} height={12} style={{ borderRadius: 4 }} />
                </View>
                <SkeletonText
                  width="78%"
                  height={14}
                  style={{ marginTop: 6, borderRadius: 4 }}
                />
              </View>
            </View>
            {idx < SKELETON_ROWS.length - 1 && (
              <View
                style={[styles.insetDivider, { backgroundColor: colors.inbox.divider }]}
              />
            )}
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  card: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 62,
  },
  textColumn: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
  },
});
