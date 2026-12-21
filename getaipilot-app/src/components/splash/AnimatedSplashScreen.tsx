import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/theme';

export interface Props {
  minDurationMs?: number;
  onAnimationComplete?: () => void;
}

export type AnimatedSplashScreenProps = Props;

const brandLogo = require('../../../assets/images/logobag.png');

export function AnimatedSplashScreen({ minDurationMs = 1500, onAnimationComplete }: Props) {
  const { isDark } = useTheme();
  const complete = useRef(onAnimationComplete);
  useEffect(() => {
    complete.current = onAnimationComplete;
  }, [onAnimationComplete]);

  useEffect(() => {
    const timer = setTimeout(() => {
      complete.current?.();
    }, minDurationMs);

    return () => clearTimeout(timer);
  }, [minDurationMs]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#08070E' : '#FCFDFE' },
      ]}
    >
      {/* Subtle ultra-light pastel (or deep dark) gradient (full screen) */}
      <LinearGradient
        colors={
          isDark
            ? ['#17102B', '#0E0B19', '#08070E', '#08131D', '#0A1A26']
            : ['#EFE7FF', '#F8F5FF', '#FCFDFE', '#EFF9FF', '#E2F5FF']
        }
        locations={[0, 0.22, 0.5, 0.78, 1]}
        start={{ x: 0.95, y: 0.02 }}
        end={{ x: 0.05, y: 0.98 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Whisper-light top-right lavender tint */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(139, 92, 246, 0.16)', 'rgba(139, 92, 246, 0.05)', 'rgba(8, 7, 14, 0)']
            : ['rgba(182, 148, 255, 0.18)', 'rgba(220, 204, 255, 0.06)', 'rgba(252, 253, 254, 0)']
        }
        start={{ x: 1, y: 0 }}
        end={{ x: 0.35, y: 0.6 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Whisper-light bottom-left icy cyan tint */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(56, 189, 248, 0.14)', 'rgba(56, 189, 248, 0.04)', 'rgba(8, 7, 14, 0)']
            : ['rgba(138, 222, 255, 0.2)', 'rgba(196, 238, 255, 0.07)', 'rgba(252, 253, 254, 0)']
        }
        start={{ x: 0, y: 1 }}
        end={{ x: 0.65, y: 0.42 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Center Minimal Static Lockup: Logo + "WELCOME TO / GetAiPilot" */}
      <View style={styles.brandRow}>
        <Image
          source={brandLogo}
          style={styles.logoImage}
          contentFit="contain"
          transition={0}
        />

        <View style={styles.textColumn}>
          <Text
            style={[
              styles.welcomeLabel,
              { color: isDark ? 'rgba(255, 255, 255, 0.72)' : '#201F30' },
            ]}
          >
            WELCOME TO
          </Text>
          <Text
            style={[
              styles.brandName,
              { color: isDark ? '#FFFFFF' : '#0D101B' },
            ]}
          >
            GetAiPilot
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#FCFDFE',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    paddingHorizontal: 24,
  },
  logoImage: {
    width: 52,
    height: 52,
    backgroundColor: 'transparent',
  },
  textColumn: {
    justifyContent: 'center',
  },
  welcomeLabel: {
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '600',
    letterSpacing: 1.5,
    color: '#201F30',
    textTransform: 'uppercase',
    marginBottom: 1,
    includeFontPadding: false,
  },
  brandName: {
    fontSize: 31,
    lineHeight: 35,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: '#0D101B',
    includeFontPadding: false,
  },
});
