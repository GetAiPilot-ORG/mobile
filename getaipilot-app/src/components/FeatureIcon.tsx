import React, { useMemo } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import {
  FEATURE_ICON_MANIFEST,
  FeatureIconName,
} from '../features/icons/featureIconManifest';
import { AppIcon } from './AppIcon';

export interface FeatureIconProps {
  name: FeatureIconName;
  size?: number;
}

/**
 * Tier 1 Feature Icon: glossy 3D illustrated asset (44–56px) sitting directly
 * on the card with a gentle drop shadow and NO tile, border, or glow.
 * Falls back cleanly to Tier 2 AppIcon when a 3D asset is not yet added.
 */
export const FeatureIcon: React.FC<FeatureIconProps> = ({
  name,
  size = 48,
}) => {
  const { isDark } = useTheme();
  const spec = FEATURE_ICON_MANIFEST[name];

  const asset = useMemo(
    () => (isDark ? spec?.darkAsset ?? spec?.lightAsset : spec?.lightAsset),
    [isDark, spec]
  );

  if (!asset) {
    return (
      <View
        style={[
          styles.fallbackWrap,
          { width: size, height: size },
        ]}
      >
        <AppIcon
          name={spec?.fallbackIcon || 'activity'}
          size={Math.round(size * 0.56)}
          tone={spec?.fallbackTone || 'active'}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.shadowWrap,
        {
          width: size,
          height: size,
          ...(Platform.OS === 'ios'
            ? {
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: isDark ? 0.35 : 0.12,
                shadowRadius: 8,
              }
            : {}),
        },
      ]}
    >
      <Image
        source={asset}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  shadowWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  fallbackWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
