import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getColors, HOME_RADIUS, useTheme } from '@/theme';

export interface TemplateCardButton {
  text: string;
  type?: string;
  url?: string;
  phone_number?: string;
}

interface TemplateMessageCardProps {
  name?: string;
  headerText?: string;
  body?: string;
  footer?: string;
  buttons?: TemplateCardButton[];
  isOutbound?: boolean;
}

/**
 * Converts raw snake_case or "[Template: foo_bar]" keys into a clean human-readable title.
 */
export function humanizeTemplateName(raw?: string): string {
  if (!raw) return 'Approved template';
  const unwrapped = raw
    .replace(/^\[Template:\s*/i, '')
    .replace(/\]$/, '')
    .trim();
  if (!unwrapped) return 'Approved template';

  const spaced = unwrapped.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

/**
 * Structured template message card: never renders raw "[Template: name]" strings.
 */
export const TemplateMessageCard: React.FC<TemplateMessageCardProps> = ({
  name,
  headerText,
  body,
  footer,
  buttons,
  isOutbound = false,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const chat = colors.chat;
  const [expanded, setExpanded] = useState(false);

  const displayName = humanizeTemplateName(name);
  const cleanBody = body?.trim();
  const hasLongBody = Boolean(cleanBody && cleanBody.length > 110);

  const handleButtonPress = (btn: TemplateCardButton) => {
    if (btn.url) {
      Linking.openURL(btn.url).catch(() => {});
    } else if (btn.phone_number) {
      Linking.openURL(`tel:${btn.phone_number}`).catch(() => {});
    }
  };

  const titleColor = isOutbound ? chat.outgoingText : colors.textPrimary;
  const bodyColor = isOutbound ? chat.outgoingText : colors.textSecondary;
  const mutedColor = isOutbound ? chat.outgoingTimestamp : colors.textTertiary;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isOutbound
                ? 'rgba(255, 255, 255, 0.16)'
                : chat.templateTagBg,
            },
          ]}
        >
          <Ionicons
            name="document-text-outline"
            size={11}
            color={isOutbound ? chat.outgoingText : chat.templateTagText}
          />
          <Text
            style={[
              styles.tagText,
              {
                color: isOutbound ? chat.outgoingText : chat.templateTagText,
              },
            ]}
            maxFontSizeMultiplier={1.3}
          >
            Template
          </Text>
        </View>
      </View>

      <Text
        style={[styles.displayName, { color: titleColor }]}
        numberOfLines={2}
        maxFontSizeMultiplier={1.3}
      >
        {displayName}
      </Text>

      {headerText ? (
        <Text
          style={[styles.headerText, { color: titleColor }]}
          maxFontSizeMultiplier={1.3}
        >
          {headerText}
        </Text>
      ) : null}

      {cleanBody ? (
        <View style={styles.bodyWrap}>
          <Text
            style={[styles.bodyText, { color: bodyColor }]}
            numberOfLines={expanded ? undefined : 3}
            maxFontSizeMultiplier={1.3}
          >
            {cleanBody}
          </Text>
          {hasLongBody ? (
            <Pressable
              cssInterop={false}
              onPress={() => setExpanded((prev) => !prev)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={expanded ? 'Show less template text' : 'Show more template text'}
              style={styles.expandBtn}
            >
              <Text
                style={[
                  styles.expandText,
                  { color: isOutbound ? chat.outgoingSender : chat.accent },
                ]}
                maxFontSizeMultiplier={1.3}
              >
                {expanded ? 'Show less' : 'Show more'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {footer ? (
        <Text
          style={[styles.footerText, { color: mutedColor }]}
          maxFontSizeMultiplier={1.3}
        >
          {footer}
        </Text>
      ) : null}

      {buttons && buttons.length > 0 ? (
        <View style={styles.buttonsWrap}>
          {buttons.map((btn, idx) => (
            <Pressable
              key={`${btn.text}-${idx}`}
              cssInterop={false}
              onPress={() => handleButtonPress(btn)}
              accessibilityRole="button"
              accessibilityLabel={btn.text}
              style={({ pressed }) => [
                styles.templateBtn,
                {
                  backgroundColor: isOutbound
                    ? 'rgba(255, 255, 255, 0.14)'
                    : chat.templateButtonBg,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons
                name={
                  btn.url
                    ? 'open-outline'
                    : btn.phone_number
                      ? 'call-outline'
                      : 'return-up-back-outline'
                }
                size={13}
                color={isOutbound ? chat.outgoingText : chat.templateButtonText}
              />
              <Text
                style={[
                  styles.templateBtnText,
                  {
                    color: isOutbound
                      ? chat.outgoingText
                      : chat.templateButtonText,
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {btn.text}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: HOME_RADIUS.pill,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  displayName: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  headerText: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '600',
  },
  bodyWrap: {
    gap: 4,
  },
  bodyText: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '400',
  },
  expandBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  expandText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  footerText: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  buttonsWrap: {
    marginTop: 4,
    gap: 6,
  },
  templateBtn: {
    minHeight: 36,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  templateBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
