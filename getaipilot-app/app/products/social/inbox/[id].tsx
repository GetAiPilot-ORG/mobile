import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { SocialConversationScreen } from '../../../../src/features/social/screens/SocialConversationScreen';

export default function SocialInboxConversationRoute() {
  const {
    id,
    platform,
    accountId,
    accountName,
    commentId,
    replyRecipientId,
    postId,
    authorName,
    authorHandle,
    avatarUrl,
  } = useLocalSearchParams<{
    id: string;
    platform?: string;
    accountId?: string;
    accountName?: string;
    commentId?: string;
    replyRecipientId?: string;
    postId?: string;
    authorName?: string;
    authorHandle?: string;
    avatarUrl?: string;
  }>();

  return (
    <SocialConversationScreen
      conversationId={id || ''}
      initialPlatform={platform}
      initialAccountId={accountId}
      initialAccountName={accountName}
      initialCommentId={commentId}
      initialReplyRecipientId={replyRecipientId}
      initialPostId={postId}
      initialAuthorName={authorName}
      initialAuthorHandle={authorHandle}
      initialAvatarUrl={avatarUrl}
    />
  );
}
