import React, { createContext, useContext, useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { useTheme } from '@/theme';
import { ChatPlatform, ChatTheme, getChatTheme } from './chatThemes';

interface ChatThemeContextValue {
  theme: ChatTheme;
}

const ChatThemeContext = createContext<ChatThemeContextValue | null>(null);

interface ChatThemeProviderProps {
  platform: ChatPlatform;
  modeOverride?: 'light' | 'dark';
  children: React.ReactNode;
}

export const ChatThemeProvider: React.FC<ChatThemeProviderProps> = ({
  platform,
  modeOverride,
  children,
}) => {
  const { isDark: systemIsDark } = useTheme();
  const isDark = modeOverride ? modeOverride === 'dark' : systemIsDark;

  const value = useMemo<ChatThemeContextValue>(
    () => ({
      theme: getChatTheme(platform, isDark),
    }),
    [platform, isDark]
  );

  return (
    <ChatThemeContext.Provider value={value}>
      {children}
    </ChatThemeContext.Provider>
  );
};

export function useChatTheme(): ChatTheme {
  const ctx = useContext(ChatThemeContext);
  const { isDark } = useTheme();
  if (!ctx) {
    return getChatTheme('whatsapp', isDark);
  }
  return ctx.theme;
}

/**
 * Code-drawn SVG wallpaper pattern (doodle / softPattern / solid) scoped to the chat thread.
 */
export const ChatWallpaper: React.FC = React.memo(() => {
  const theme = useChatTheme();
  const { bg, pattern, patternColor, patternOpacity } = theme.wallpaper;
  const { width: screenW, height: screenH } = Dimensions.get('screen');

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: bg, overflow: 'hidden' },
      ]}
    >
      {pattern !== 'none' && patternOpacity > 0 ? (
        <Svg
          width={screenW}
          height={screenH}
          style={{ position: 'absolute', top: 0, left: 0 }}
        >
          <Defs>
            {pattern === 'doodle' ? (
              <Pattern
                id="waDoodle"
                width="48"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <Circle
                  cx="10"
                  cy="12"
                  r="4"
                  stroke={patternColor}
                  strokeWidth="1.2"
                  fill="none"
                  opacity={patternOpacity}
                />
                <Path
                  d="M28 8 L36 14 L28 20 Z"
                  stroke={patternColor}
                  strokeWidth="1.2"
                  fill="none"
                  opacity={patternOpacity}
                />
                <Path
                  d="M10 34 Q18 28 24 36"
                  stroke={patternColor}
                  strokeWidth="1.2"
                  fill="none"
                  opacity={patternOpacity}
                />
                <Circle
                  cx="38"
                  cy="36"
                  r="3"
                  fill={patternColor}
                  opacity={patternOpacity * 0.8}
                />
              </Pattern>
            ) : (
              <Pattern
                id="tgSoft"
                width="56"
                height="56"
                patternUnits="userSpaceOnUse"
              >
                <Path
                  d="M12 20 C16 10, 28 10, 32 20 C36 30, 46 30, 50 20"
                  stroke={patternColor}
                  strokeWidth="1.3"
                  fill="none"
                  opacity={patternOpacity}
                />
                <Circle
                  cx="16"
                  cy="42"
                  r="5"
                  stroke={patternColor}
                  strokeWidth="1.1"
                  fill="none"
                  opacity={patternOpacity}
                />
                <Circle
                  cx="42"
                  cy="42"
                  r="2.5"
                  fill={patternColor}
                  opacity={patternOpacity}
                />
              </Pattern>
            )}
          </Defs>
          <Rect
            width="100%"
            height="100%"
            fill={pattern === 'doodle' ? 'url(#waDoodle)' : 'url(#tgSoft)'}
          />
        </Svg>
      ) : null}
    </View>
  );
});
