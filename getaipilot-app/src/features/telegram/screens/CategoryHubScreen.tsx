import React, { useState } from 'react';
import { Text, View } from 'react-native';
import * as Haptics from '@/utils/haptics';
import {
  ProductHeading,
  ProductRow,
  ProductSection,
  useProductPalette,
} from '@/components/ProductUI';
import { usePlatformSubscription } from '@/hooks/usePlatformSubscription';
import { FeaturePlanModal } from '@/components/FeaturePlanModal';
import {
  CATEGORY_HUB_META,
  TELEGRAM_FEATURES,
  TelegramCategory,
  TelegramFeatureRoute,
} from '../config/telegramFeatures';

interface CategoryHubScreenProps {
  category: TelegramCategory;
  onSelectFeature: (route: TelegramFeatureRoute) => void;
}

export const CategoryHubScreen: React.FC<CategoryHubScreenProps> = ({
  category,
  onSelectFeature,
}) => {
  const colors = useProductPalette();
  const { hasTelegram } = usePlatformSubscription();
  const [lockedModal, setLockedModal] = useState<{
    visible: boolean;
    title: string;
  } | null>(null);

  const meta = CATEGORY_HUB_META[category];
  const features = TELEGRAM_FEATURES.filter((f) => f.category === category);

  return (
    <View>
      <ProductHeading title={meta.title} />
      <Text
        style={{
          fontSize: 14,
          lineHeight: 20,
          color: colors.textSecondary,
          marginTop: -12,
          marginBottom: 22,
        }}
        maxFontSizeMultiplier={1.3}
      >
        {meta.subtitle}
      </Text>

      <ProductSection title="Features">
        {features.map((feature) => {
          const isLocked = !hasTelegram;
          return (
            <ProductRow
              key={feature.id}
              title={feature.title}
              detail={feature.description}
              icon={feature.icon}
              tone={feature.tone}
              isLocked={isLocked}
              onPress={() => {
                if (isLocked) {
                  Haptics.impactAsync(
                    Haptics.ImpactFeedbackStyle.Light
                  ).catch(() => {});
                  setLockedModal({ visible: true, title: feature.title });
                  return;
                }
                onSelectFeature(feature.route);
              }}
            />
          );
        })}
      </ProductSection>

      <FeaturePlanModal
        visible={Boolean(lockedModal?.visible)}
        onClose={() => setLockedModal(null)}
        featureName={lockedModal?.title || meta.title}
        category="telegram"
      />
    </View>
  );
};
