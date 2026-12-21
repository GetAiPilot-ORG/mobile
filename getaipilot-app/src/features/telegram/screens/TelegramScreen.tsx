/**
 * TelegramScreen.tsx  ← SHELL ONLY
 * All business logic & JSX lives in the 9 individual service screens.
 * This file only handles: tab config, routing, shared data fetching, modals.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "@/utils/haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, getColors } from "../../../theme";

import { AppScreen } from "../../../components/AppScreen";
import { AppTopBar } from "../../../components/AppTopBar";
import {
  ProductFloatingBottomBar,
  TabTransitionView,
} from "../../../components/ProductFloatingBottomBar";
import { supabase } from "../../../lib/supabase";
import { subManagerService } from "../api/subManagerService";
import { telegramApi } from "../api/telegramApi";
import { telegramSupabase } from "../api/telegramSupabase";
import {
  SubManagerModal,
  TelegramLoginModal,
  TelegramConnectModal,
  TrackerModal,
} from "../components";
import {
  TELEGRAM_BOTTOM_TABS,
  TelegramBottomTabKey,
  TelegramScreenKey,
  getCategoryTabForRoute,
  getTitleForScreen,
} from "../config/telegramFeatures";
import { getTelegramColors } from "../theme/telegramTokens";
import { TelegramToolKey } from "../types";

// ── Individual service screens ───────────────────────────────────────────────
import { AutoApproveScreen } from "./AutoApproveScreen";
import { AutoForwardScreen } from "./AutoForwardScreen";
import { BroadcastScreen } from "./BroadcastScreen";
import { CategoryHubScreen } from "./CategoryHubScreen";
import { ChatBotScreen } from "./ChatBotScreen";
import { OverviewScreen } from "./OverviewScreen";
import { ReactionsScreen } from "./ReactionsScreen";
import { ReportBotScreen } from "./ReportBotScreen";
import { SubManagerScreen } from "./SubManagerScreen";
import { TrackerScreen } from "./TrackerScreen";
import { HOME_RADIUS } from '@/theme';

// ── Tab definitions ───────────────────────────────────────────────────────────
type TelegramTab = TelegramScreenKey;

// ── Component ─────────────────────────────────────────────────────────────────
export const TelegramScreen: React.FC = () => {
  const { isDark } = useTheme();
  const color = getColors(isDark);

  const [activeTab, setActiveTab] = useState<TelegramTab>("hub");
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [modalPayload, setModalPayload] = useState<any>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const mainScrollRef = useRef<any>(null);
  const queryClient = useQueryClient();
  const router = useRouter();

  const bottomBarActiveKey: TelegramBottomTabKey = getCategoryTabForRoute(activeTab);

  // Safe navigation back handler
  const handleBack = () => {
    if (activeModal) {
      setActiveModal(null);
      return true;
    }
    if (isLoginModalOpen) {
      setIsLoginModalOpen(false);
      return true;
    }
    if (
      activeTab !== "hub" &&
      activeTab !== "cat_automation" &&
      activeTab !== "cat_monetization" &&
      activeTab !== "cat_growth"
    ) {
      setActiveTab(getCategoryTabForRoute(activeTab));
      mainScrollRef.current?.scrollTo({ y: 0, animated: true });
      return true;
    }
    if (activeTab !== "hub") {
      setActiveTab("hub");
      mainScrollRef.current?.scrollTo({ y: 0, animated: true });
      return true;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/products");
    }
    return true;
  };

  useEffect(() => {
    const onHardwareBack = () => {
      return handleBack();
    };
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      onHardwareBack
    );
    return () => subscription.remove();
  }, [activeModal, isLoginModalOpen, activeTab]);

  // ── Shared data queries ─────────────────────────────────────────────────────
  const {
    data: allData,
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["telegram_all_data"],
    queryFn: telegramSupabase.getSummary,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const {
    data: sessionStatus,
    refetch: refetchSession,
  } = useQuery({
    queryKey: ["telegram_session_status"],
    queryFn: async () => {
      try {
        return await telegramApi.getSessionStatus();
      } catch {
        return null;
      }
    },
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const {
    data: subManagerData,
    refetch: refetchSubManager,
  } = useQuery({
    queryKey: ["telegram_submanager_data"],
    queryFn: subManagerService.getDashboardData,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const summary = allData || {};
  const trackerBots = summary.trackerBots || [];
  const trackerBotIds = useMemo(
    () => new Set(trackerBots.map((b: any) => String(b.id))),
    [trackerBots]
  );
  const trackerLinks = summary.loadedLinks || [];
  const forwardRules = summary.loadedForwards || [];
  const rawSubPages = summary.loadedPages || [];
  const chats = summary.loadedMappings || [];
  const trackerChats = useMemo(
    () =>
      trackerBotIds.size > 0
        ? chats.filter((m: any) => !m.bot_id || trackerBotIds.has(String(m.bot_id)))
        : [],
    [chats, trackerBotIds]
  );
  const loadedPurchases = summary.loadedPurchases || [];
  const joins = summary.loadedJoins || [];

  // Memoized KPI metrics & dashboard object so 10,000+ items don't re-loop on every re-render
  const {
    todaysJoins,
    thisMonthJoins,
    pendingJoins,
    activeJoins,
    conversionRate,
    channelsList,
    trackerDash,
  } = useMemo(() => {
    const totalJoins = summary.totalJoinsCount ?? joins.length;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const tJoins = joins.filter(
      (j: any) => new Date(j.joined_at || j.created_at) >= today,
    ).length;
    const mJoins = joins.filter(
      (j: any) => new Date(j.joined_at || j.created_at) >= firstDayOfMonth,
    ).length;
    const pJoins = joins.filter(
      (j: any) =>
        j.status === "Pending" ||
        j.status === "Bot Start" ||
        (!j.joined_channel && !j.left_channel),
    ).length;
    const aJoins = summary.activeJoinsCount ?? joins.filter(
      (j: any) =>
        (j.joined_channel && !j.left_channel) ||
        j.status === "Active" ||
        j.status === "joined",
    ).length;
    const cRate =
      totalJoins > 0 ? Math.round((aJoins / totalJoins) * 100) : 0;

    const channelMap: Record<string, any> = {};
    const channelAliasToKey: Record<string, string> = {};

    const ensureChannel = (key: string, name: string, id?: string) => {
      if (!channelMap[key]) {
        channelMap[key] = {
          channel_id: id || key,
          channel_name: name || "Tracked Channel",
          joined: 0,
          period_joins: 0,
          left: 0,
          all_active: 0,
          links: [],
        };
      }
      if (id) channelAliasToKey[String(id)] = key;
      if (name) channelAliasToKey[name.toLowerCase()] = key;
      return channelMap[key];
    };

    // Seed from connected Join Tracker channel mappings first
    (trackerChats || []).forEach((m: any) => {
      const cname = m.channel_name || `Channel ${m.channel_id || m.id}`;
      const key = String(m.channel_id || m.id || cname);
      const entry = ensureChannel(key, cname, String(m.channel_id || m.id));
      if (m.id) channelAliasToKey[String(m.id)] = key;
      if (m.channel_id) channelAliasToKey[String(m.channel_id)] = key;
    });

    // Attach tracking links to their channels
    (trackerLinks || []).forEach((l: any) => {
      const cname = l.channel_mapping?.channel_name || l.channel_name;
      const mappedKey =
        (l.channel_mapping_id && channelAliasToKey[String(l.channel_mapping_id)]) ||
        (l.channel_id && channelAliasToKey[String(l.channel_id)]) ||
        (cname && channelAliasToKey[cname.toLowerCase()]) ||
        (cname ? String(l.channel_mapping_id || cname) : null);
      if (mappedKey) {
        const entry = ensureChannel(mappedKey, cname || "Tracked Channel", mappedKey);
        entry.links.push({
          id: l.id,
          title: l.title || l.name || "Tracking Link",
          joins: l.joined_count ?? (Array.isArray(l.users) ? l.users.filter((u: any) => u.joined_channel || u.status === "Active" || u.status === "joined").length : 0),
        });
      }
    });

    joins.forEach((j: any) => {
      const cname = j.channel_name || "Tracked Channel";
      const resolvedKey =
        (j.channel_mapping_id && channelAliasToKey[String(j.channel_mapping_id)]) ||
        (j.channel_id && channelAliasToKey[String(j.channel_id)]) ||
        channelAliasToKey[cname.toLowerCase()] ||
        cname;
      const entry = ensureChannel(resolvedKey, cname, j.channel_id ? String(j.channel_id) : resolvedKey);
      if (j.left_channel || j.status === "Leave" || j.status === "leaved") {
        entry.left++;
      } else if (
        j.joined_channel ||
        j.status === "Active" ||
        j.status === "joined"
      ) {
        entry.all_active++;
        entry.joined++;
      }
      if (
        new Date(j.joined_at || j.created_at) >=
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      ) {
        entry.period_joins++;
      }
    });

    const cList = Object.values(channelMap);

    const dash = {
      kpis: {
        totalJoins,
        todaysJoins: tJoins,
        thisMonthJoins: mJoins,
        botStarts: totalJoins,
        pendingJoins: pJoins,
        conversionRate: cRate,
      },
      period: {
        startDate: new Date(
          Date.now() - 7 * 24 * 60 * 60 * 1000,
        ).toLocaleDateString(),
        endDate: new Date().toLocaleDateString(),
        periodJoins: joins.filter(
          (j: any) =>
            new Date(j.joined_at || j.created_at) >=
            new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        ).length,
        totalTracked: totalJoins,
        allTimeActive: aJoins,
      },
      channels: cList,
      newUsers: joins.map((j: any) => ({
        ...j,
        name:
          j.name ||
          j.first_name ||
          j.telegram_first_name ||
          (j.telegram_username ? `@${j.telegram_username}` : "Telegram User"),
        time_ago:
          j.time_ago ||
          (j.joined_at ? new Date(j.joined_at).toLocaleDateString() : "Just now"),
        channel_name: j.channel_name || "Tracked Link",
        status:
          j.left_channel || j.status === "leaved"
            ? "Leave"
            : j.joined_channel || j.status === "joined"
              ? "Active"
              : j.status || "Active",
      })),
    };

    return {
      todaysJoins: tJoins,
      thisMonthJoins: mJoins,
      pendingJoins: pJoins,
      activeJoins: aJoins,
      conversionRate: cRate,
      channelsList: cList,
      trackerDash: dash,
    };
  }, [summary, joins]);
  const subPlans: any[] = [];

  // ── Mutations ───────────────────────────────────────────────────────────────
  const { mutateAsync: sendBroadcast, isPending: isBroadcasting } = useMutation(
    {
      mutationFn: telegramApi.sendBroadcast,
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: ["telegram_all_data"] }),
    },
  );

  // ── Computed data ───────────────────────────────────────────────────────────
  const botsList = trackerBots;
  const loadedChatbots = summary.loadedChatbots || [];
  const unifiedBotsList = loadedChatbots.length > 0 ? loadedChatbots : botsList;

  const subManagerPages = rawSubPages.map((p: any) => ({
    id: p.id || p.slug || String(Math.random()),
    title:
      p.title || p.page_title || p.form_data?.channelTitle || "Untitled Page",
    slug: p.slug || "",
    url: p.url || `https://tg.getaipilot.in/p/${p.slug || ""}`,
    displayUrl: p.displayUrl || `getaipilot.in/p/${p.slug || ""}`,
    members: p.subscribers_count ?? p.memberCount ?? p.members ?? 0,
    statusText:
      p.is_active !== false && p.isActive !== false
        ? "Accepting Subscriptions"
        : "Paused",
    isActive: p.is_active !== false && p.isActive !== false,
  }));

  const realRevenue = summary.revenue || 0;
  const activeSubscribersCount = summary.activeSubscribers || 0;

  const TELESUB_STATS = {
    totalRevenue: realRevenue,
    activeSubscribers: activeSubscribersCount,
    subscriptionPages: subManagerPages.length,
    botAutomatedAccess: "Automated",
    grossSales: realRevenue,
    netCreatorShare: Math.round(realRevenue * 0.9 * 100) / 100,
    availableToWithdraw: Math.round(realRevenue * 0.9 * 100) / 100,
    rollingHold: Math.round(realRevenue * 0.1 * 100) / 100,
    successfulPaymentsCount: loadedPurchases.length,
    clearedBatchesCount: 0,
    connectedBank: {
      accountHolder: summary.loadedBrand?.analyst_name || "Connected Bank",
      status: "Active",
      details: "Direct Bank Settlement (IMPS)",
    },
    botStatus: {
      botUsername: summary.botUsername || "Gapsubmanagerbot",
      isOnline: true,
      verifiedChannels: chats.length,
    },
    linkedTelegram: { phone: summary?.telegramPhone || sessionStatus?.phone || "", isLinked: Boolean((sessionStatus?.connected && (sessionStatus?.user_id || sessionStatus?.phone)) || (typeof summary?.telegramUserId === "number" && summary.telegramUserId > 0) || Boolean(summary?.telegramPhone)) },
    monetizedChannels: chats,
    discoveredChannels: chats,
    transactions: loadedPurchases,
    pages: subManagerPages,
  };

  const isActuallyConnected = Boolean(
    subManagerData?.tgConnected ||
    (sessionStatus?.connected && (sessionStatus?.user_id || sessionStatus?.phone)) ||
    Boolean(summary?.isTelegramConnected)
  );

  const displayTelegramPhone =
    subManagerData?.tgPhone ||
    sessionStatus?.phone ||
    (summary?.isTelegramConnected ? summary?.telegramPhone : null) ||
    null;

  const displayTelegramUsername =
    sessionStatus?.username ||
    (isActuallyConnected ? summary?.telegramUsername : null) ||
    displayTelegramPhone ||
    null;

  const tgAttemptIdRef = useRef<string | null>(null);
  const tgLoginPhoneRef = useRef<string>("");

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleRefreshAll = async () => {
    await Promise.all([refetch(), refetchSession(), refetchSubManager()]);
  };

  const handleTabChange = (key: string) => {
    if (Platform.OS !== "web")
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTab(key as TelegramTab);
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const openModal = (
    key: TelegramToolKey | 'sub_manager_create' | 'tracker_connect' | 'tracker_links',
    payload?: any
  ) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setModalPayload(payload ?? null);
    setActiveModal(key);
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  const tgColors = getTelegramColors(isDark);
  const pageBg = activeTab === "hub" ? color.background : tgColors.background;

  return (
    <AppScreen safeArea={false} backgroundColor={pageBg}>
      <AppTopBar
        title={getTitleForScreen(activeTab)}
        onBackPress={handleBack}
        rightElement={
          <Pressable
            onPress={() => {
              if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setIsLoginModalOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={isActuallyConnected ? "Telegram Connected" : "Connect Telegram"}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingVertical: 6,
              paddingHorizontal: 12,
              borderRadius: HOME_RADIUS.sm,
              backgroundColor: isActuallyConnected
                ? (isDark ? "rgba(47,203,138,0.14)" : "rgba(15,122,82,0.10)")
                : (isDark ? "rgba(124,92,255,0.14)" : "rgba(106,69,245,0.10)"),
            }}
          >
            <Ionicons
              name={isActuallyConnected ? "checkmark-circle" : "paper-plane-outline"}
              size={14}
              color={isActuallyConnected ? tgColors.success : tgColors.accent}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: isActuallyConnected ? tgColors.success : tgColors.accent,
              }}
            >
              {isActuallyConnected
                ? (displayTelegramUsername
                    ? (String(displayTelegramUsername).trim().startsWith('+') || /^\d+$/.test(String(displayTelegramUsername).trim())
                        ? String(displayTelegramUsername).trim()
                        : `@${String(displayTelegramUsername).trim().replace(/^@/, '')}`)
                    : "Connected")
                : "Connect"}
            </Text>
          </Pressable>
        }
      />

      <ScrollView
        ref={mainScrollRef}
        style={[styles.container, { backgroundColor: pageBg }]}
        contentContainerStyle={[
          styles.content,
          activeTab === "hub" && styles.hubContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefreshAll}
            tintColor="#6C55C5"
          />
        }
      >
        {isLoading && !allData ? (
          <ActivityIndicator
            size="large"
            color="#6C55C5"
            style={{ marginTop: 40 }}
          />
        ) : (
          <TabTransitionView activeKey={activeTab} items={TELEGRAM_BOTTOM_TABS}>
            {activeTab === "hub" && (
              <OverviewScreen
                summary={summary}
                realRevenue={realRevenue}
                deepLinksCount={trackerLinks.length}
                botsList={unifiedBotsList}
                botsTargetTab={loadedChatbots.length > 0 ? "chatbot" : "bots"}
                chats={chats || []}
                forwardRules={forwardRules || []}
                subManagerPages={subManagerPages}
                subPlans={subPlans || []}
                isRefetching={isRefetching}
                onRefresh={handleRefreshAll}
                onNavigate={handleTabChange}
                onOpenModal={openModal}
                isConnected={isActuallyConnected}
                connectedLabel={displayTelegramUsername}
                activeSubscribersCount={activeSubscribersCount}
                totalJoinsCount={trackerDash?.kpis?.totalJoins ?? 0}
                onOpenConnectModal={() => setIsLoginModalOpen(true)}
              />
            )}

            {activeTab === "cat_automation" && (
              <CategoryHubScreen
                category="automation"
                onSelectFeature={handleTabChange}
              />
            )}

            {activeTab === "cat_monetization" && (
              <CategoryHubScreen
                category="monetization"
                onSelectFeature={handleTabChange}
              />
            )}

            {activeTab === "cat_growth" && (
              <CategoryHubScreen
                category="growth"
                onSelectFeature={handleTabChange}
              />
            )}

            {activeTab === "automations" && (
              <AutoForwardScreen
                forwardRules={forwardRules || []}
                summary={summary}
                onOpenModal={openModal}
              />
            )}

            {activeTab === "bots" && (
              <TrackerScreen
                botsList={botsList}
                chats={trackerChats}
                trackerDash={trackerDash}
                trackerLinks={trackerLinks || []}
                onOpenModal={openModal}
              />
            )}

            {activeTab === "sub_manager" && (
              <SubManagerScreen
                data={
                  subManagerData
                    ? {
                      ...subManagerData,
                      tgConnected: subManagerData.tgConnected || isActuallyConnected,
                      tgPhone: subManagerData.tgPhone || displayTelegramPhone,
                    }
                    : {
                      tgConnected: isActuallyConnected,
                      tgPhone: displayTelegramPhone,
                      tgChats: [],
                      communities: [],
                      pages: [],
                      linkedAccount: null,
                      paymentReady: false,
                      paymentStatus: "",
                      payments: [],
                      pendingEarnings: [],
                      grossSales: realRevenue,
                      netCreatorShare: Math.round(realRevenue * 0.9),
                      platformFees: Math.round(realRevenue * 0.1),
                      availableToWithdraw: 0,
                      availableBatchesCount: 0,
                      rollingHold: 0,
                      activeSubscribers: activeSubscribersCount,
                      totalSubscribers: activeSubscribersCount,
                    }
                }
                onOpenModal={openModal}
                onOpenTelegramConnect={() => setIsLoginModalOpen(true)}
                onRefresh={() => {
                  queryClient.invalidateQueries({ queryKey: ["telegram_submanager_data"] });
                  queryClient.invalidateQueries({ queryKey: ["telegram_all_data"] });
                }}
              />
            )}

            {activeTab === "report_bot" && (
              <ReportBotScreen summary={summary} onOpenModal={openModal} />
            )}

            {activeTab === "broadcast" && (
              <BroadcastScreen
                chats={chats || []}
                isBroadcasting={isBroadcasting}
                onOpenModal={openModal}
              />
            )}

            {activeTab === "auto_approve" && (
              <AutoApproveScreen
                chats={chats || []}
                summary={summary}
                onOpenModal={openModal}
              />
            )}

            {activeTab === "chatbot" && (
              <ChatBotScreen onOpenModal={openModal} />
            )}

            {activeTab === "reactions" && (
              <ReactionsScreen chats={chats || []} onOpenModal={openModal} />
            )}
          </TabTransitionView>
        )}
      </ScrollView>

      {/* Floating Bottom Navigation */}
      <ProductFloatingBottomBar
        items={TELEGRAM_BOTTOM_TABS}
        activeKey={bottomBarActiveKey}
        onChangeTab={handleTabChange}
        accentColor={tgColors.accent}
      />

      {/* Modals */}
      {(activeModal === "tracker" || activeModal === "tracker_connect" || activeModal === "tracker_links") && (
        <TrackerModal
          visible={true}
          chats={trackerChats}
          botsList={botsList || []}
          initialTab={
            activeModal === "tracker_connect"
              ? "connect"
              : activeModal === "tracker_links"
                ? "links"
                : "joins"
          }
          onClose={() => {
            setActiveModal(null);
            queryClient.invalidateQueries({ queryKey: ["telegram_all_data"] });
          }}
        />
      )}
      {(activeModal === "sub_manager" || activeModal === "sub_manager_create") && (
        <SubManagerModal
          visible={true}
          initialMode={activeModal === "sub_manager_create" ? "create" : "admin"}
          editingPage={modalPayload}
          communities={subManagerData?.communities || []}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["telegram_submanager_data"] });
            queryClient.invalidateQueries({ queryKey: ["telegram_all_data"] });
          }}
          onClose={() => {
            setActiveModal(null);
            setModalPayload(null);
            queryClient.invalidateQueries({ queryKey: ["telegram_submanager_data"] });
            queryClient.invalidateQueries({ queryKey: ["telegram_all_data"] });
          }}
        />
      )}
      {isLoginModalOpen && (
        <TelegramConnectModal
          visible={true}
          onClose={() => {
            setIsLoginModalOpen(false);
            queryClient.invalidateQueries({ queryKey: ["telegram_submanager_data"] });
            queryClient.invalidateQueries({ queryKey: ["telegram_session_status"] });
            queryClient.invalidateQueries({ queryKey: ["telegram_all_data"] });
          }}
          isConnected={isActuallyConnected}
          connectedPhone={displayTelegramPhone}
          onStartLogin={async (phone: string) => {
            tgLoginPhoneRef.current = phone;
            const res = await subManagerService.startTelegramLogin(phone);
            tgAttemptIdRef.current = res?.attempt_id || null;
            return res;
          }}
          onVerifyOtp={async (otp: string) => {
            const res = await subManagerService.verifyTelegramOtp(otp, tgAttemptIdRef.current);
            if (res?.status !== "needs_password" && res?.next !== "password_required") {
              tgAttemptIdRef.current = null;
            }
            return res;
          }}
          onVerifyPassword={async (password: string, phone?: string) => {
            const res = await subManagerService.verifyTelegram2fa(
              phone || tgLoginPhoneRef.current || displayTelegramPhone || "",
              password,
              tgAttemptIdRef.current
            );
            tgAttemptIdRef.current = null;
            return res;
          }}
          onLogout={async () => {
            await subManagerService.logoutTelegram();
            try {
              const { data } = await supabase.auth.getUser();
              if (data?.user?.id) {
                await supabase.from("tg_accounts").update({ is_active: false }).eq("user_id", data.user.id);
              }
            } catch { }
            queryClient.invalidateQueries({ queryKey: ["telegram_all_data"] });
            queryClient.invalidateQueries({ queryKey: ["telegram_session_status"] });
            queryClient.invalidateQueries({ queryKey: ["telegram_submanager_data"] });
            setIsLoginModalOpen(false);
          }}
        />
      )}
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, width: '100%' },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 156,
    width: "100%",
    maxWidth: 1100,
    alignSelf: "center",
    alignItems: "stretch",
    gap: 0,
  },
  hubContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
});
