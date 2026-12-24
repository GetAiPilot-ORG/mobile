import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../../core/store/authStore';
import { useInboxWebSocket } from '../../inbox/hooks/useInboxWebSocket';
import { BroadcastFilterParams, whatsappApi } from '../api/whatsapp.api';
import { PaginatedBroadcastsResponse } from '../types';

export const useWhatsAppBroadcasts = (params?: BroadcastFilterParams) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { isConnected: isWsConnected } = useInboxWebSocket();

  return useQuery<PaginatedBroadcastsResponse>({
    queryKey: ['whatsapp_broadcasts', params],
    queryFn: () => whatsappApi.getBroadcasts(params),
    enabled: isAuthenticated,
    staleTime: 1000 * 15,
    refetchInterval: (query) => {
      const list = query.state.data?.broadcasts || [];
      const hasActive = list.some((b) => {
        const st = String(b.status || '').toLowerCase();
        return st === 'queued' || st === 'sending' || st === 'processing';
      });
      if (hasActive) {
        return isWsConnected ? 3000 : 10000;
      }
      return isWsConnected ? false : 30000;
    },
  });
};

