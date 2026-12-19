import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ConversationScreen } from '../../src/features/inbox/screens/ConversationScreen';
import { InboxChannel } from '../../src/features/inbox/types';

export default function InboxConversationRoute() {
  const { id, channel } = useLocalSearchParams<{
    id: string;
    channel?: InboxChannel;
  }>();
  return <ConversationScreen conversationId={id} initialChannel={channel} />;
}
