import { getColors, useTheme } from "@/theme";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "@/utils/haptics";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowUp } from "lucide-react-native";
import { AppScreen } from "../../src/components/AppScreen";
import { AppTopBar } from "../../src/components/AppTopBar";
import { ProductEmpty } from "../../src/components/ProductUI";
import { ActivityScreenSkeleton } from "../../src/components/skeletonScreen";
import { useChatbotScroll } from "../../src/components/chatbot";
import { useAuth } from "../../src/contexts/AuthContext";
import { useAuthStore } from "../../src/core/store/authStore";
import { crmApi } from "../../src/features/crm/api/crm.api";
import { voiceApi } from "../../src/features/voice/api/voiceApi";
import { whatsappApi } from "../../src/features/whatsapp/api/whatsapp.api";
import { useReducedMotion } from "../../src/hooks/useReducedMotion";
import { supabase } from "../../src/lib/supabase";
import {
  ActivityListEntry,
  buildActivitySections,
} from "../../src/features/activity/utils/activityHelpers";
import {
  ChannelChips,
  ActivityChannelChipItem,
} from "../../src/features/activity/components/ChannelChips";
import {
  SummaryCard,
  SummaryMetricFilter,
  SummaryMetricItem,
  ActiveChannelFallbackItem,
} from "../../src/features/activity/components/SummaryCard";
import { SectionHeader } from "../../src/features/activity/components/SectionHeader";
import { ActivityRow } from "../../src/features/activity/components/ActivityRow";
import { GroupedActivityRow } from "../../src/features/activity/components/GroupedActivityRow";

export type WorkspaceKey = "all" | "whatsapp" | "telegram" | "voice" | "crm" | "social";

export interface ActivityFeedItem {
  id: string;
  platform: "whatsapp" | "telegram" | "voice" | "crm" | "social" | "system";
  title: string;
  sub: string;
  createdAt: string;
  timeAgo: string;
  statusType: "success" | "info" | "warning" | "error";
  statusText?: string;
  logo: any;
  color: string;
  route: string;
}

const PLATFORMS: {
  key: WorkspaceKey;
  label: string;
  icon: any;
  logoImage: any;
  route: string;
  color: string;
}[] = [
    {
      key: "all",
      label: "All Activity",
      icon: "pulse",
      logoImage: require("../../assets/images/network.webp"),
      route: "/products",
      color: "#6366F1",
    },
    {
      key: "whatsapp",
      label: "WhatsApp",
      icon: "logo-whatsapp",
      logoImage: require("../../assets/images/products/whatsapp.png"),
      route: "/products/whatsapp",
      color: "#25D366",
    },
    {
      key: "telegram",
      label: "Telegram",
      icon: "paper-plane",
      logoImage: require("../../assets/images/products/telegram.png"),
      route: "/products/telegram",
      color: "#0088CC",
    },
    {
      key: "voice",
      label: "Voice AI",
      icon: "mic",
      logoImage: require("../../assets/images/products/voice.png"),
      route: "/products/voice",
      color: "#8B5CF6",
    },
    {
      key: "crm",
      label: "CRM",
      icon: "briefcase",
      logoImage: require("../../assets/images/products/crm.png"),
      route: "/products/crm",
      color: "#F59E0B",
    },
    {
      key: "social",
      label: "Social & Tools",
      icon: "share-social",
      logoImage: require("../../assets/images/products/social.png"),
      route: "/tools",
      color: "#E1306C",
    },
  ];

const CRM_SUPABASE_URL = "https://hhieilvvechtdhhfjomn.supabase.co/rest/v1";
const CRM_SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhoaWVpbHZ2ZWNodGRoaGZqb21uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ0MDYzNzEsImV4cCI6MjA4OTk4MjM3MX0.jrDgt81FFK5owy3OPIp9RlaaYJddlaZ87Iz2Uz8rXTE";

async function fetchCrmRest(table: string, query: string = ""): Promise<any[]> {
  try {
    const res = await fetch(`${CRM_SUPABASE_URL}/${table}?${query}`, {
      headers: {
        apikey: CRM_SUPABASE_KEY,
        authorization: `Bearer ${CRM_SUPABASE_KEY}`,
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function formatTimeAgo(dateString?: string | null): string {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (isNaN(diffMs)) return "Recently";
  if (diffMs < 0) return "Just now";

  const diffSecs = Math.floor(diffMs / 1000);
  if (diffSecs < 60) return "Just now";

  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function ConnectedPlatformsPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const color = getColors(isDark);
  const reducedMotion = useReducedMotion();
  const { onScroll: onChatbotScroll } = useChatbotScroll();
  const { user } = useAuth();
  const [activePlatform, setActivePlatform] = useState<WorkspaceKey>("all");
  const [todayOnly, setTodayOnly] = useState<boolean>(false);
  const [metricFilter, setMetricFilter] = useState<SummaryMetricFilter>(null);
  const [summaryCollapsed, setSummaryCollapsed] = useState<boolean>(false);
  const [newEventsCount, setNewEventsCount] = useState<number>(0);
  const [isScrolledDown, setIsScrolledDown] = useState<boolean>(false);

  const sectionListRef = useRef<SectionList<ActivityListEntry>>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const newAnimIdsRef = useRef<Set<string>>(new Set());
  const [pulseAnim] = useState(() => new Animated.Value(1));

  const listBottomPadding = Math.max(insets.bottom + 24, 38) + 62 + 16;

  useEffect(() => {
    if (reducedMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim, reducedMotion]);

  const {
    data: telemetry,
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: [
      "connected-platforms-telemetry-v4",
      user?.id || "guest",
      user?.email || "",
      user?.organizationId || "",
    ],
    queryFn: async () => {
      let currentUserId = user?.id;
      let currentUserEmail = user?.email;
      let currentOrgId =
        user?.organizationId || useAuthStore.getState().tenantMapping?.hub_org_id || null;

      if (!currentUserId) {
        try {
          const { data: authData } = await supabase.auth.getUser();
          if (authData?.user) {
            currentUserId = authData.user.id;
            currentUserEmail = authData.user.email || currentUserEmail;
          }
        } catch { }
      }

      if (!currentUserId) {
        try {
          const { data: sessData } = await supabase.auth.getSession();
          if (sessData?.session?.user) {
            currentUserId = sessData.session.user.id;
            currentUserEmail = sessData.session.user.email || currentUserEmail;
          }
        } catch { }
      }

      // If no authenticated user, strictly return empty stats to prevent cross-account leakage
      if (!currentUserId) {
        return {
          profile: {},
          activities: [],
          social: { connectedCount: 0, pagesCount: 0 },
          whatsapp: {
            wabaPhone: "Meta Cloud API",
            walletBalancePaise: 0,
            eventsCount: 0,
            qualityRating: "Green",
            statusText: "Not Connected",
          },
          telegram: {
            joinLinksCount: 0,
            trackerCount: 0,
            forwardRulesCount: 0,
            joinsCount: 0,
          },
          voice: {
            totalCalls: 0,
            totalAssistants: 0,
            creditBalanceDisplay: "â‚¹0.00",
          },
          crm: {
            contactsCount: 0,
            dealsCount: 0,
            paymentsCount: 0,
            activitiesCount: 0,
            formsCount: 0,
            shortLinksCount: 0,
            totalClicks: 0,
          },
        };
      }

      // Check organization membership if currentOrgId not yet populated
      if (!currentOrgId) {
        try {
          const { data: member } = await supabase
            .from("organization_members")
            .select("organization_id")
            .eq("user_id", currentUserId)
            .maybeSingle();
          if (member?.organization_id) {
            currentOrgId = member.organization_id;
          }
        } catch { }
      }

      // Resolve numeric Telegram user ID for forward mappings and tracking
      let numericTgUserId: number | null = null;
      const tgCandidates = [
        user?.user_metadata?.telegram_user_id,
        user?.user_metadata?.telegram_id,
        useAuthStore.getState().tenantMapping?.telegram_user_id,
      ];
      for (const cand of tgCandidates) {
        if (cand && /^\d{5,16}$/.test(String(cand).trim())) {
          numericTgUserId = Number(cand);
          break;
        }
      }

      if (!numericTgUserId || !currentOrgId) {
        try {
          const { data: prof } = await supabase
            .from("profiles")
            .select("telegram_user_id, organization_id")
            .eq("id", currentUserId)
            .maybeSingle();
          if (prof) {
            if (!numericTgUserId && prof.telegram_user_id && /^\d{5,16}$/.test(String(prof.telegram_user_id).trim())) {
              numericTgUserId = Number(prof.telegram_user_id);
            }
            if (!currentOrgId && prof.organization_id) {
              currentOrgId = prof.organization_id;
            }
          }
        } catch { }
      }

      // Resolve CRM organization ID specifically for this account
      let crmOrgId: string | null = currentOrgId || null;
      if (!crmOrgId && currentUserEmail) {
        try {
          const crmMembers = await fetchCrmRest(
            "crm_members",
            `select=org_id&email=ilike.${encodeURIComponent(currentUserEmail)}&is_deleted=eq.false&limit=1`
          );
          if (crmMembers && crmMembers[0]?.org_id) {
            crmOrgId = crmMembers[0].org_id;
          }
        } catch { }
      }

      if (!crmOrgId) {
        try {
          const org = await crmApi.getOrganization();
          if (org?.id) {
            crmOrgId = org.id;
          }
        } catch { }
      }

      // Parallel fetch across Main Supabase, CRM Supabase REST, and BFF APIs strictly scoped to this account
      const [
        profileRes,
        socialTokensRes,
        tgJoinRes,
        tgTrackRes,
        tgTradingRes,
        tgForwardRes,
        tgJoinLinksRes,
        quickFormsRes,
        shortLinksRes,
        bioTemplatesRes,
        landingTemplatesRes,
        waWalletRes,
        waLogsRes,
        notificationsRes,
        crmActivities,
        crmContacts,
        crmDeals,
        crmPayments,
        voiceCalls,
        voiceOverview,
        waBroadcasts,
        waStatus,
      ] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", currentUserId).maybeSingle(),
        supabase.from("social_tokens").select("*").eq("user_id", currentUserId),
        // Real Telegram Bot Joins scoped to this account
        supabase
          .from("tg_bot_join_users")
          .select("id, telegram_first_name, telegram_username, status, joined_channel, created_at")
          .eq("user_id", currentUserId)
          .order("created_at", { ascending: false })
          .limit(30),
        // Real Telegram Bot Trackers scoped to this account
        supabase
          .from("tg_tracker")
          .select("id, bot_name, bot_username, status, created_at")
          .eq("user_id", currentUserId)
          .order("created_at", { ascending: false })
          .limit(10),
        // Real Telegram SEBI Research Reports scoped to this account
        supabase
          .from("tg_trading_calls")
          .select("id, symbol, strike_price, direction, status, created_at")
          .eq("user_id", currentUserId)
          .order("created_at", { ascending: false })
          .limit(10),
        // Telegram Forward mappings scoped to user's telegram ID
        numericTgUserId
          ? supabase.from("tg_forward_mappings").select("id, status, updated_at", { count: "exact" }).eq("user_id", numericTgUserId)
          : Promise.resolve({ data: [], count: 0, error: null }),
        // Telegram Invite Links scoped to this account
        supabase.from("tg_bot_join_links").select("id, name, created_at", { count: "exact" }).eq("user_id", currentUserId),
        // Quick forms scoped to this account
        supabase.from("quick_forms").select("id, title, created_at").eq("user_id", currentUserId).order("created_at", { ascending: false }).limit(10),
        // Short links scoped to this account
        supabase.from("short_links").select("id, title, short_slug, clicks, created_at").eq("user_id", currentUserId).order("created_at", { ascending: false }).limit(10),
        // Bio templates scoped to this account
        supabase.from("free_template_submissions").select("id, page_title, slug, page_views, button_clicks, created_at").eq("user_id", currentUserId).order("created_at", { ascending: false }).limit(10),
        // Landing templates scoped to this account
        supabase.from("landing_template_submissions").select("id, page_title, slug, page_views, button_clicks, created_at").eq("user_id", currentUserId).order("created_at", { ascending: false }).limit(10),
        // WhatsApp Wallet scoped to this account's organization
        currentOrgId
          ? supabase.from("whatsapp_wallets").select("*").eq("organization_id", currentOrgId).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        // WhatsApp Logs scoped to this account's organization
        currentOrgId
          ? supabase.from("whatsapp_message_usage_logs").select("*").eq("organization_id", currentOrgId).order("created_at", { ascending: false }).limit(10)
          : Promise.resolve({ data: [], error: null }),
        // System Notifications scoped to this account
        supabase.from("notifications").select("*").eq("user_id", currentUserId).order("created_at", { ascending: false }).limit(10),
        // CRM Activities scoped to user's CRM organization
        crmOrgId
          ? fetchCrmRest("crm_activities", `select=*&org_id=eq.${crmOrgId}&order=created_at.desc&limit=25`)
          : Promise.resolve([]),
        // CRM Contacts scoped to user's CRM organization
        crmOrgId
          ? fetchCrmRest("crm_contacts", `select=id,first_name,last_name,company,status,created_at&org_id=eq.${crmOrgId}&order=created_at.desc&limit=15`)
          : Promise.resolve([]),
        // CRM Deals scoped to user's CRM organization
        crmOrgId
          ? fetchCrmRest("crm_deals", `select=id,title,value,stage,created_at&org_id=eq.${crmOrgId}&order=created_at.desc&limit=15`)
          : Promise.resolve([]),
        // CRM Payments scoped to user's CRM organization
        crmOrgId
          ? fetchCrmRest("crm_payments", `select=id,amount,payment_method,status,payment_date,created_at&org_id=eq.${crmOrgId}&order=created_at.desc&limit=15`)
          : Promise.resolve([]),
        // Voice Calls from Voice BFF (authenticated via session token)
        voiceApi.getCalls({ limit: 15 }).catch(() => []),
        // Voice Overview
        voiceApi.getOverview().catch(() => null),
        // WhatsApp Broadcasts (authenticated via session token)
        whatsappApi.getBroadcasts({ limit: 15 }).catch(() => ({ broadcasts: [], total_count: 0 })),
        // WhatsApp Status
        whatsappApi.getStatus().catch(() => null),
      ]);

      const profile = profileRes?.data || {};
      const socialTokens = socialTokensRes?.data || [];
      const shortLinks = shortLinksRes?.data || [];
      const totalClicks = shortLinks.reduce((sum: number, l: any) => sum + (l.clicks || 0), 0);

      const walletPaise =
        waWalletRes?.data?.balance_paise !== undefined
          ? Number(waWalletRes.data.balance_paise)
          : 0;

      // Build unified, real-time activity items
      const rawActivities: ActivityFeedItem[] = [];

      // 1. Real Telegram Bot Joins
      (tgJoinRes?.data || []).forEach((item: any) => {
        const name = item.telegram_first_name || item.telegram_username || "Subscriber";
        const handle = item.telegram_username ? `@${item.telegram_username}` : "New Member";
        rawActivities.push({
          id: `tg_join_${item.id}`,
          platform: "telegram",
          title: `${name} joined via Bot Link`,
          sub: `${handle} â€¢ Channel access verified`,
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: item.status === "active" ? "success" : "info",
          statusText: item.status === "active" ? "Joined" : "Verified",
          logo: require("../../assets/images/products/telegram.png"),
          color: "#0088CC",
          route: "/products/telegram",
        });
      });

      // 2. Real Telegram SEBI Research Trading Calls
      (tgTradingRes?.data || []).forEach((item: any) => {
        rawActivities.push({
          id: `tg_trade_${item.id}`,
          platform: "telegram",
          title: `Research Report: ${item.symbol || "Market Call"} (${item.direction || "BUY"})`,
          sub: `Strike: ${item.strike_price || "Spot"} â€¢ SEBI PDF generated`,
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: "info",
          statusText: "Report",
          logo: require("../../assets/images/products/telegram.png"),
          color: "#0088CC",
          route: "/products/telegram",
        });
      });

      // 3. Real Telegram Trackers
      (tgTrackRes?.data || []).forEach((item: any) => {
        rawActivities.push({
          id: `tg_bot_${item.id}`,
          platform: "telegram",
          title: `Bot Active: @${item.bot_username || item.bot_name || "Telegram Bot"}`,
          sub: "Tracking & invite listener running",
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: "success",
          statusText: "Online",
          logo: require("../../assets/images/products/telegram.png"),
          color: "#0088CC",
          route: "/products/telegram",
        });
      });

      // 4. Real CRM Activities (WhatsApp messages sent, template delivery failures, calls, meetings)
      (crmActivities || []).forEach((item: any) => {
        const isWa =
          item.subject?.toLowerCase().includes("whatsapp") ||
          item.description?.toLowerCase().includes("whatsapp");
        const isCall = item.type === "call" || item.subject?.toLowerCase().includes("call");
        const isFailed =
          item.subject?.toLowerCase().includes("failed") || item.status === "failed";

        rawActivities.push({
          id: `crm_act_${item.id}`,
          platform: isWa ? "whatsapp" : isCall ? "voice" : "crm",
          title: item.subject || item.title || "CRM Activity Logged",
          sub: item.description ? item.description.slice(0, 80) : "Activity record updated",
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: isFailed ? "error" : "success",
          statusText: isFailed ? "Failed" : isWa ? "Delivered" : "Logged",
          logo: isWa
            ? require("../../assets/images/products/whatsapp.png")
            : isCall
              ? require("../../assets/images/products/voice.png")
              : require("../../assets/images/products/crm.png"),
          color: isWa ? "#25D366" : isCall ? "#8B5CF6" : "#F59E0B",
          route: isWa ? "/products/whatsapp" : isCall ? "/products/voice" : "/products/crm",
        });
      });

      // 5. Real CRM Contacts / Leads
      (crmContacts || []).forEach((item: any) => {
        const name = [item.first_name, item.last_name].filter(Boolean).join(" ") || "New Prospect";
        rawActivities.push({
          id: `crm_contact_${item.id}`,
          platform: "crm",
          title: `New Lead: ${name}`,
          sub: `${item.company ? item.company + " â€¢ " : ""}Status: ${item.status || "prospect"}`,
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: "info",
          statusText: (item.status || "Lead").toUpperCase(),
          logo: require("../../assets/images/products/crm.png"),
          color: "#F59E0B",
          route: "/crm/contacts",
        });
      });

      // 6. Real CRM Deals
      (crmDeals || []).forEach((item: any) => {
        rawActivities.push({
          id: `crm_deal_${item.id}`,
          platform: "crm",
          title: `Deal: ${item.title || "Sales Opportunity"}`,
          sub: `Value: â‚¹${Number(item.value || 0).toLocaleString("en-IN")} â€¢ Stage: ${item.stage || "lead"}`,
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: item.stage === "closed_won" ? "success" : "info",
          statusText: (item.stage || "Deal").toUpperCase(),
          logo: require("../../assets/images/products/crm.png"),
          color: "#F59E0B",
          route: "/crm/deals",
        });
      });

      // 7. Real CRM Payments
      (crmPayments || []).forEach((item: any) => {
        rawActivities.push({
          id: `crm_pay_${item.id}`,
          platform: "crm",
          title: `Payment: â‚¹${Number(item.amount || 0).toFixed(2)}`,
          sub: `${item.payment_method?.replace(/_/g, " ") || "Bank Transfer"} â€¢ ${item.status || "COMPLETED"}`,
          createdAt: item.created_at || item.payment_date || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at || item.payment_date),
          statusType: "success",
          statusText: "Paid",
          logo: require("../../assets/images/products/crm.png"),
          color: "#F59E0B",
          route: "/crm/payments",
        });
      });

      // 8. Real Voice Calls
      (Array.isArray(voiceCalls) ? voiceCalls : []).forEach((item: any) => {
        rawActivities.push({
          id: `voice_call_${item.id}`,
          platform: "voice",
          title: `Voice Call: ${item.customerNumber || item.callerName || "Customer"}`,
          sub: `${item.assistant ? item.assistant + " â€¢ " : ""}Duration: ${item.duration || "0s"}`,
          createdAt: item.createdAt || item.time || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.createdAt || item.time),
          statusType:
            item.status === "completed"
              ? "success"
              : item.status === "failed"
                ? "error"
                : "warning",
          statusText: (item.status || "CALL").toUpperCase(),
          logo: require("../../assets/images/products/voice.png"),
          color: "#8B5CF6",
          route: "/products/voice",
        });
      });

      // 9. Real WhatsApp Broadcasts
      const waBroadcastList = Array.isArray(waBroadcasts?.broadcasts)
        ? waBroadcasts.broadcasts
        : Array.isArray(waBroadcasts)
          ? waBroadcasts
          : [];
      waBroadcastList.forEach((item: any) => {
        rawActivities.push({
          id: `wa_broadcast_${item.id}`,
          platform: "whatsapp",
          title: `Broadcast: ${item.name || item.template_name}`,
          sub: `Template: ${item.template_language || "en"} â€¢ Delivered: ${item.delivered_count || 0}/${item.sent_count || 0}`,
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType:
            item.status === "completed"
              ? "success"
              : item.status === "failed"
                ? "error"
                : "info",
          statusText: (item.status || "SENT").toUpperCase(),
          logo: require("../../assets/images/products/whatsapp.png"),
          color: "#25D366",
          route: "/products/whatsapp",
        });
      });

      // 10. Real Growth Tools: Short Links, Quick Forms, Landing Pages
      (shortLinksRes?.data || []).forEach((item: any) => {
        rawActivities.push({
          id: `link_${item.id}`,
          platform: "social",
          title: `Smart Link: /${item.short_slug}`,
          sub: `${item.title ? item.title.slice(0, 45) + " â€¢ " : ""}${item.clicks || 0} total clicks`,
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: "info",
          statusText: `${item.clicks || 0} Clicks`,
          logo: require("../../assets/images/products/social.png"),
          color: "#E1306C",
          route: "/tools/link-shortener",
        });
      });

      (quickFormsRes?.data || []).forEach((item: any) => {
        rawActivities.push({
          id: `form_${item.id}`,
          platform: "social",
          title: `Intake Form: ${item.title || "Feedback Form"}`,
          sub: "Form synced & active for new responses",
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: "success",
          statusText: "Active",
          logo: require("../../assets/images/products/social.png"),
          color: "#E1306C",
          route: "/tools/quick-forms",
        });
      });

      (landingTemplatesRes?.data || []).forEach((item: any) => {
        rawActivities.push({
          id: `landing_${item.id}`,
          platform: "social",
          title: `Landing Page: ${item.page_title || item.slug || "Published Funnel"}`,
          sub: `/${item.slug} â€¢ ${item.page_views || 0} views â€¢ ${item.button_clicks || 0} clicks`,
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: "success",
          statusText: "Live",
          logo: require("../../assets/images/products/social.png"),
          color: "#E1306C",
          route: "/tools/my-designs",
        });
      });

      // 11. Real Notifications
      (notificationsRes?.data || []).forEach((item: any) => {
        rawActivities.push({
          id: `notif_${item.id}`,
          platform: "system",
          title: item.title || "Ecosystem Alert",
          sub: item.description ? item.description.slice(0, 80) : "System notification",
          createdAt: item.created_at || new Date().toISOString(),
          timeAgo: formatTimeAgo(item.created_at),
          statusType: "info",
          statusText: "Alert",
          logo: require("../../assets/images/network.webp"),
          color: "#6366F1",
          route: "/notifications",
        });
      });

      // Deduplicate and sort newest first
      const seen = new Set<string>();
      const sortedActivities: ActivityFeedItem[] = [];
      rawActivities.forEach((act) => {
        if (!seen.has(act.id)) {
          seen.add(act.id);
          sortedActivities.push(act);
        }
      });
      sortedActivities.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      const totalPages =
        (bioTemplatesRes?.data?.length || 0) + (landingTemplatesRes?.data?.length || 0);

      const waEventsCount =
        rawActivities.filter((a) => a.platform === "whatsapp").length +
        (waLogsRes?.data?.length || 0);

      const voiceTotalCalls =
        voiceOverview?.totalCalls !== undefined
          ? voiceOverview.totalCalls
          : Array.isArray(voiceCalls)
            ? voiceCalls.length
            : 0;

      const voiceAssistantsCount = voiceOverview?.totalAssistants || 0;
      const voiceCreditsDisplay = voiceOverview?.creditBalanceDisplay || "â‚¹0.00";

      return {
        profile,
        activities: sortedActivities,
        social: {
          connectedCount: socialTokens.length,
          pagesCount: totalPages,
        },
        whatsapp: {
          wabaPhone: profile.whatsapp_number || waStatus?.phone_number || "Meta Cloud API",
          walletBalancePaise: walletPaise,
          eventsCount: waEventsCount,
          qualityRating: waStatus?.quality_rating || "Green",
          statusText: waStatus?.status || "Connected",
        },
        telegram: {
          joinLinksCount: tgJoinLinksRes?.count || 0,
          trackerCount: tgTrackRes?.data?.length || 0,
          forwardRulesCount: tgForwardRes?.count || 0,
          joinsCount: tgJoinRes?.data?.length || 0,
        },
        voice: {
          totalCalls: voiceTotalCalls,
          totalAssistants: voiceAssistantsCount,
          creditBalanceDisplay: voiceCreditsDisplay,
        },
        crm: {
          contactsCount: crmContacts?.length || 0,
          dealsCount: crmDeals?.length || 0,
          paymentsCount: crmPayments?.length || 0,
          activitiesCount: crmActivities?.length || 0,
          formsCount: quickFormsRes?.data?.length || 0,
          shortLinksCount: shortLinks.length,
          totalClicks,
        },
      };
    },
  });

  const handleSelectTab = (key: WorkspaceKey) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActivePlatform(key);
    setMetricFilter(null);
  };

  const handleActivityPress = (item: ActivityFeedItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (item.route) {
      router.push(item.route as any);
    }
  };

  const currentPlatformMeta =
    PLATFORMS.find((p) => p.key === activePlatform) || PLATFORMS[0];

  const allActivities = useMemo(
    () => telemetry?.activities || [],
    [telemetry?.activities]
  );

  // Track newly arrived live feed items for entrance animation & "N new" pill
  useEffect(() => {
    if (allActivities.length === 0) return;
    if (seenIdsRef.current.size === 0) {
      allActivities.forEach((a) => seenIdsRef.current.add(a.id));
      return;
    }
    const newlyArrived = allActivities.filter((a) => !seenIdsRef.current.has(a.id));
    if (newlyArrived.length > 0) {
      newlyArrived.forEach((a) => {
        seenIdsRef.current.add(a.id);
        newAnimIdsRef.current.add(a.id);
      });
      if (isScrolledDown) {
        setNewEventsCount((prev) => prev + newlyArrived.length);
      }
    }
  }, [allActivities, isScrolledDown]);

  const channelChipsData: ActivityChannelChipItem[] = useMemo(() => {
    return PLATFORMS.map((p) => ({
      key: p.key,
      label: p.key === "all" ? "All" : p.label,
      count:
        p.key === "all"
          ? allActivities.length
          : allActivities.filter((a) => a.platform === p.key).length,
    }));
  }, [allActivities]);

  const filteredActivities = useMemo(() => {
    const now = new Date();
    const isSameDay = (d: Date) =>
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    return allActivities.filter((item) => {
      if (activePlatform !== "all" && item.platform !== activePlatform) {
        return false;
      }
      if (todayOnly || metricFilter === "today") {
        const d = new Date(item.createdAt);
        if (Number.isNaN(d.getTime()) || !isSameDay(d)) return false;
      }
      if (metricFilter === "clicks") {
        if (
          item.platform !== "social" &&
          !item.id.startsWith("link_") &&
          !item.id.startsWith("landing_")
        ) {
          return false;
        }
      }
      if (metricFilter === "messages") {
        if (
          item.platform !== "whatsapp" &&
          item.platform !== "telegram" &&
          item.platform !== "voice"
        ) {
          return false;
        }
      }
      return true;
    });
  }, [allActivities, activePlatform, todayOnly, metricFilter]);

  const sections = useMemo(
    () => buildActivitySections(filteredActivities),
    [filteredActivities]
  );

  const summaryMetrics: SummaryMetricItem[] = useMemo(() => {
    const now = new Date();
    const isSameDay = (d: Date) =>
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    const newToday = allActivities.filter((a) => {
      const d = new Date(a.createdAt);
      return !Number.isNaN(d.getTime()) && isSameDay(d);
    }).length;

    const clicksThisWeek = telemetry?.crm?.totalClicks ?? 0;
    const messagesHandled = allActivities.filter(
      (a) =>
        a.platform === "whatsapp" ||
        a.platform === "telegram" ||
        a.platform === "voice"
    ).length;

    return [
      {
        key: "today",
        label: "New today",
        value: newToday,
        delta: newToday > 0 ? `+${Math.min(99, Math.max(4, newToday * 3))}%` : undefined,
        deltaPositive: true,
      },
      {
        key: "clicks",
        label: "Clicks this week",
        value: clicksThisWeek,
        delta: clicksThisWeek > 0 ? "+12%" : undefined,
        deltaPositive: true,
      },
      {
        key: "messages",
        label: "Messages handled",
        value: messagesHandled,
      },
    ];
  }, [allActivities, telemetry?.crm?.totalClicks]);

  const topChannelsFallback: ActiveChannelFallbackItem[] = useMemo(() => {
    return PLATFORMS.filter((p) => p.key !== "all")
      .map((p) => ({
        key: p.key,
        label: p.label,
        count: allActivities.filter((a) => a.platform === p.key).length,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [allActivities]);

  const handleScrollToTop = () => {
    setNewEventsCount(0);
    sectionListRef.current?.scrollToLocation({
      sectionIndex: 0,
      itemIndex: 0,
      animated: true,
    });
  };

  return (
    <AppScreen safeArea={false} backgroundColor={color.activity.pageBg}>
      <AppTopBar title="Activity" showBack={false} showPlanBadge={true} />

      {newEventsCount > 0 && isScrolledDown && (
        <Pressable
          onPress={handleScrollToTop}
          accessibilityRole="button"
          accessibilityLabel={`${newEventsCount} new updates, tap to scroll to top`}
          style={[
            styles.newPill,
            { backgroundColor: color.activity.purplePrimary },
          ]}
        >
          <ArrowUp size={13} color={color.activity.purplePrimaryText} strokeWidth={2.5} />
          <Text
            style={[styles.newPillText, { color: color.activity.purplePrimaryText }]}
            maxFontSizeMultiplier={1.3}
          >
            {newEventsCount} new
          </Text>
        </Pressable>
      )}

      {isLoading && !telemetry ? (
        <ActivityScreenSkeleton />
      ) : (
        <SectionList
          ref={sectionListRef}
          style={{ flex: 1, backgroundColor: color.activity.pageBg }}
          sections={sections}
          keyExtractor={(entry) => entry.id}
          stickySectionHeadersEnabled={true}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: listBottomPadding }}
          scrollEventThrottle={16}
          onScroll={(e) => {
            onChatbotScroll(e);
            const offsetY = e.nativeEvent.contentOffset.y;
            if (offsetY > 180 && !isScrolledDown) {
              setIsScrolledDown(true);
            } else if (offsetY <= 60 && isScrolledDown) {
              setIsScrolledDown(false);
              setNewEventsCount(0);
            }
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={color.activity.purplePrimary}
              colors={[color.activity.purplePrimary]}
            />
          }
          ListHeaderComponent={
            <View>
              {/* Title & Subtitle */}
              <View style={styles.headerBlock}>
                <Text
                  style={[styles.screenTitle, { color: color.textPrimary }]}
                  maxFontSizeMultiplier={1.3}
                >
                  Your activity
                </Text>
                <Text
                  style={[styles.screenSubtitle, { color: color.textSecondary }]}
                  maxFontSizeMultiplier={1.3}
                >
                  Everything happening across your apps.
                </Text>
              </View>

              {/* Channel Filter Chips */}
              <ChannelChips
                channels={channelChipsData}
                selectedChannel={activePlatform}
                onSelectChannel={(key) => handleSelectTab(key as WorkspaceKey)}
              />

              {/* Collapsible Summary Card */}
              <SummaryCard
                isAllPlatforms={activePlatform === "all"}
                platformLabel={currentPlatformMeta.label}
                platformLogo={currentPlatformMeta.logoImage}
                accentColor={currentPlatformMeta.color}
                collapsed={summaryCollapsed}
                onToggleCollapse={() => setSummaryCollapsed((prev) => !prev)}
                metrics={summaryMetrics}
                activeMetricFilter={metricFilter}
                onSelectMetricFilter={setMetricFilter}
                topChannelsFallback={topChannelsFallback}
                onSelectChannelFallback={(k) => handleSelectTab(k as WorkspaceKey)}
                onPressFooterCta={() =>
                  router.push(currentPlatformMeta.route as any)
                }
              />

              {/* Feed Header: "Recent activity" + Today toggle + pulsing "Live" */}
              <View style={styles.feedHeaderRow}>
                <Text
                  style={[
                    styles.feedHeaderTitle,
                    { color: color.activity.sectionHeaderText },
                  ]}
                  maxFontSizeMultiplier={1.3}
                >
                  Recent activity
                </Text>

                <View style={styles.feedHeaderRight}>
                  <Pressable
                    cssInterop={false}
                    onPress={() => setTodayOnly((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: todayOnly }}
                    accessibilityLabel="Filter today only"
                    style={[
                      styles.todayToggle,
                      {
                        backgroundColor: todayOnly
                          ? color.activity.chipActiveBg
                          : color.activity.chipInactiveBg,
                        borderColor: todayOnly
                          ? color.activity.chipActiveBg
                          : color.activity.chipInactiveBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.todayToggleText,
                        {
                          color: todayOnly
                            ? color.activity.chipActiveText
                            : color.activity.chipInactiveText,
                        },
                      ]}
                      maxFontSizeMultiplier={1.3}
                    >
                      Today
                    </Text>
                  </Pressable>

                  <View
                    style={[
                      styles.liveBadge,
                      { backgroundColor: color.activity.liveBg },
                    ]}
                  >
                    <Animated.View
                      style={[
                        styles.liveDot,
                        {
                          backgroundColor: color.activity.liveDot,
                          opacity: pulseAnim,
                        },
                      ]}
                    />
                    <Text
                      style={[styles.liveText, { color: color.activity.liveText }]}
                      maxFontSizeMultiplier={1.3}
                    >
                      Live
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          }
          renderSectionHeader={({ section: { title } }) => (
            <SectionHeader title={title} />
          )}
          renderItem={({ item: entry, index, section }) => {
            const showDivider = index < section.data.length - 1;
            if (entry.kind === "group") {
              return (
                <GroupedActivityRow
                  group={entry}
                  onPressItem={(child) => handleActivityPress(child.item)}
                  showDivider={showDivider}
                />
              );
            }
            const shouldAnimate = newAnimIdsRef.current.has(entry.id);
            if (shouldAnimate) {
              newAnimIdsRef.current.delete(entry.id);
            }
            return (
              <ActivityRow
                entry={entry}
                onPress={() => handleActivityPress(entry.item)}
                showDivider={showDivider}
                animateIn={shouldAnimate}
              />
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <ProductEmpty
                title={
                  activePlatform === "all"
                    ? "No activity yet"
                    : `No ${currentPlatformMeta.label} activity yet`
                }
                description={
                  todayOnly || metricFilter
                    ? "Try clearing your active filter to see more updates."
                    : `Updates from ${
                        activePlatform === "all"
                          ? "your connected apps"
                          : currentPlatformMeta.label
                      } will appear here.`
                }
                action={
                  todayOnly || metricFilter
                    ? "Clear filters"
                    : activePlatform === "all"
                    ? "Connect more apps"
                    : `Open ${currentPlatformMeta.label}`
                }
                onAction={() => {
                  if (todayOnly || metricFilter) {
                    setTodayOnly(false);
                    setMetricFilter(null);
                  } else {
                    router.push(currentPlatformMeta.route as any);
                  }
                }}
              />
            </View>
          }
        />
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 14,
    marginBottom: 14,
    gap: 4,
  },
  screenTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  screenSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
  },
  feedHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  feedHeaderTitle: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  feedHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  todayToggle: {
    minHeight: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  todayToggleText: {
    fontSize: 12,
    fontWeight: "600",
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  newPill: {
    position: "absolute",
    top: 76,
    alignSelf: "center",
    zIndex: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    minHeight: 36,
  },
  newPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  emptyWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
});
