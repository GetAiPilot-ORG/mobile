import { FeaturePlanModal } from '../../../components/FeaturePlanModal';
import { AppTopBar } from '@/components/AppTopBar';
import {
  ProductHeading,
  ProductMetrics,
  ProductRow,
  ProductSection,
} from '@/components/ProductUI';
import { usePlatformSubscription } from '../../../hooks/usePlatformSubscription';
import { getColors, useTheme } from '../../../theme';
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/utils/haptics";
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
import { HOME_RADIUS } from '@/theme';

const isUuid = (val?: string | null) =>
  Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim()));

const ENTITY_TILES = [
  {
    key: "contacts",
    label: "Contacts",
    subtitle: "Directory & profiles",
    icon: "people",
    color: "#6C55C5",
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
  {
    key: "quotations",
    label: "Quotations",
    subtitle: "Proposals & estimates",
    icon: "document-text",
    color: "#8B5CF6",
    route: "/crm/quotations",
  },
  {
    key: "billing-settings",
    label: "Billing Settings",
    subtitle: "Tax, bank & prefixes",
    icon: "settings",
    color: "#6C55C5",
    route: "/crm/billing-settings",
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
  const border = isDark ? "#2E2B3F" : "#E9E6F2";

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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    if (route.startsWith('section:') && onNavigateSection) {
      onNavigateSection(route.replace('section:', ''));
    } else {
      router.push(route as any);
    }
  };

  const openBilling = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    router.push('/account/plans?category=crm' as any);
  };

  const overviewMetrics = [
    {
      label: "Contacts",
      value: stats?.totalContacts ?? 0,
      icon: "people-outline" as const,
      color: "#6C55C5",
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

  const tones = ["lavender", "mint", "peach", "pink"] as const;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: bg }]} edges={["bottom"]}>
      <AppTopBar
        title="Smart CRM"
        onBackPress={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace("/(tabs)/products");
          }
        }}
        rightElement={
          <Pressable
            cssInterop={false}
            onPress={openBilling}
            style={[
              s.planPill,
              {
                backgroundColor: isPro
                  ? isDark
                    ? "rgba(16, 185, 129, 0.16)"
                    : "#ECFDF5"
                  : isDark
                    ? "rgba(245, 158, 11, 0.16)"
                    : "#FEF3C7",
                borderColor: isPro
                  ? isDark
                    ? "rgba(16, 185, 129, 0.35)"
                    : "#A7F3D0"
                  : isDark
                    ? "rgba(245, 158, 11, 0.35)"
                    : "#FDE68A",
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
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void onRefresh();
            }}
            tintColor={colors.primary}
          />
        }
      >
        <ProductHeading
          title={"Your pipeline,\nunder control."}
          action="Activity log"
          onAction={() => navigateTo("/(tabs)/activity")}
        />

        <ProductMetrics
          items={[
            {
              label: "Contacts",
              value: stats?.totalContacts ?? 0,
              onPress: () => navigateTo("/crm/contacts"),
            },
            {
              label: "Leads",
              value: stats?.totalLeads ?? 0,
              onPress: () => navigateTo("/products/crm/leads"),
            },
            {
              label: "Open deals",
              value: stats?.openDeals ?? 0,
              onPress: () =>
                isPro ? navigateTo("/crm/deals") : openLockModal("Open Deals"),
            },
          ]}
        />

        {/* Soft Pastel Pulse Card matching Telegram / Voice / Social Overview */}
        <View
          style={{
            backgroundColor: colors.accentSoft,
            borderRadius: HOME_RADIUS.large,
            padding: 22,
            marginBottom: 26,
            gap: 18,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.accent, letterSpacing: 0.6, textTransform: "uppercase" }}>
                Revenue & Team Pulse
              </Text>
              <Text style={{ fontSize: 20, fontWeight: "600", color: text, marginTop: 2 }} numberOfLines={1}>
                {org?.name && !isUuid(org.name) ? org.name : "Sales & Operations"}
              </Text>
            </View>
            <Pressable
              cssInterop={false}
              onPress={() =>
                isPro ? navigateTo("/products/crm/pipeline") : openLockModal("Sales Pipeline")
              }
              style={{
                backgroundColor: colors.buttonPrimary,
                borderRadius: HOME_RADIUS.button,
                paddingVertical: 10,
                paddingHorizontal: 16,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Text style={{ color: colors.buttonPrimaryForeground, fontSize: 13, fontWeight: "600" }}>
                Pipeline
              </Text>
              <Ionicons name="arrow-forward" size={13} color={colors.buttonPrimaryForeground} />
            </Pressable>
          </View>

          <View style={{ flexDirection: "row", gap: 16 }}>
            <Pressable
              cssInterop={false}
              style={{ flex: 1, gap: 4 }}
              onPress={() =>
                isPro ? navigateTo("/crm/invoices") : openLockModal("Automated Invoices")
              }
            >
              <Text style={{ fontSize: 22, fontWeight: "600", color: text }}>
                {isPro ? (stats?.wonDealsThisMonth ?? 0) : "—"}
              </Text>
              <Text style={{ fontSize: 12, color: sub }}>
                {isPro ? "Won / Invoices" : "Invoices (Pro)"}
              </Text>
            </Pressable>

            <Pressable
              cssInterop={false}
              style={{ flex: 1, gap: 4 }}
              onPress={() => navigateTo("section:team")}
            >
              <Text style={{ fontSize: 22, fontWeight: "600", color: text }}>
                {teamActivity?.presentToday ?? stats?.teamCount ?? 0}
              </Text>
              <Text style={{ fontSize: 12, color: sub }}>
                {teamActivity
                  ? `Active (${(teamActivity as any)?.wfhToday ?? 0} WFH)`
                  : `Team of ${stats?.teamCount ?? 0}`}
              </Text>
            </Pressable>

            <Pressable
              cssInterop={false}
              style={{ flex: 1, gap: 4 }}
              onPress={() => navigateTo("/crm/tasks")}
            >
              <Text style={{ fontSize: 22, fontWeight: "600", color: text }}>
                {stats?.tasksDueToday ?? 0}
              </Text>
              <Text style={{ fontSize: 12, color: sub }}>Due Today</Text>
            </Pressable>
          </View>
        </View>

        <ProductSection
          title="CRM modules"
          action="Planner"
          onAction={() => navigateTo("section:planner")}
        >
          {ENTITY_TILES.map((tile, index) => {
            const isFeatureLocked =
              !isPro &&
              (tile.key === "deals" ||
                tile.key === "payments" ||
                tile.key === "billing-profiles" ||
                tile.key === "invoices");
            return (
              <ProductRow
                key={tile.key}
                title={tile.label}
                detail={tile.subtitle}
                icon={tile.icon as any}
                tone={tones[index % 4]}
                isLocked={isFeatureLocked}
                onPress={() => {
                  if (isFeatureLocked) {
                    openLockModal(tile.label);
                    return;
                  }
                  navigateTo(tile.route);
                }}
              />
            );
          })}

        </ProductSection>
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
    borderRadius: HOME_RADIUS.button,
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
    borderRadius: HOME_RADIUS.large,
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
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    borderRadius: HOME_RADIUS.large,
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
    backgroundColor: "#6C55C5",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.sm,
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
    borderRadius: HOME_RADIUS.large,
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
    borderRadius: HOME_RADIUS.large,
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
    borderRadius: HOME_RADIUS.card,
    alignItems: "center",
    justifyContent: "center",
  },
  lockChip: {
    width: 22,
    height: 22,
    borderRadius: HOME_RADIUS.card,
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
    borderRadius: HOME_RADIUS.large,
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
    borderRadius: HOME_RADIUS.card,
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
    borderRadius: HOME_RADIUS.sm,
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
    borderRadius: HOME_RADIUS.large,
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
