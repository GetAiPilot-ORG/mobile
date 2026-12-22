import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Skeleton, SkeletonCard, SkeletonCircle, SkeletonRow, SkeletonText } from "../Skeleton";
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

export function SocialScreenSkeleton() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={{ paddingBottom: 100, backgroundColor: colors.background }}>
      {/* Hero Banner Skeleton */}
      <SkeletonCard style={{ borderRadius: 16, padding: 18, marginBottom: 16, gap: 10 }}>
        <SkeletonText width={220} height={24} />
        <Skeleton width={136} height={40} borderRadius={10} style={{ marginTop: 4 }} />
      </SkeletonCard>

      {/* Section 1: Your channels (compact horizontal cards) */}
      <SkeletonRow style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <SkeletonText width={110} height={16} />
        <SkeletonText width={50} height={13} />
      </SkeletonRow>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
        {[1, 2].map((i) => (
          <SkeletonCard
            key={i}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              borderRadius: 14,
              paddingHorizontal: 12,
              paddingVertical: 11,
              marginBottom: 0,
              gap: 10,
            }}
          >
            <SkeletonCircle size={36} />
            <View style={{ flex: 1, gap: 5 }}>
              <SkeletonText width="80%" height={13} />
              <SkeletonText width="55%" height={10} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      {/* Section 2: At a glance (inline pill + 3 compact stat tiles) */}
      <SkeletonRow style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <SkeletonText width={95} height={16} />
        <Skeleton width={112} height={28} borderRadius={999} />
      </SkeletonRow>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
        {[1, 2, 3].map((i) => (
          <SkeletonCard
            key={i}
            style={{
              flex: 1,
              borderRadius: 14,
              paddingVertical: 11,
              paddingHorizontal: 10,
              marginBottom: 0,
              gap: 8,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <SkeletonText width={46} height={11} />
              <Skeleton width={22} height={22} borderRadius={7} />
            </View>
            <SkeletonText width={36} height={20} />
          </SkeletonCard>
        ))}
      </View>

      {/* Section 3: Your next post (unified card) */}
      <SkeletonRow style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <SkeletonText width={115} height={16} />
        <SkeletonText width={48} height={13} />
      </SkeletonRow>
      <SkeletonCard style={{ borderRadius: 14, padding: 0, marginBottom: 16, overflow: "hidden" }}>
        {[1, 2].map((i) => (
          <View
            key={i}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 12,
              paddingVertical: 11,
              borderTopWidth: i > 1 ? 1 : 0,
              borderTopColor: colors.cardBorder,
            }}
          >
            <Skeleton width={34} height={34} borderRadius={10} />
            <View style={{ flex: 1, gap: 5 }}>
              <SkeletonText width="72%" height={13} />
              <SkeletonText width="48%" height={10} />
            </View>
            <Skeleton width={48} height={20} borderRadius={8} />
          </View>
        ))}
      </SkeletonCard>

      {/* Section 4: Keep creating (3 uniform compact tiles) */}
      <SkeletonText width={105} height={16} style={{ marginBottom: 8 }} />
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
        {[1, 2, 3].map((i) => (
          <SkeletonCard
            key={i}
            style={{
              flex: 1,
              borderRadius: 14,
              paddingVertical: 11,
              paddingHorizontal: 10,
              marginBottom: 0,
              gap: 8,
            }}
          >
            <Skeleton width={28} height={28} borderRadius={8} />
            <View style={{ gap: 4 }}>
              <SkeletonText width="82%" height={12} />
              <SkeletonText width="55%" height={10} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      {/* Section 5: Recent activity (unified card) */}
      <SkeletonRow style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <SkeletonText width={115} height={16} />
        <SkeletonText width={44} height={13} />
      </SkeletonRow>
      <SkeletonCard style={{ borderRadius: 14, padding: 0, marginBottom: 16, overflow: "hidden" }}>
        {[1, 2].map((i) => (
          <View
            key={i}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 12,
              paddingVertical: 11,
              borderTopWidth: i > 1 ? 1 : 0,
              borderTopColor: colors.cardBorder,
            }}
          >
            <Skeleton width={40} height={40} borderRadius={10} />
            <View style={{ flex: 1, gap: 5 }}>
              <SkeletonText width="74%" height={13} />
              <SkeletonText width="44%" height={10} />
            </View>
            <Skeleton width={56} height={20} borderRadius={8} />
          </View>
        ))}
      </SkeletonCard>

      {/* Section 6: Compact Workspace / Plan Card */}
      <SkeletonCard
        style={{
          borderRadius: 14,
          padding: 14,
          marginBottom: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ gap: 5 }}>
          <SkeletonText width={130} height={15} />
          <SkeletonText width={160} height={11} />
        </View>
        <Skeleton width={82} height={34} borderRadius={10} />
      </SkeletonCard>
    </View>
  );
}

export function SocialPostsSkeleton() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 100 }}>
      {[1, 2, 3].map((i) => (
        <SkeletonCard key={i} style={{ marginBottom: 16, padding: 14 }}>
          {/* Post Author */}
          <SkeletonRow style={{ justifyContent: "space-between", marginBottom: 12 }}>
            <SkeletonRow>
              <SkeletonCircle size={38} style={{ marginRight: 10 }} />
              <View>
                <SkeletonText width={110} height={14} style={styles.mb4} />
                <SkeletonText width={70} height={11} />
              </View>
            </SkeletonRow>
            <Skeleton width={24} height={24} borderRadius={12} />
          </SkeletonRow>

          {/* Post Text */}
          <SkeletonText width="95%" height={13} style={styles.mb4} />
          <SkeletonText width="80%" height={13} style={styles.mb12} />

          {/* Media placeholder */}
          <Skeleton width="100%" height={160} borderRadius={12} style={{ marginBottom: 12 }} />

          {/* Action pills / metrics */}
          <SkeletonRow style={{ justifyContent: "space-between" }}>
            <Skeleton width={60} height={20} borderRadius={10} />
            <Skeleton width={60} height={20} borderRadius={10} />
            <Skeleton width={60} height={20} borderRadius={10} />
          </SkeletonRow>
        </SkeletonCard>
      ))}
    </View>
  );
}

export function SocialTrendsSkeleton() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 100 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <SkeletonCard key={i} style={{ marginBottom: 10 }}>
          <SkeletonRow style={{ justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <SkeletonText width={60} height={11} style={styles.mb4} />
              <SkeletonText width={140} height={16} style={styles.mb4} />
              <SkeletonText width={90} height={11} />
            </View>
            <Skeleton width={65} height={24} borderRadius={12} />
          </SkeletonRow>
        </SkeletonCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  halfCard: {
    width: "48.5%",
  },
  statCard: {
    padding: 14,
    marginBottom: 0,
  },
  mb4: {
    marginBottom: 4,
  },
  mb8: {
    marginBottom: 8,
  },
  mb12: {
    marginBottom: 12,
  },
});
