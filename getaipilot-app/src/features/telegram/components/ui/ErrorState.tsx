import React from 'react';
import { EmptyState } from './EmptyState';

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  description = 'Could not load data. Please try again.',
  onRetry,
}) => (
  <EmptyState
    icon="alert-circle-outline"
    title={title}
    description={description}
    actionLabel="Retry"
    actionIcon="refresh"
    onAction={onRetry}
  />
);
