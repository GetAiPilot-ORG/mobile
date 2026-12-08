import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/theme';

export interface Props {
  minDurationMs?: number;
  onAnimationComplete?: () => void;
}

export type AnimatedSplashScreenProps = Props;

const brandLogo = require('../../../assets/images/icon.webp');

export function AnimatedSplashScreen({ minDurationMs = 1100, onAnimationComplete }: Props) {
  const { isDark } = useTheme();

  const [opacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.84));
  const [floatY] = useState(() => new Animated.Value(0));
  const [orbitSpin] = useState(() => new Animated.Value(0));
  const [haloScale] = useState(() => new Animated.Value(0.92));
  const [haloOpacity] = useState(() => new Animated.Value(0.45));
  const [shimmerX] = useState(() => new Animated.Value(-140));
  const [progressX] = useState(() => new Animated.Value(-70));
  const [textTranslateY] = useState(() => new Animated.Value(10));

  const complete = useRef(onAnimationComplete);
  useEffect(() => {
    complete.current = onAnimationComplete;
  }, [onAnimationComplete]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const loops: Animated.CompositeAnimation[] = [];

    const start = (reduced: boolean) => {
      if (cancelled) return;

      if (reduced) {
        opacity.setValue(1);
        logoScale.setValue(1);
        textTranslateY.setValue(0);
        timer = setTimeout(() => {
          if (!cancelled) complete.current?.();
        }, 0);
        return;
      }

      // 1. Crisp entrance
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 60,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();

      // 2. Smooth 360° orbital arc rotation
      const spinLoop = Animated.loop(
        Animated.timing(orbitSpin, {
          toValue: 1,
          duration: 2800,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );

      // 3. Breathing halo pulse
      const haloLoop = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(haloScale, {
              toValue: 1.24,
              duration: 1500,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(haloOpacity, {
              toValue: 0,
              duration: 1500,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(haloScale, { toValue: 0.92, duration: 0, useNativeDriver: true }),
            Animated.timing(haloOpacity, { toValue: 0.45, duration: 0, useNativeDriver: true }),
          ]),
        ])
      );

      // 4. Subtle levitation
      const floatLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(floatY, {
            toValue: -4,
            duration: 1400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(floatY, {
            toValue: 4,
            duration: 1400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );

      // 5. Glass tile diagonal shimmer sweep
      const shimmerLoop = Animated.loop(
        Animated.sequence([
          Animated.delay(400),
          Animated.timing(shimmerX, {
            toValue: 160,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(shimmerX, { toValue: -140, duration: 0, useNativeDriver: true }),
          Animated.delay(900),
        ])
      );

      // 6. Sleek luminous progress beam
      const progressLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(progressX, {
            toValue: 140,
            duration: 1150,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(progressX, { toValue: -70, duration: 0, useNativeDriver: true }),
        ])
      );

      loops.push(spinLoop, haloLoop, floatLoop, shimmerLoop, progressLoop);
      loops.forEach((l) => l.start());

      timer = setTimeout(() => {
        if (!cancelled) complete.current?.();
      }, minDurationMs);
    };

    AccessibilityInfo.isReduceMotionEnabled()
      .then(start)
      .catch(() => start(false));

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      loops.forEach((l) => l.stop());
      opacity.stopAnimation();
      logoScale.stopAnimation();
      floatY.stopAnimation();
      orbitSpin.stopAnimation();
      haloScale.stopAnimation();
      haloOpacity.stopAnimation();
      shimmerX.stopAnimation();
      progressX.stopAnimation();
      textTranslateY.stopAnimation();
    };
  }, [
    minDurationMs,
    opacity,
    logoScale,
    floatY,
    orbitSpin,
    haloScale,
    haloOpacity,
    shimmerX,
    progressX,
    textTranslateY,
  ]);

  const spinDeg = orbitSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#08070E' : '#F7F6FC' }]}>
      {/* Atmospheric multi-tone backdrop */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(124, 58, 237, 0.18)', 'rgba(8, 7, 14, 0)', 'rgba(56, 189, 248, 0.1)']
            : ['rgba(124, 58, 237, 0.09)', 'rgba(247, 246, 252, 0)', 'rgba(14, 165, 233, 0.08)']
        }
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient top-right & bottom-left glow orbs */}
      <View
        style={[
          styles.ambientOrbTop,
          { backgroundColor: isDark ? 'rgba(139, 92, 246, 0.12)' : 'rgba(139, 92, 246, 0.08)' },
        ]}
      />
      <View
        style={[
          styles.ambientOrbBottom,
          { backgroundColor: isDark ? 'rgba(56, 189, 248, 0.09)' : 'rgba(56, 189, 248, 0.07)' },
        ]}
      />

      {/* Center Stage */}
      <View style={styles.logoStage}>
        {/* Breathing Halo */}
        <Animated.View
          style={[
            styles.haloRing,
            {
              borderColor: isDark ? 'rgba(167, 139, 250, 0.5)' : 'rgba(124, 58, 237, 0.35)',
              opacity: haloOpacity,
              transform: [{ scale: haloScale }],
            },
          ]}
        />

        {/* Rotating Orbital Arc */}
        <Animated.View
          style={[
            styles.orbitArc,
            {
              borderTopColor: isDark ? '#A78BFA' : '#7C3AED',
              borderRightColor: isDark ? 'rgba(56, 189, 248, 0.6)' : 'rgba(14, 165, 233, 0.5)',
              borderBottomColor: 'transparent',
              borderLeftColor: 'transparent',
              opacity,
              transform: [{ rotate: spinDeg }],
            },
          ]}
        />

        {/* Glassmorphic Icon Tile with Shimmer */}
        <Animated.View
          style={{
            opacity,
            transform: [{ scale: logoScale }, { translateY: floatY }],
          }}
        >
          <View
            style={[
              styles.glassTile,
              {
                borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(124, 58, 237, 0.18)',
                shadowColor: isDark ? '#7C3AED' : '#6D28D9',
              },
            ]}
          >
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(255, 255, 255, 0.12)', 'rgba(124, 58, 237, 0.16)']
                  : ['rgba(255, 255, 255, 0.95)', 'rgba(237, 233, 254, 0.85)']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Diagonal Shimmer Sweep */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.shimmerBeam,
                {
                  transform: [{ translateX: shimmerX }, { rotate: '25deg' }],
                },
              ]}
            >
              <LinearGradient
                colors={['transparent', 'rgba(255,255,255,0.28)', 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <Image
              source={brandLogo}
              style={{ width: 68, height: 68, backgroundColor: 'transparent' }}
              contentFit="contain"
              transition={200}
            />
          </View>
        </Animated.View>
      </View>

      {/* Brand Wordmark + Progress Pill */}
      <Animated.View
        style={{
          opacity,
          transform: [{ translateY: textTranslateY }],
          alignItems: 'center',
          gap: 6,
        }}
      >
        <Text
          style={{
            fontSize: 29,
            fontWeight: '800',
            color: isDark ? '#FFFFFF' : '#141122',
            letterSpacing: -0.8,
          }}
        >
          GetAiPilot
        </Text>
        <Text
          style={{
            fontSize: 11,
            fontWeight: '700',
            letterSpacing: 2.2,
            color: isDark ? '#A78BFA' : '#7C3AED',
            textTransform: 'uppercase',
          }}
        >
          AI AUTOMATION SUITE
        </Text>
      </Animated.View>

      {/* Sleek Luminous Shimmer Progress Track */}
      <Animated.View style={{ opacity, alignItems: 'center', gap: 10, marginTop: 6 }}>
        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(124, 58, 237, 0.12)',
            },
          ]}
        >
          <Animated.View
            style={[
              styles.progressBeam,
              { transform: [{ translateX: progressX }] },
            ]}
          >
            <LinearGradient
              colors={['transparent', isDark ? '#A78BFA' : '#7C3AED', isDark ? '#38BDF8' : '#0EA5E9', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>

        <Text
          style={{
            fontSize: 12,
            color: isDark ? '#8E88A6' : '#6B7280',
            fontWeight: '500',
          }}
        >
          Initializing workspace…
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
    overflow: 'hidden',
  },
  ambientOrbTop: {
    position: 'absolute',
    top: -120,
    right: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  ambientOrbBottom: {
    position: 'absolute',
    bottom: -120,
    left: -90,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  logoStage: {
    width: 156,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloRing: {
    position: 'absolute',
    width: 126,
    height: 126,
    borderRadius: 63,
    borderWidth: 1,
  },
  orbitArc: {
    position: 'absolute',
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 2,
  },
  glassTile: {
    width: 98,
    height: 98,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 22,
    elevation: 8,
  },
  shimmerBeam: {
    position: 'absolute',
    top: -30,
    bottom: -30,
    width: 44,
  },
  progressTrack: {
    width: 140,
    height: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressBeam: {
    width: 70,
    height: '100%',
  },
});
