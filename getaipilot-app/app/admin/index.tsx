import React from 'react';
import { Redirect } from 'expo-router';

/**
 * Redirect /admin to /admin/sales-leads to prevent 404s when navigating to /admin root
 */
export default function AdminIndexRedirect() {
  return <Redirect href="/admin/sales-leads" />;
}
