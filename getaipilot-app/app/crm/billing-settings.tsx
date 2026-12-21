import React from 'react';
import { useRouter } from 'expo-router';
import { BillingSettingsScreen } from '../../src/features/crm/screens/BillingSettingsScreen';

export default function BillingSettingsPage() {
  const router = useRouter();
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/products/crm');
    }
  };
  return <BillingSettingsScreen onBack={handleBack} />;
}
