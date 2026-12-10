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
import { ProductCard } from '../../src/components/ProductCard';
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

  const products = [
    {
      key: 'whatsapp',
      name: 'WhatsApp Hub',
      category: 'Messaging automation',
      description:
        'Broadcasts, customer triggers, and Meta Cloud API workflows.',
      logoImage: require('../../assets/images/products/whatsapp.webp'),
      themeColor: isDark ? '#4ADE80' : '#059669',
      gradStart: '#10B981',
      gradMid: '#047857',
      gradEnd: '#064E3B',
      ribbonAccent: '#34D399',
      accentBorder: isDark
        ? 'rgba(74, 222, 128, 0.22)'
        : 'rgba(16, 185, 129, 0.20)',
      isEnabled: hasWhatsApp,
      route: '/products/whatsapp',
    },
    {
      key: 'telegram',
      name: 'Telegram',
      category: 'Channel automation',
      description:
        'Forward messages, apply filters, and manage channel workflows.',
      logoImage: require('../../assets/images/products/telegram.webp'),
      themeColor: isDark ? '#38BDF8' : '#0284C7',
      gradStart: '#0EA5E9',
      gradMid: '#0369A1',
      gradEnd: '#0C4A6E',
      ribbonAccent: '#38BDF8',
      accentBorder: isDark
        ? 'rgba(56, 189, 248, 0.22)'
        : 'rgba(2, 132, 199, 0.20)',
      isEnabled: hasTelegram,
      route: '/products/telegram',
    },
    {
      key: 'voice_ai',
      name: 'Voice AI',
      category: 'AI calling',
      description:
        'Run conversational calls for leads, support, and bookings.',
      logoImage: require('../../assets/images/products/voice.webp'),
      themeColor: isDark ? '#C084FC' : '#5B21B6',
      gradStart: '#6D28D9',
      gradMid: '#4C1D95',
      gradEnd: '#2E1065',
      ribbonAccent: '#A855F7',
      accentBorder: isDark
        ? 'rgba(192, 132, 252, 0.22)'
        : 'rgba(109, 40, 217, 0.20)',
      isEnabled: hasVoice,
      route: '/products/voice',
    },
    {
      key: 'social',
      name: 'Social Pilot',
      category: 'Social publishing',
      description:
        'Schedule and publish content across your connected channels.',
      logoImage: require('../../assets/images/products/social.webp'),
      themeColor: isDark ? '#F472B6' : '#BE185D',
      gradStart: '#EC4899',
      gradMid: '#BE185D',
      gradEnd: '#831843',
      ribbonAccent: '#F472B6',
      accentBorder: isDark
        ? 'rgba(244, 114, 182, 0.22)'
        : 'rgba(219, 39, 119, 0.20)',
      isEnabled: hasSocial,
      route: '/products/social',
    },
    {
      key: 'crm',
      name: 'Smart CRM',
      category: 'Sales workspace',
      description:
        'Track leads, deals, pipeline stages, and client follow-ups.',
      logoImage: require('../../assets/images/products/crm.webp'),
      themeColor: isDark ? '#FBBF24' : '#B45309',
      gradStart: '#F59E0B',
      gradMid: '#D97706',
      gradEnd: '#78350F',
      ribbonAccent: '#FBBF24',
      accentBorder: isDark
        ? 'rgba(251, 191, 36, 0.22)'
        : 'rgba(217, 119, 6, 0.20)',
      isEnabled: hasCRM,
      route: '/products/crm',
    },
  ];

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

          {products.map((product) => (
            <ProductCard
              key={product.key}
              name={product.name}
              category={product.category}
              description={product.description}
              logoImage={product.logoImage}
              themeColor={product.themeColor}
              gradStart={product.gradStart}
              gradMid={product.gradMid}
              gradEnd={product.gradEnd}
              ribbonAccent={product.ribbonAccent}
              accentBorder={product.accentBorder}
              status={getStatus(product.key)}
              isEnabled={product.isEnabled}
              onPress={() => router.push(product.route as any)}
            />
          ))}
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
