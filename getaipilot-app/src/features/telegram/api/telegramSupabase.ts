import { supabase } from '../../../lib/supabase';
import { useAuthStore } from '../../../core/store/authStore';
import { TelegramSummary } from '../types';

export const telegramSupabase = {
  getSummary: async (): Promise<any> => {
    // 1. Resiliently resolve authenticated user id
    let currentUserId: string | null = null;
    let currentUserEmail: string | null = null;
    let currentUserMetadata: any = {};

    try {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        currentUserId = data.user.id;
        currentUserEmail = data.user.email || null;
        currentUserMetadata = data.user.user_metadata || {};
      }
    } catch {}

    if (!currentUserId) {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user) {
          currentUserId = data.session.user.id;
          currentUserEmail = data.session.user.email || null;
          currentUserMetadata = data.session.user.user_metadata || {};
        }
      } catch {}
    }

    if (!currentUserId) {
      const storeUser = useAuthStore.getState().user;
      if (storeUser?.id) {
        currentUserId = storeUser.id;
        currentUserEmail = storeUser.email || null;
        currentUserMetadata = storeUser.user_metadata || {};
      }
    }

    const defaultModules = [
      { key: "reactions", title: "GAP Reactions", statusText: "Boost your post engagement with automated Telegram reaction emoji delivery." },
      { key: "tracker", title: "GAP Tracker", statusText: "Connect Telegram bots, track channel joins, and generate deep tracking invite links." },
      { key: "report_bot", title: "GAP Report Bot", statusText: "Turn Telegram trading calls and chart screenshots into branded SEBI research report PDFs." },
      { key: "autoforward", title: "GAP Autoforwarding", statusText: "Mirror and auto-forward messages across public and private Telegram channels automatically." },
      { key: "sub_manager", title: "GAP Sub Manager", statusText: "Manage gated subscription landing pages and process recurring community payments." },
      { key: "auto_approve", title: "Auto-Approve Bot", statusText: "Instantly and automatically accept new group or channel join requests 24/7." },
      { key: "chatbot", title: "AI Chat Bot", statusText: "Deploy intelligent ChatGPT-powered Telegram bots to handle user support & sales queries." },
      { key: "broadcast", title: "Broadcast Msg", statusText: "Send high-converting instant announcements and mass broadcasts to all your bot subscribers." },
    ];

    const defaultHub = {
      totalModules: 8,
      completedModules: 8,
      tools: defaultModules.map(m => ({
        key: m.key as any,
        title: m.title,
        description: m.statusText,
        isCompleted: true,
        statusText: m.statusText,
        icon: '',
      })),
    };

    if (!currentUserId) {
      return {
        trackerBots: [],
        trackerBotsCount: 0,
        channelsCount: 0,
        deepLinksCount: 0,
        forwardsCount: 0,
        teleSubPagesCount: 0,
        revenue: 0,
        activeSubscribers: 0,
        hub: defaultHub,
        loadedLinks: [],
        loadedPages: [],
        loadedChatbots: [],
        loadedForwards: [],
        loadedBrand: null,
        loadedReports: [],
        loadedMappings: [],
        loadedJoins: [],
        loadedPurchases: [],
        loadedReactionOrders: [],
        loadedFilters: [],
        loadedBlacklist: [],
        loadedForwardSettings: null,
        telegramUserId: null,
      };
    }

    const isNumericTelegramId = (val: any): boolean => {
      if (!val) return false;
      const str = String(val).trim();
      return /^\d{5,16}$/.test(str);
    };

    // 2. Fetch User Profiles & Telegram Accounts for telegram_user_id & phone
    const storeTenant = useAuthStore.getState().tenantMapping;
    const [profileRes, tgAccountRes, subRes] = await Promise.all([
      supabase.from("profiles").select("telegram_user_id, username, phone, mobile_number").eq("id", currentUserId).maybeSingle(),
      supabase.from("tg_accounts").select("phone, is_active").eq("user_id", currentUserId).maybeSingle(),
      /^\d+$/.test(String(currentUserId))
        ? supabase.from("app_user_subscriptions").select("telegram_user_id").eq("user_id", Number(currentUserId)).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

    const tgPhone = tgAccountRes.data?.is_active !== false ? (tgAccountRes.data?.phone || null) : null;
    const isTgAccountActive = tgAccountRes.data?.is_active !== false && Boolean(tgAccountRes.data?.phone);

    let numericTgUserId: number | null = null;
    const candidates = [
      profileRes.data?.telegram_user_id,
      subRes.data?.telegram_user_id,
      storeTenant?.telegram_user_id,
      currentUserMetadata?.telegram_user_id,
      currentUserMetadata?.telegram_id,
    ];

    for (const cand of candidates) {
      if (isNumericTelegramId(cand)) {
        numericTgUserId = Number(cand);
        break;
      }
    }

    // 3. Fetch all primary data in parallel (optimized for 10k+ rows)
    const [
      botsData,
      linksData,
      pagesData,
      chatbotsData,
      forwardsData,
      brandData,
      reportsData,
      reactionOrdersData,
      filtersData,
      blacklistData,
      forwardSettingsData,
      directJoinsData,
      totalJoinsCountRes,
      activeJoinsCountRes,
    ] = await Promise.all([
      supabase.from("tg_tracker").select("*").eq("user_id", currentUserId).order("created_at", { ascending: false }),
      supabase
        .from("tg_bot_join_links")
        .select(`
          *,
          channel_mapping:tg_bot_channel_mappings(id, channel_name, status, channel_icon_url),
          bot:tg_tracker(id, status, bot_username, bot_name),
          users:tg_bot_join_users(id, joined_channel, left_channel, status)
        `)
        .eq("user_id", currentUserId)
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase.from("tg_landing_pages").select("*").eq("user_id", currentUserId).order("created_at", { ascending: false }),
      supabase.from("tg_chatbot_configs").select("*").eq("user_id", currentUserId),
      numericTgUserId
        ? supabase.from("tg_forward_mappings").select("*").eq("user_id", numericTgUserId).order("updated_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      supabase.from("tg_brand_settings").select("*").eq("user_id", currentUserId).maybeSingle(),
      supabase
        .from("tg_trading_calls")
        .select("id, created_at, channel_id, channel_name, telegram_message_id, direction, symbol, strike_price, entry_price, targets, stop_loss, expiry, rationale, chart_url, pdf_url, status")
        .eq("user_id", currentUserId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("tg_reaction_orders").select("*").eq("user_id", currentUserId).limit(1000),
      numericTgUserId
        ? supabase.from("tg_user_text_filters").select("*").eq("user_id", numericTgUserId)
        : Promise.resolve({ data: [], error: null }),
      numericTgUserId
        ? supabase.from("tg_user_blacklist_words").select("*").eq("user_id", numericTgUserId)
        : Promise.resolve({ data: [], error: null }),
      numericTgUserId
        ? supabase.from("tg_user_settings").select("*").eq("user_id", numericTgUserId).limit(1).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase
        .from("tg_bot_join_users")
        .select("*")
        .eq("user_id", currentUserId)
        .order("created_at", { ascending: false })
        .limit(1000),
      // Fast exact counts without fetching row bodies (Zero network overhead)
      supabase
        .from("tg_bot_join_users")
        .select("*", { count: "exact", head: true })
        .eq("user_id", currentUserId),
      supabase
        .from("tg_bot_join_users")
        .select("*", { count: "exact", head: true })
        .eq("user_id", currentUserId)
        .or("and(status.eq.Active,or(left_channel.eq.false,left_channel.is.null)),and(status.eq.joined,or(left_channel.eq.false,left_channel.is.null)),and(joined_channel.eq.true,or(left_channel.eq.false,left_channel.is.null))"),
    ]);

    const loadedBots = botsData.data || [];
    const loadedLinks = linksData.data || [];
    const rawPages = pagesData.data || [];

    const rawChatbots = chatbotsData.data || [];
    const loadedChatbots = await Promise.all(
      rawChatbots.map(async (b: any) => {
        const existingUsername = b.bot_username || b.username || b.telegram_username;
        if (existingUsername) {
          return { ...b, bot_username: String(existingUsername).replace(/^@/, '') };
        }
        if (b.bot_token) {
          try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 2000);
            const res = await fetch(`https://api.telegram.org/bot${b.bot_token}/getMe`, {
              signal: ctrl.signal,
            });
            clearTimeout(timer);
            const json: any = await res.json().catch(() => null);
            if (json?.ok && json?.result?.username) {
              return { ...b, bot_username: json.result.username };
            }
          } catch {}
        }
        return b;
      })
    );
    const loadedForwards = forwardsData.data || [];
    const loadedBrand = brandData.data || null;
    const loadedReports = reportsData.data || [];
    const loadedReactionOrders = reactionOrdersData.data || [];
    const loadedFilters = filtersData.data || [];
    const loadedBlacklist = blacklistData.data || [];
    const loadedForwardSettings = forwardSettingsData.data || null;

    // 4. Fetch Channel Mappings for user's bots
    let loadedMappings: any[] = [];
    if (loadedBots.length > 0) {
      const botIds = loadedBots.map((b: any) => b.id);
      const { data: mapData } = await supabase
        .from("tg_bot_channel_mappings")
        .select("*")
        .in("bot_id", botIds)
        .neq("status", "Inactive");
      loadedMappings = mapData || [];
    }

    // Try edge function live sync with 3-second timeout protection so it never hangs
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Edge fn timeout')), 3000)
      );
      const edgePromise = supabase.functions.invoke("telegram-call-report", {
        body: { action: "get_channel_mappings", user_id: currentUserId },
      });
      const syncRes: any = await Promise.race([edgePromise, timeoutPromise]);
      if (syncRes?.data?.mappings && Array.isArray(syncRes.data.mappings) && syncRes.data.mappings.length > 0) {
        const existingIds = new Set(loadedMappings.map((m: any) => m.id || m.channel_id));
        for (const m of syncRes.data.mappings) {
          if (!existingIds.has(m.id || m.channel_id)) {
            loadedMappings.push(m);
          }
        }
      }
    } catch {
      // Ignore edge function error or timeout, retain DB loadedMappings
    }

    // 5. Aggregate User Joins (lightweight and efficient)
    const channelMapById = new Map<string, string>();
    loadedMappings.forEach((m: any) => {
      if (m.id && m.channel_name) channelMapById.set(String(m.id), m.channel_name);
      if (m.channel_id && m.channel_name) channelMapById.set(String(m.channel_id), m.channel_name);
    });
    loadedLinks.forEach((l: any) => {
      const name =
        l.channel_mapping?.channel_name ||
        (l.channel_mapping_id ? channelMapById.get(String(l.channel_mapping_id)) : undefined) ||
        l.channel_name;
      if (l.id && name) channelMapById.set(String(l.id), name);
    });

    const loadedJoins = (directJoinsData.data || []).map((j: any) => ({
      ...j,
      channel_name:
        j.channel_name ||
        (j.channel_mapping_id ? channelMapById.get(String(j.channel_mapping_id)) : undefined) ||
        (j.channel_id ? channelMapById.get(String(j.channel_id)) : undefined) ||
        (j.link_id ? channelMapById.get(String(j.link_id)) : undefined) ||
        'Tracked Channel',
      joined_at: j.joined_at || j.created_at,
    }));

    const totalJoinsCount = totalJoinsCountRes.count !== null && totalJoinsCountRes.count !== undefined
      ? totalJoinsCountRes.count
      : loadedJoins.length;

    const activeJoinsCount = activeJoinsCountRes.count !== null && activeJoinsCountRes.count !== undefined
      ? activeJoinsCountRes.count
      : loadedJoins.filter((j: any) => !j.left_channel && (j.status === 'Active' || j.status === 'joined' || j.joined_channel)).length;

    // 6. Fetch Purchases & Subscriptions for user's landing pages (capped to prevent OOM)
    let loadedPurchases: any[] = [];
    let activeSubscribersCount = 0;
    const pageIds = rawPages.map((p: any) => p.id).filter(Boolean);

    let subsList: any[] = [];
    if (pageIds.length > 0) {
      const [paymentsRes, subsRes] = await Promise.all([
        supabase
          .from("payments")
          .select("id, amount, currency, status, created_at, landing_page_id, razorpay_payment_id")
          .in("landing_page_id", pageIds)
          .eq("status", "success")
          .order("created_at", { ascending: false })
          .limit(1000),
        supabase
          .from("tg_channel_subscriptions")
          .select("id, plan_id, landing_page_id, status, telegram_user_id, created_at, plan:tg_plans(price, currency)")
          .in("landing_page_id", pageIds)
          .eq("status", "active")
          .not("telegram_user_id", "is", null)
          .limit(1000),
      ]);

      subsList = subsRes.data || [];
      activeSubscribersCount = subsList.length;

      const directPayments = paymentsRes.data || [];
      if (directPayments.length > 0) {
        loadedPurchases = directPayments;
      } else if (subsList.length > 0) {
        // Fallback when payments table is restricted by RLS for unauthenticated/anon client
        loadedPurchases = subsList.map((s: any) => ({
          id: s.id,
          amount: Number(s.plan?.price) || 0,
          currency: s.plan?.currency || "INR",
          status: "SUCCESS",
          created_at: s.created_at || new Date().toISOString(),
          landing_page_id: s.landing_page_id,
          razorpay_payment_id: `sub_${s.id.slice(0, 8)}`,
        }));
      }
    }

    // Calculate revenue (from direct payments or subscription plan prices)
    let totalRevenue = loadedPurchases.reduce(
      (acc: number, curr: any) => acc + (Number(curr.amount) || 0),
      0
    );
    if (totalRevenue === 0 && subsList.length > 0) {
      totalRevenue = subsList.reduce(
        (acc: number, curr: any) => acc + (Number(curr.plan?.price) || 0),
        0
      );
    }

    // Attach member count to each page
    const subsCountByPage = new Map<string, number>();
    subsList.forEach((s: any) => {
      if (s.landing_page_id) {
        subsCountByPage.set(s.landing_page_id, (subsCountByPage.get(s.landing_page_id) || 0) + 1);
      }
    });

    const loadedPages = rawPages.map((p: any) => ({
      ...p,
      title: p.title || p.page_title || 'Untitled Page',
      subscribers_count: subsCountByPage.get(p.id) || 0,
      members: subsCountByPage.get(p.id) || p.members || 0,
    }));

    const llmBotIds = new Set(
      (loadedChatbots || []).map((c: any) => c.bot_id).filter(Boolean)
    );
    const isExcludedTrackerBot = (b: any) => {
      if (!b) return false;
      if (llmBotIds.has(b.id)) return true;
      const u = (b.bot_username || '').toLowerCase();
      const n = (b.bot_name || '').toLowerCase();
      return (
        u.includes('researchreport233_bot') ||
        u.includes('gapsubmanagerbot') ||
        u.includes('getaipilot_bot') ||
        n.includes('report bot') ||
        n.includes('sebi')
      );
    };
    const filteredTrackerBots = loadedBots.filter((b: any) => !isExcludedTrackerBot(b));

    const activeForwardsCount = loadedForwards.filter((f: any) => f.is_active !== false).length;
    const trackerBotsCount = filteredTrackerBots.length;
    const channelsCount = loadedMappings.length;
    const deepLinksCount = loadedLinks.length;
    const forwardsCount = activeForwardsCount;
    const teleSubPagesCount = loadedPages.length;

    return {
      trackerBots: filteredTrackerBots,
      trackerBotsCount,
      channelsCount,
      deepLinksCount,
      forwardsCount,
      teleSubPagesCount,
      revenue: totalRevenue,
      activeSubscribers: activeSubscribersCount,
      totalJoinsCount,
      activeJoinsCount,
      hub: defaultHub,
      loadedLinks,
      loadedPages,
      loadedChatbots,
      loadedForwards,
      loadedBrand,
      loadedReports,
      loadedMappings,
      loadedJoins,
      loadedPurchases,
      loadedReactionOrders,
      loadedFilters,
      loadedBlacklist,
      loadedForwardSettings,
      telegramUserId: numericTgUserId,
      telegramPhone: tgPhone,
      telegramUsername: (profileRes.data as any)?.username || currentUserMetadata?.telegram_username || null,
      isTelegramConnected: Boolean(isTgAccountActive),
    };
  }
};

