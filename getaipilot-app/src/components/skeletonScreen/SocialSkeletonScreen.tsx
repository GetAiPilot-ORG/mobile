import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Skeleton, SkeletonCard, SkeletonCircle, SkeletonRow, SkeletonText } from "../Skeleton";
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

export function SocialScreenSkeleton() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={{ paddingBottom: 100, backgroundColor: colors.background }}>
      {/* Hero Heading + CTA Pill (matches ProductHeading) */}
      <View style={{ marginBottom: 24, gap: 12 }}>
        <SkeletonText width={190} height={28} />
        <SkeletonText width={220} height={28} />
        <Skeleton width={132} height={42} borderRadius={21} style={{ marginTop: 4 }} />
      </View>

      {/* Section 1: Your channels (matches 3-card row + Manage link) */}
      <SkeletonRow style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <SkeletonText width={115} height={16} />
        <SkeletonText width={52} height={13} />
      </SkeletonRow>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 24 }}>
        {[1, 2, 3].map((i) => (
          <SkeletonCard
            key={i}
            style={{
              flex: 1,
              minHeight: 128,
              borderRadius: HOME_RADIUS.large,
              padding: 14,
              marginBottom: 0,
              justifyContent: "space-between",
            }}
          >
            <SkeletonCircle size={38} />
            <View style={{ gap: 6 }}>
              <SkeletonText width="80%" height={13} />
              <SkeletonText width="55%" height={10} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      {/* Section 2: At a glance (range pills + 3-col ProductMetrics) */}
      <SkeletonText width={95} height={16} style={styles.mb12} />
      <SkeletonRow style={{ gap: 8, marginBottom: 16 }}>
        <Skeleton width={76} height={42} borderRadius={21} />
        <Skeleton width={82} height={42} borderRadius={21} />
        <Skeleton width={82} height={42} borderRadius={21} />
      </SkeletonRow>
      <SkeletonCard style={{ borderRadius: HOME_RADIUS.large, padding: 16, marginBottom: 24 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={{ flex: 1, alignItems: "center", gap: 6 }}>
              <SkeletonText width={44} height={22} />
              <SkeletonText width={58} height={11} />
            </View>
          ))}
        </View>
      </SkeletonCard>

      {/* Section 3: Your next post (ProductRow) */}
      <SkeletonText width={115} height={16} style={styles.mb12} />
      <SkeletonCard style={{ borderRadius: HOME_RADIUS.large, padding: 14, marginBottom: 24 }}>
        <SkeletonRow>
          <Skeleton width={40} height={40} borderRadius={12} style={{ marginRight: 12 }} />
          <View style={{ flex: 1, gap: 6 }}>
            <SkeletonText width="75%" height={14} />
            <SkeletonText width="50%" height={11} />
          </View>
        </SkeletonRow>
      </SkeletonCard>

      {/* Section 4: Keep creating (3-col ProductActions) */}
      <SkeletonText width={110} height={16} style={styles.mb12} />
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 24 }}>
        {[1, 2, 3].map((i) => (
          <SkeletonCard
            key={i}
            style={{
              flex: 1,
              height: 92,
              borderRadius: HOME_RADIUS.large,
              padding: 12,
              marginBottom: 0,
              justifyContent: "space-between",
            }}
          >
            <SkeletonCircle size={28} />
            <SkeletonText width="85%" height={12} />
          </SkeletonCard>
        ))}
      </View>

      {/* Section 5: Recent activity */}
      <SkeletonRow style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <SkeletonText width={120} height={16} />
        <SkeletonText width={46} height={13} />
      </SkeletonRow>
      {[1, 2].map((i) => (
        <SkeletonCard key={i} style={{ borderRadius: HOME_RADIUS.large, padding: 16, marginBottom: 10, gap: 12 }}>
          <SkeletonRow style={{ justifyContent: "space-between" }}>
            <SkeletonRow style={{ gap: 6 }}>
              <SkeletonCircle size={26} />
              <SkeletonCircle size={26} />
            </SkeletonRow>
            <Skeleton width={74} height={22} borderRadius={11} />
          </SkeletonRow>
          <SkeletonText width="92%" height={13} />
          <SkeletonText width="65%" height={13} />
        </SkeletonCard>
      ))}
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
