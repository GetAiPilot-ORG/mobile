import { useProductPalette } from "@/components/ProductUI";
import { Ionicons } from '@expo/vector-icons';
import React,{ useState } from 'react';
import { Pressable,ScrollView,Text,View } from 'react-native';
import {
ActivitySubTab,
InstapilotConversation,
SystemProductStatus,
SystemSettings,
YoutubeChannelAccount,
} from '../types';
import { ActivityAutoDMSubTab } from './activity/ActivityAutoDMSubTab';
import { ActivityInstapilotSubTab } from './activity/ActivityInstapilotSubTab';
import { ActivityQueueSubTab } from './activity/ActivityQueueSubTab';
import { ActivityYouTubeSubTab } from './activity/ActivityYouTubeSubTab';
import { HOME_RADIUS } from '@/theme';

export interface SocialActivityTabProps {
  queueLoading: boolean;
  queueList: any[];
  connectedAccounts: any[];
  onOpenCreateModal: () => void;
  onSelectPost: (post: any) => void;
  onCancelPost: (postId: string) => Promise<void>;
  onRetryPost?: (postId: string) => Promise<void>;
  entitlementsData?: any;
  instapilotConversations?: InstapilotConversation[];
  instapilotLoading?: boolean;
  isSyncingInstapilot?: boolean;
  onSyncInstapilot?: () => Promise<void>;
  onSelectInstapilotConv?: (conv: InstapilotConversation) => void;
  systemSettings?: SystemSettings[];
  systemProduct?: SystemProductStatus[];
  youtubeAccounts?: YoutubeChannelAccount[];
  youtubeAccountsLoading?: boolean;
  onRefreshYoutubeAccounts?: () => Promise<any>;
}

export const SocialActivityTab: React.FC<SocialActivityTabProps> = ({
  queueLoading,
  queueList,
  connectedAccounts,
  onOpenCreateModal,
  onSelectPost,
  onCancelPost,
  onRetryPost,
  entitlementsData,
  instapilotConversations = [],
  instapilotLoading = false,
  isSyncingInstapilot = false,
  onSyncInstapilot,
  onSelectInstapilotConv,
  systemSettings = [],
  systemProduct = [],
  youtubeAccounts = [],
  youtubeAccountsLoading = false,
  onRefreshYoutubeAccounts,
}) => {
  const colors = useProductPalette();
  const [activeSubTab, setActiveSubTab] = useState<ActivitySubTab>('queue');

  return (
    <View style={{ gap: 10 }}>
      {/* Compact Header Row */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <Text
          style={{
            color: colors.text,
            fontSize: 20,
            fontWeight: '800',
            letterSpacing: -0.4,
          }}
        >
          Your publishing
        </Text>
        <Pressable
          cssInterop={false}
          onPress={onOpenCreateModal}
          accessibilityRole="button"
          accessibilityLabel="Create a post"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            backgroundColor: colors.buttonPrimary,
            paddingHorizontal: 12,
            height: 32,
            borderRadius: 999,
            opacity: pressed ? 0.82 : 1,
          })}
        >
          <Ionicons name="add" size={16} color={colors.buttonPrimaryForeground} />
          <Text
            style={{
              color: colors.buttonPrimaryForeground,
              fontSize: 12.5,
              fontWeight: '600',
            }}
          >
            Create post
          </Text>
        </Pressable>
      </View>

      {/* Segmented Sub-Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          padding: 3,
          borderRadius: 12,
          backgroundColor: colors.isDark ? '#1C1A25' : '#F3F1FA',
        }}
      >
        {(
          [
            { key: 'queue', title: 'Queue' },
            { key: 'instapilot', title: 'Instagram' },
            { key: 'youtube', title: 'YouTube' },
            { key: 'autodm', title: 'Auto replies' },
          ] as const
        ).map((tab) => {
          const active = activeSubTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              cssInterop={false}
              onPress={() => setActiveSubTab(tab.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => ({
                height: 29,
                paddingHorizontal: 13,
                borderRadius: 9,
                justifyContent: 'center',
                backgroundColor: active
                  ? colors.isDark
                    ? '#2C283A'
                    : '#FFFFFF'
                  : 'transparent',
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Text
                style={{
                  color: active ? colors.text : colors.textSecondary,
                  fontSize: 12,
                  fontWeight: active ? '700' : '500',
                }}
              >
                {tab.title}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {activeSubTab === 'queue' && (
        <ActivityQueueSubTab
          queueLoading={queueLoading}
          queueList={queueList}
          entitlementsData={entitlementsData}
          onSelectPost={onSelectPost}
          onCancelPost={onCancelPost}
          onRetryPost={onRetryPost}
        />
      )}

      {activeSubTab === 'instapilot' && (
        <ActivityInstapilotSubTab
          connectedAccounts={connectedAccounts}
          instapilotConversations={instapilotConversations}
          instapilotLoading={instapilotLoading}
          isSyncingInstapilot={isSyncingInstapilot}
          onSyncInstapilot={onSyncInstapilot}
          onSelectInstapilotConv={onSelectInstapilotConv}
        />
      )}

      {activeSubTab === 'youtube' && (
        <ActivityYouTubeSubTab
          youtubeAccounts={youtubeAccounts}
          youtubeAccountsLoading={youtubeAccountsLoading}
          onRefreshYoutubeAccounts={onRefreshYoutubeAccounts}
          connectedAccounts={connectedAccounts}
          queueList={queueList}
          systemSettings={systemSettings}
          systemProduct={systemProduct}
        />
      )}

      {activeSubTab === 'autodm' && (
        <ActivityAutoDMSubTab
          connectedAccounts={connectedAccounts}
          entitlementsData={entitlementsData}
        />
      )}
    </View>
  );
};
