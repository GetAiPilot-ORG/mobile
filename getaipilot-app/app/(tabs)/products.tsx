import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTheme, getColors } from '@/theme';
import { AppScreen } from '../../src/components/AppScreen';
import { AppTopBar } from '../../src/components/AppTopBar';
import { ProductBentoGrid } from '../../src/components/home/ProductBentoGrid';
import { ProductsSkeleton } from '../../src/components/skeletonScreen';
import { usePlatformSubscription } from '../../src/hooks/usePlatformSubscription';
import { supabase } from '../../src/lib/supabase';

export default function ProductsScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const { hasWhatsApp, hasTelegram, hasVoice, hasSocial, hasCRM, refresh } =
    usePlatformSubscription();
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  // Fetch real system product statuses
  const {
    data: systemProducts,
    isLoading,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: ['products-system-status'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('system_products')
        .select('*');
      if (error || !data) return [];
      return data;
    },
  });

  const getStatus = (key: string) => {
    const item = systemProducts?.find((p) => p.product_key === key);
    if (item?.maintenance_enabled) return 'maintenance';
    return item?.status || 'operational';
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    refresh();
    await refetchProducts();
    setIsRefreshing(false);
  };

  return (
    <AppScreen safeArea={false} backgroundColor={colors.background}>
      <AppTopBar title="Product Suite" showPlanBadge={true} />

      {isLoading && !systemProducts ? (
        <ProductsSkeleton />
      ) : (
        <ScrollView
          style={{ flex: 1, backgroundColor: colors.background }}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={isDark ? '#FFFFFF' : colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBlock}>
            <Text style={[styles.title, { color: colors.text }]}>
              Product Suite
            </Text>
          </View>

          <ProductBentoGrid
            isDark={isDark}
            onOpen={(route) => router.push(route as any)}
            activeSubscriptions={{
              whatsapp: hasWhatsApp,
              telegram: hasTelegram,
              voice: hasVoice,
              crm: hasCRM,
              social: hasSocial,
            }}
            statuses={{
              whatsapp: getStatus('whatsapp'),
              telegram: getStatus('telegram'),
              voice: getStatus('voice_ai'),
              social: getStatus('social'),
              crm: getStatus('crm'),
            }}
          />
        </ScrollView>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 140,
  },
  headerBlock: {
    marginBottom: 14,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
});
