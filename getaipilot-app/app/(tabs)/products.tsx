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
      gradStart: isDark ? '#062C1E' : '#F0FDF4',
      gradMid: isDark ? '#052217' : '#DCFCE7',
      gradEnd: isDark ? '#03150E' : '#BBF7D0',
      ribbonAccent: isDark ? '#22C55E' : '#16A34A',
      accentSoft: isDark ? 'rgba(34, 197, 94, 0.18)' : '#FFFFFF',
      accentBorder: isDark ? '#26262A' : '#000000',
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
      gradStart: isDark ? '#08263D' : '#F0F9FF',
      gradMid: isDark ? '#061D30' : '#E0F2FE',
      gradEnd: isDark ? '#04121F' : '#BAE6FD',
      ribbonAccent: isDark ? '#38BDF8' : '#0284C7',
      accentSoft: isDark ? 'rgba(56, 189, 248, 0.18)' : '#FFFFFF',
      accentBorder: isDark ? '#26262A' : '#000000',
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
      themeColor: isDark ? '#C084FC' : '#6D28D9',
      gradStart: isDark ? '#22153D' : '#F5F3FF',
      gradMid: isDark ? '#18102C' : '#EDE9FE',
      gradEnd: isDark ? '#100A1F' : '#DDD6FE',
      ribbonAccent: isDark ? '#A78BFA' : '#7C3AED',
      accentSoft: isDark ? 'rgba(167, 139, 250, 0.18)' : '#FFFFFF',
      accentBorder: isDark ? '#26262A' : '#000000',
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
      gradStart: isDark ? '#381327' : '#FDF2F8',
      gradMid: isDark ? '#290E1D' : '#FCE7F3',
      gradEnd: isDark ? '#1B0813' : '#FBCFE8',
      ribbonAccent: isDark ? '#F472B6' : '#DB2777',
      accentSoft: isDark ? 'rgba(244, 114, 182, 0.18)' : '#FFFFFF',
      accentBorder: isDark ? '#26262A' : '#000000',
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
      gradStart: isDark ? '#332206' : '#FFFBEB',
      gradMid: isDark ? '#261805' : '#FEF3C7',
      gradEnd: isDark ? '#191003' : '#FDE68A',
      ribbonAccent: isDark ? '#FBBF24' : '#D97706',
      accentSoft: isDark ? 'rgba(251, 191, 36, 0.18)' : '#FFFFFF',
      accentBorder: isDark ? '#26262A' : '#000000',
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
              accentSoft={product.accentSoft}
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
