import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Path, Stop, LinearGradient as SvgLinearGradient } from 'react-native-svg';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface AnimatedGiftBoxProps {
  /** Overall square/stage size in px (default 132) */
  size?: number;
  /** Whether to show the dark or light tuned aura colors */
  isDark?: boolean;
  /** Show extra floating lightning bolts and energy shockwave rings (default true) */
  showLightning?: boolean;
  /** Use calm minimal float animation without wobble, bounce, or intense glow */
  minimal?: boolean;
  /** Optional wrapper style */
  style?: ViewStyle;
}

/**
 * Animated 3D Gift Box with electric lightning strike bolts,
 * expanding shockwave ring, golden-violet radial glow, and specular sheen.
 */
export function AnimatedGiftBox({
  size = 132,
  isDark = false,
  showLightning = true,
  minimal = false,
  style,
}: AnimatedGiftBoxProps) {
  const reducedMotion = useReducedMotion();

  // Gift Box 3D Float, Tilt & Scale Pop
  const floatY = useRef(new Animated.Value(0)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const boxScale = useRef(new Animated.Value(1)).current;

  // Specular Light Sheen Sweep
  const shimmerX = useRef(new Animated.Value(-size)).current;

  // Ambient Aura & Shockwave Rings
  const auraPulse = useRef(new Animated.Value(0.45)).current;
  const shockwave1 = useRef(new Animated.Value(0)).current;
  const shockwave2 = useRef(new Animated.Value(0)).current;

  // Staggered Lightning Bolts (Left, Right, Top-Center Spark)
  const boltLeftOpacity = useRef(new Animated.Value(0)).current;
  const boltLeftScale = useRef(new Animated.Value(0.8)).current;
  const boltRightOpacity = useRef(new Animated.Value(0)).current;
  const boltRightScale = useRef(new Animated.Value(0.8)).current;
  const boltTopOpacity = useRef(new Animated.Value(0)).current;
  const sparkOpacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (reducedMotion) return;

    // 1. Gift Box Levitation (calm & subtle in minimal mode)
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: minimal ? -5 : -8,
          duration: minimal ? 2000 : 1650,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: minimal ? 0 : 2,
          duration: minimal ? 2000 : 1650,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    if (minimal) {
      floatLoop.start();
      return () => floatLoop.stop();
    }

    // 2. Gentle 3D Wobble
    const tiltLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(tilt, {
          toValue: 1,
          duration: 2100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(tilt, {
          toValue: -1,
          duration: 2100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    // 3. Energetic Heartbeat Pop synced to lightning charge
    const scaleLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(700),
        Animated.timing(boxScale, {
          toValue: 1.07,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(boxScale, {
          toValue: 0.98,
          duration: 180,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(boxScale, {
          toValue: 1.03,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(boxScale, {
          toValue: 1,
          duration: 860,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    // 4. Specular Light Sheen Sweep
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerX, {
          toValue: size * 1.15,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(shimmerX, {
          toValue: -size,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.delay(1100),
      ]),
    );

    // 5. Aura Glow Pulse
    const auraLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(auraPulse, {
          toValue: 0.95,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(auraPulse, {
          toValue: 0.4,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    // 6. Electric Shockwave Rings
    const createShockwave = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 1800,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );

    // 7. Double-flicker Lightning Strike Cycle
    const createLightningLoop = (
      opacityAnim: Animated.Value,
      scaleAnim: Animated.Value | null,
      initialDelay: number,
      restDelay: number,
    ) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(initialDelay),
          // Strike 1 flash
          Animated.parallel([
            Animated.timing(opacityAnim, {
              toValue: 1,
              duration: 75,
              useNativeDriver: true,
            }),
            ...(scaleAnim
              ? [
                  Animated.timing(scaleAnim, {
                    toValue: 1.12,
                    duration: 90,
                    useNativeDriver: true,
                  }),
                ]
              : []),
          ]),
          // Brief dip
          Animated.timing(opacityAnim, {
            toValue: 0.2,
            duration: 70,
            useNativeDriver: true,
          }),
          // Strike 2 re-flash
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 85,
            useNativeDriver: true,
          }),
          // Afterglow fade
          Animated.parallel([
            Animated.timing(opacityAnim, {
              toValue: 0,
              duration: 320,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            ...(scaleAnim
              ? [
                  Animated.timing(scaleAnim, {
                    toValue: 0.85,
                    duration: 320,
                    useNativeDriver: true,
                  }),
                ]
              : []),
          ]),
          Animated.delay(restDelay),
        ]),
      );

    const sparkLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkOpacity, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sparkOpacity, {
          toValue: 0.2,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const loops = [
      floatLoop,
      tiltLoop,
      scaleLoop,
      shimmerLoop,
      auraLoop,
      createShockwave(shockwave1, 0),
      createShockwave(shockwave2, 900),
      createLightningLoop(boltLeftOpacity, boltLeftScale, 150, 1250),
      createLightningLoop(boltRightOpacity, boltRightScale, 680, 1100),
      createLightningLoop(boltTopOpacity, null, 1180, 1450),
      sparkLoop,
    ];

    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [
    auraPulse,
    boltLeftOpacity,
    boltLeftScale,
    boltRightOpacity,
    boltRightScale,
    boltTopOpacity,
    boxScale,
    floatY,
    reducedMotion,
    shimmerX,
    shockwave1,
    shockwave2,
    size,
    sparkOpacity,
    tilt,
    minimal,
  ]);

  const activeShowLightning = showLightning && !minimal;

  const rotateDeg = tilt.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-3deg', '3deg'],
  });

  const stageSize = size * 1.38;

  return (
    <View
      style={[
        styles.stage,
        {
          width: stageSize,
          height: stageSize * 0.92,
        },
        style,
      ]}
    >
      {/* 1. Expanding Electric Shockwave Rings */}
      {activeShowLightning &&
        [shockwave1, shockwave2].map((wave, idx) => (
          <Animated.View
            key={`wave-${idx}`}
            pointerEvents="none"
            style={[
              styles.shockwaveRing,
              {
                width: size * 0.94,
                height: size * 0.94,
                borderRadius: (size * 0.94) / 2,
                borderColor:
                  idx === 0
                    ? isDark
                      ? '#C084FC'
                      : '#8B5CF6'
                    : '#FBBF24',
                opacity: wave.interpolate({
                  inputRange: [0, 0.35, 1],
                  outputRange: [0.65, 0.35, 0],
                }),
                transform: [
                  {
                    scale: wave.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.65, 1.48],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}

      {/* 2. Glowing Electric Back Aura */}
      {!minimal && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ambientAura,
            {
              width: size * 0.95,
              height: size * 0.85,
              borderRadius: size * 0.48,
              backgroundColor: isDark
                ? 'rgba(168, 85, 247, 0.34)'
                : 'rgba(245, 158, 11, 0.24)',
              shadowColor: isDark ? '#A855F7' : '#F59E0B',
              opacity: auraPulse,
              transform: [
                {
                  scale: auraPulse.interpolate({
                    inputRange: [0.4, 0.95],
                    outputRange: [0.9, 1.15],
                  }),
                },
              ],
            },
          ]}
        />
      )}

      {/* 3. Lightning Bolts Layer (Crackle & Strike around Box) */}
      {activeShowLightning && (
        <>
          {/* Left Golden-Violet Lightning Bolt */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.boltLeft,
              {
                left: size * 0.02,
                top: size * 0.08,
                opacity: boltLeftOpacity,
                transform: [{ scale: boltLeftScale }, { rotate: '-18deg' }],
              },
            ]}
          >
            <Svg width={size * 0.32} height={size * 0.42} viewBox="0 0 36 48">
              <Defs>
                <SvgLinearGradient id="boltGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#FEF08A" />
                  <Stop offset="55%" stopColor="#F59E0B" />
                  <Stop offset="100%" stopColor="#A855F7" />
                </SvgLinearGradient>
              </Defs>
              <Path
                d="M21 2 L7 23 L17 23 L12 45 L29 20 L19 20 Z"
                fill="url(#boltGold)"
                stroke="#FFFFFF"
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>

          {/* Right Electric Cyan-Gold Lightning Bolt */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.boltRight,
              {
                right: size * 0.02,
                top: size * 0.04,
                opacity: boltRightOpacity,
                transform: [{ scale: boltRightScale }, { rotate: '16deg' }],
              },
            ]}
          >
            <Svg width={size * 0.3} height={size * 0.4} viewBox="0 0 36 48">
              <Defs>
                <SvgLinearGradient id="boltCyanGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#67E8F9" />
                  <Stop offset="50%" stopColor="#FDE047" />
                  <Stop offset="100%" stopColor="#EC4899" />
                </SvgLinearGradient>
              </Defs>
              <Path
                d="M20 2 L6 23 L16 23 L11 45 L30 19 L19 19 Z"
                fill="url(#boltCyanGold)"
                stroke="#FFFFFF"
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>

          {/* Top Lightning Arc Strike */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.boltTop,
              {
                top: -size * 0.04,
                opacity: boltTopOpacity,
              },
            ]}
          >
            <Svg width={size * 0.5} height={size * 0.24} viewBox="0 0 60 28">
              <Path
                d="M8 22 L19 10 L26 16 L35 5 L42 14 L52 21"
                stroke="#FDE047"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <Path
                d="M8 22 L19 10 L26 16 L35 5 L42 14 L52 21"
                stroke="#FFFFFF"
                strokeWidth={1}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          </Animated.View>

          {/* Twinkling 4-Point Electric Star Sparks */}
          <Animated.View
            pointerEvents="none"
            style={[styles.sparkTopLeft, { left: size * 0.14, bottom: size * 0.16, opacity: sparkOpacity }]}
          >
            <Svg width={14} height={14} viewBox="0 0 24 24">
              <Path
                d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
                fill="#FBBF24"
              />
            </Svg>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[styles.sparkBottomRight, { right: size * 0.12, bottom: size * 0.14, opacity: sparkOpacity }]}
          >
            <Svg width={13} height={13} viewBox="0 0 24 24">
              <Path
                d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
                fill={isDark ? '#C084FC' : '#7C3AED'}
              />
            </Svg>
          </Animated.View>
        </>
      )}

      {/* 4. Animated 3D Gift Box + Diagonal Light Sheen Sweep */}
      <Animated.View
        style={[
          styles.giftWrapper,
          {
            width: size,
            height: size * 0.86,
            transform: [
              { translateY: floatY },
              { rotate: rotateDeg },
              { scale: boxScale },
            ],
          },
        ]}
      >
        <Image
          source={require('../../../assets/images/referral-gift-only.png')}
          style={styles.giftImage}
          resizeMode="contain"
        />

        {/* Soft Gradient Lightning Sheen Sweep across Gift Box */}
        {!minimal && (
          <View style={styles.shimmerClip} pointerEvents="none">
            <Animated.View
              style={[
                styles.shimmerBeamWrap,
                {
                  height: size * 1.4,
                  transform: [{ translateX: shimmerX }, { rotate: '28deg' }],
                },
              ]}
            >
              <LinearGradient
                colors={[
                  'transparent',
                  'rgba(255, 255, 255, 0.18)',
                  'rgba(254, 240, 138, 0.58)',
                  'rgba(255, 255, 255, 0.2)',
                  'transparent',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  shockwaveRing: {
    position: 'absolute',
    borderWidth: 1.6,
    zIndex: 1,
  },
  ambientAura: {
    position: 'absolute',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 28,
    elevation: 8,
    zIndex: 2,
  },
  boltLeft: {
    position: 'absolute',
    zIndex: 9,
  },
  boltRight: {
    position: 'absolute',
    zIndex: 9,
  },
  boltTop: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 9,
  },
  sparkTopLeft: {
    position: 'absolute',
    zIndex: 8,
  },
  sparkBottomRight: {
    position: 'absolute',
    zIndex: 8,
  },
  giftWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    zIndex: 5,
  },
  giftImage: {
    width: '100%',
    height: '100%',
  },
  shimmerClip: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shimmerBeamWrap: {
    width: 34,
  },
});
