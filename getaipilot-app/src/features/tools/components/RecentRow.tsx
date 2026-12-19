import React from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { Lock } from 'lucide-react-native';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';
import { AppIcon } from '../../../components/AppIcon';
import { ChannelBadge, ChannelBadgeId } from '../../../components/ChannelBadge';
import { FeatureIcon } from '../../../components/FeatureIcon';
import { FeatureIconName } from '../../icons/featureIconManifest';
import { ToolBadgeVariant } from './Badge';

export interface RecentToolSummary {
  id: string;
  title: string;
  description: string;
  badge: ToolBadgeVariant;
  icon: React.ComponentProps<typeof HugeiconsIcon>['icon'];
  featureIcon?: FeatureIconName;
  channelBadge?: ChannelBadgeId;
  accentColor: string;
  isLocked?: boolean;
}

interface RecentRowProps {
  items: RecentToolSummary[];
  onPressItem: (id: string) => void;
}

/**
 * Compact horizontal row of up to 3 recently used tools,
 * shown only when the user has tool usage history.
 */
export const RecentRow: React.FC<RecentRowProps> = ({ items, onPressItem }) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <Text
        style={[styles.sectionTitle, { color: colors.tools.sectionTitle }]}
        maxFontSizeMultiplier={1.3}
        accessibilityRole="header"
      >
        Recently used
      </Text>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={items.slice(0, 3)}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Pressable
            cssInterop={false}
            onPress={() => onPressItem(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}, ${item.description}, ${item.badge}${
              item.isLocked ? ', locked, requires Pro plan' : ''
            }`}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: pressed
                  ? colors.tools.cardPressedBg
                  : colors.tools.cardBg,
                borderColor: colors.tools.cardBorder,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            {item.channelBadge ? (
              <ChannelBadge channel={item.channelBadge} size={40} />
            ) : item.featureIcon ? (
              <FeatureIcon name={item.featureIcon} size={40} />
            ) : (
              <AppIcon icon={item.icon} size={22} color={item.accentColor} />
            )}

            <View style={styles.textWrap}>
              <View style={styles.titleRow}>
                <Text
                  style={[styles.title, { color: colors.textPrimary }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  maxFontSizeMultiplier={1.3}
                >
                  {item.title}
                </Text>
                {item.isLocked && (
                  <Lock
                    size={12}
                    color={colors.textSecondary}
                    strokeWidth={2.2}
                    style={{ marginLeft: 4 }}
                  />
                )}
              </View>
              <Text
                style={[styles.subtitle, { color: colors.textSecondary }]}
                numberOfLines={1}
                ellipsizeMode="tail"
                maxFontSizeMultiplier={1.3}
              >
                {item.badge}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  listContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    minWidth: 176,
    maxWidth: 210,
    minHeight: 72,
    gap: 12,
  },
  textWrap: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
});
