import { FeaturePlanModal } from '../../../components/FeaturePlanModal';
import { usePlatformSubscription } from '../../../hooks/usePlatformSubscription';
import { getColors, useTheme } from '../../../theme';
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { teamApi } from "../../team/api/team.api";
import { crmApi } from "../api/crm.api";

const isUuid = (val?: string | null) =>
  Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim()));

const ENTITY_TILES = [
  {
    key: "contacts",
    label: "Contacts",
    subtitle: "Directory & profiles",
    icon: "people",
    color: "#3B82F6",
    route: "/crm/contacts",
  },
  {
    key: "deals",
    label: "Deals",
    subtitle: "Active opportunities",
    icon: "briefcase",
    color: "#8B5CF6",
    route: "/crm/deals",
  },
  {
    key: "tasks",
    label: "Tasks",
    subtitle: "Follow-ups & reminders",
    icon: "checkmark-circle",
    color: "#10B981",
    route: "/crm/tasks",
  },
  {
    key: "billing-profiles",
    label: "Client Profiles",
    subtitle: "Tax & billing details",
    icon: "card",
    color: "#EC4899",
    route: "/crm/billing-profiles",
  },
  {
    key: "payments",
    label: "Payments",
    subtitle: "Transactions & receipts",
    icon: "cash",
    color: "#F59E0B",
    route: "/crm/payments",
  },
  {
    key: "invoices",
    label: "Invoices",
    subtitle: "Automated billing",
    icon: "receipt",
    color: "#06B6D4",
    route: "/crm/invoices",
  },
];

interface CRMDashboardScreenProps {
  onNavigateSection?: (section: string) => void;
}

export function CRMDashboardScreen({ onNavigateSection }: CRMDashboardScreenProps = {}) {
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const bentoCardWidth = Math.floor((windowWidth - 32 - 12) / 2);

  const {
    data: org,
    refetch: refetchOrg,
  } = useQuery({
    queryKey: ["crm-organization"],
    queryFn: () => crmApi.getOrganization(),
    retry: 1,
  });

  const {
    data: dashboard,
    refetch: refetchDash,
    isRefetching,
  } = useQuery({
    queryKey: ["crm-dashboard"],
    queryFn: () => crmApi.getDashboard(),
    retry: 1,
  });

  const { data: teamActivity, refetch: refetchTeam } = useQuery({
    queryKey: ["team-activity"],
    queryFn: () => teamApi.getActivity(),
    retry: 1,
  });

  const onRefresh = useCallback(async () => {
    await Promise.all([refetchOrg(), refetchDash(), refetchTeam()]);
  }, [refetchOrg, refetchDash, refetchTeam]);

  const bg = colors.background;
  const card = colors.surface;
  const text = colors.text;
  const sub = colors.textMuted || colors.textSecondary || colors.text;
  const border = isDark ? "#2E2B3F" : "#E2E8F0";

  const { hasCRM } = usePlatformSubscription();
  const [planModalVisible, setPlanModalVisible] = useState(false);
  const [lockedFeatureName, setLockedFeatureName] = useState("Smart CRM");

  const openLockModal = (name: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLockedFeatureName(name);
    setPlanModalVisible(true);
  };

  const planTier = org?.subscription_tier || "free";
  const isPro = planTier !== "free" || hasCRM;
  const stats = dashboard?.stats;

  const navigateTo = (route: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (route.startsWith('section:') && onNavigateSection) {
      onNavigateSection(route.replace('section:', ''));
    } else {
      router.push(route as any);
    }
  };

  const openBilling = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push('/account/plans?category=crm' as any);
  };

  const overviewMetrics = [
    {
      label: "Contacts",
      value: stats?.totalContacts ?? 0,
      icon: "people-outline" as const,
      color: "#3B82F6",
      route: "/crm/contacts",
    },
    {
      label: "Leads",
      value: stats?.totalLeads ?? 0,
      icon: "funnel-outline" as const,
      color: "#8B5CF6",
      route: "/products/crm/leads",
    },
    {
      label: "Open Deals",
      value: stats?.openDeals ?? 0,
      icon: "briefcase-outline" as const,
      color: "#F59E0B",
      route: "/crm/deals",
      locked: !isPro,
    },
    {
      label: "Due Today",
      value: stats?.tasksDueToday ?? 0,
      icon: "alarm-outline" as const,
      color: "#EF4444",
      route: "/crm/tasks",
    },
  ];

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: bg }]} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Top Bar */}
        <View style={s.header}>
          <View style={s.headerLeft}>
            <Pressable
              cssInterop={false}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace("/(tabs)/products");
                }
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Back to products"
              style={[s.backBtn, { backgroundColor: card, borderColor: border }]}
            >
              <Ionicons name="chevron-back" size={20} color={text} />
            </Pressable>
            <View>
              <Text style={[s.headerEyebrow, { color: colors.primary }]}>WORKSPACE</Text>
              <Text style={[s.headerTitle, { color: text }]} numberOfLines={1}>GAP CRM</Text>
            </View>
          </View>

          <View style={s.headerActions}>
            <Pressable
              cssInterop={false}
              onPress={openBilling}
              style={[
                s.planPill,
                {
                  backgroundColor: isPro
                    ? isDark ? "rgba(16, 185, 129, 0.16)" : "#ECFDF5"
                    : isDark ? "rgba(245, 158, 11, 0.16)" : "#FEF3C7",
                  borderColor: isPro
                    ? isDark ? "rgba(16, 185, 129, 0.35)" : "#A7F3D0"
                    : isDark ? "rgba(245, 158, 11, 0.35)" : "#FDE68A",
                },
              ]}
            >
              <Ionicons
                name={isPro ? "sparkles" : "lock-closed"}
                size={12}
                color={isPro ? "#10B981" : "#D97706"}
              />
              <Text
                style={[
                  s.planPillText,
                  { color: isPro ? "#10B981" : "#D97706" },
                ]}
              >
                {isPro ? "PRO" : "UPGRADE"}
              </Text>
            </Pressable>
            <Pressable
              cssInterop={false}
              onPress={openBilling}
              accessibilityLabel="Billing Settings"
              style={[s.iconBtn, { backgroundColor: card, borderColor: border }]}
            >
              <Ionicons name="settings-outline" size={18} color={text} />
            </Pressable>
          </View>
        </View>

        {/* Hero Summary Banner */}
        <View
          style={[
            s.heroCard,
            {
              backgroundColor: isDark ? "#1B1730" : "#0F172A",
              borderColor: isDark ? "rgba(139, 92, 246, 0.32)" : "rgba(15, 23, 42, 0.12)",
            },
          ]}
        >
          <View style={s.heroTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.heroLabel}>Revenue & Team Pulse</Text>
              <Text style={s.heroTitle} numberOfLines={1}>
                {org?.name && !isUuid(org.name) ? org.name : "Sales & Operations"}
              </Text>
            </View>
            <Pressable
              cssInterop={false}
              onPress={() => (isPro ? navigateTo("/products/crm/pipeline") : openLockModal("Sales Pipeline"))}
              style={s.heroCtaBtn}
            >
              <Text style={s.heroCtaText}>Pipeline</Text>
              <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={s.heroMetricsRow}>
            <Pressable
              cssInterop={false}
              style={s.heroMetricBox}
              onPress={() => (isPro ? navigateTo("/crm/invoices") : openLockModal("Automated Invoices"))}
            >
              <Text style={s.heroMetricVal}>
                {isPro ? (stats?.wonDealsThisMonth ?? 0) : "—"}
              </Text>
              <Text style={s.heroMetricLabel}>
                {isPro ? "Won / Invoices" : "Invoices (Pro)"}
              </Text>
            </Pressable>

            <View style={s.heroDivider} />

            <Pressable
              cssInterop={false}
              style={s.heroMetricBox}
              onPress={() => navigateTo("section:team")}
            >
              <Text style={s.heroMetricVal}>
                {teamActivity?.presentToday ?? stats?.teamCount ?? 0}
              </Text>
              <Text style={s.heroMetricLabel}>
                {teamActivity
                  ? `Active (${(teamActivity as any)?.wfhToday ?? 0} WFH)`
                  : `Team of ${stats?.teamCount ?? 0}`}
              </Text>
            </Pressable>

            <View style={s.heroDivider} />

            <Pressable
              cssInterop={false}
              style={s.heroMetricBox}
              onPress={() => navigateTo("/crm/tasks")}
            >
              <Text style={s.heroMetricVal}>{stats?.tasksDueToday ?? 0}</Text>
              <Text style={s.heroMetricLabel}>Due Today</Text>
            </Pressable>
          </View>
        </View>

        {/* 2x2 Key Metrics Bento Grid */}
        <View style={s.sectionHeader}>
          <Text style={[s.sectionTitle, { color: text }]}>Pipeline Overview</Text>
          <Pressable cssInterop={false} onPress={() => navigateTo("/(tabs)/activity")}>
            <Text style={[s.sectionAction, { color: colors.primary }]}>Activity log</Text>
          </Pressable>
        </View>

        <View style={s.bentoGrid}>
          {overviewMetrics.map((item) => (
            <Pressable
              cssInterop={false}
              key={item.label}
              onPress={() => (item.locked ? openLockModal(item.label) : navigateTo(item.route))}
              style={({ pressed }) => [
                s.bentoCard,
                {
                  width: bentoCardWidth,
                  backgroundColor: card,
                  borderColor: border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View style={s.bentoTop}>
                <View style={[s.bentoIcon, { backgroundColor: `${item.color}1A` }]}>
                  <Ionicons name={item.icon} size={18} color={item.color} />
                </View>
                {item.locked ? (
                  <View style={s.lockChip}>
                    <Ionicons name="lock-closed" size={10} color="#D97706" />
                  </View>
                ) : (
                  <Ionicons name="chevron-forward" size={15} color={sub} />
                )}
              </View>
              <Text style={[s.bentoValue, { color: text }]}>{item.value}</Text>
              <Text style={[s.bentoLabel, { color: sub }]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Workspace Modules (2-Column Grid) */}
        <View style={s.sectionHeader}>
          <Text style={[s.sectionTitle, { color: text }]}>CRM Modules</Text>
          <Pressable cssInterop={false} onPress={() => navigateTo("section:planner")}>
            <Text style={[s.sectionAction, { color: colors.primary }]}>Planner</Text>
          </Pressable>
        </View>

        <View style={s.modulesGrid}>
          {ENTITY_TILES.map((tile) => {
            const isFeatureLocked =
              !isPro &&
              (tile.key === "deals" ||
                tile.key === "payments" ||
                tile.key === "billing-profiles" ||
                tile.key === "invoices");
            return (
              <Pressable
                cssInterop={false}
                key={tile.key}
                onPress={() => {
                  if (isFeatureLocked) {
                    openLockModal(tile.label);
                    return;
                  }
                  navigateTo(tile.route);
                }}
                style={({ pressed }) => [
                  s.moduleCard,
                  {
                    width: bentoCardWidth,
                    backgroundColor: card,
                    borderColor: border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={s.moduleTopRow}>
                  <View style={[s.moduleIcon, { backgroundColor: `${tile.color}1F` }]}>
                    <Ionicons name={tile.icon as any} size={20} color={tile.color} />
                  </View>
                  {isFeatureLocked ? (
                    <View style={s.proTag}>
                      <Ionicons name="lock-closed" size={10} color="#D97706" />
                      <Text style={s.proTagText}>PRO</Text>
                    </View>
                  ) : (
                    <Ionicons name="arrow-up-outline" size={14} color={sub} style={{ transform: [{ rotate: "45deg" }] }} />
                  )}
                </View>
                <Text style={[s.moduleTitle, { color: text }]} numberOfLines={1}>
                  {tile.label}
                </Text>
                <Text style={[s.moduleSub, { color: sub }]} numberOfLines={1}>
                  {tile.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Billing & Plan Quick Link */}
        <Pressable
          cssInterop={false}
          style={({ pressed }) => [
            s.billingStrip,
            {
              backgroundColor: card,
              borderColor: border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
          onPress={openBilling}
        >
          <View style={[s.moduleIcon, { backgroundColor: `${colors.primary}1A` }]}>
            <Ionicons name="card-outline" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.billingTitle, { color: text }]}>Billing & Plan Settings</Text>
            <Text style={[s.billingSub, { color: sub }]}>
              Manage CRM subscription, invoices & tax details
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={sub} />
        </Pressable>

        <View style={{ height: 110 }} />
      </ScrollView>

      <FeaturePlanModal
        visible={planModalVisible}
        onClose={() => setPlanModalVisible(false)}
        category="crm"
        featureName={lockedFeatureName}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
    width: "100%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  planPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  planPillText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    marginBottom: 18,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  heroLabel: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 11.5,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
    marginTop: 2,
    letterSpacing: -0.3,
  },
  heroCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#7C3AED",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  heroCtaText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
  },
  heroMetricsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  heroMetricBox: {
    flex: 1,
    alignItems: "center",
  },
  heroMetricVal: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  heroMetricLabel: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 11,
    fontWeight: "500",
    marginTop: 2,
    textAlign: "center",
  },
  heroDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: "600",
  },
  bentoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  bentoCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
  },
  bentoTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  bentoIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  lockChip: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(245, 158, 11, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  bentoValue: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  bentoLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    marginTop: 2,
  },
  modulesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  moduleCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
  },
  moduleTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  moduleIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  proTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(245, 158, 11, 0.16)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  proTagText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#D97706",
  },
  moduleTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  moduleSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  billingStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
  },
  billingTitle: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  billingSub: {
    fontSize: 12,
    marginTop: 2,
  },
});
