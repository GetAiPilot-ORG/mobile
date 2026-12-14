import React from 'react';
import { Text, StyleProp, TextStyle } from 'react-native';

/**
 * Converts a 6-digit hex color (e.g. "#7C3AED") to an rgba() string with the given opacity.
 */
export function hexWithAlpha(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) {
    return hex;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) {
    return hex;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Renders text with case-insensitive query matches highlighted.
 */
export function renderMatchedText(
  text: string,
  query: string,
  baseStyle: StyleProp<TextStyle>,
  highlightStyle: StyleProp<TextStyle>,
  numberOfLines: number
): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) {
    return React.createElement(
      Text,
      {
        style: baseStyle,
        numberOfLines,
        ellipsizeMode: 'tail',
        maxFontSizeMultiplier: 1.3,
      },
      text
    );
  }

  const escaped = trimmed.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return React.createElement(
    Text,
    {
      style: baseStyle,
      numberOfLines,
      ellipsizeMode: 'tail',
      maxFontSizeMultiplier: 1.3,
    },
    ...parts.map((part, idx) =>
      part.toLowerCase() === trimmed.toLowerCase()
        ? React.createElement(Text, { key: idx, style: highlightStyle }, part)
        : part
    )
  );
}
