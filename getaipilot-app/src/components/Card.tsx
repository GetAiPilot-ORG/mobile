import React, { ReactNode } from 'react';
import { View, ViewProps } from 'react-native';
import { useTheme, HOME_RADIUS } from '@/theme';

export type CardVariant = 'default' | 'elevated' | 'outlined';

export interface CardProps extends ViewProps {
  children: ReactNode;
  variant?: CardVariant;
  padding?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  padding = 'lg',
  className = '',
  style,
  ...props
}) => {
  const { colors } = useTheme();

  const paddingMap = {
    none: 'p-0',
    xs: 'p-1',
    sm: 'p-2',
    md: 'p-3',
    lg: 'p-4',
    xl: 'p-6',
  };

  const surfaceStyle = {
    backgroundColor: variant === 'outlined' ? 'transparent' : colors.card,
    borderRadius: HOME_RADIUS.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...(variant === 'elevated' ? {

    } : {}),
  };

  return (
    <View
      className={`${paddingMap[padding]} ${className}`}
      style={[surfaceStyle, style]}
      {...props}
    >
      {children}
    </View>
  );
};
