import { AppTopBar } from "@/components/AppTopBar";
import { FeaturePlanModal } from "@/components/FeaturePlanModal";
import { usePlatformSubscription } from "@/hooks/usePlatformSubscription";
import { MetaWhatsAppConnectModal } from "../components/MetaWhatsAppConnectModal";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/utils/haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  BackHandler,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  ProductFloatingBottomBar,
  ProductTabItem,
  TabTransitionView,
} from "../../../components/ProductFloatingBottomBar";
import { WhatsAppHomeSkeleton } from "../../../components/skeletonScreen";
import { getColors, useTheme, HOME_RADIUS } from "../../../theme";
import { WhatsAppOverviewTab } from "../components";
import { useWhatsAppAccounts } from "../hooks/useWhatsAppAccounts";
import { useWhatsAppBroadcasts } from "../hooks/useWhatsAppBroadcasts";
import { useWhatsAppContacts } from "../hooks/useWhatsAppContacts";
import { useWhatsAppStatus } from "../hooks/useWhatsAppStatus";
import { useWhatsAppTemplates } from "../hooks/useWhatsAppTemplates";
import { useWhatsAppUsage } from "../hooks/useWhatsAppUsage";
import { WhatsAppBroadcastsScreen } from "./WhatsAppBroadcastsScreen";
import { WhatsAppContactsScreen } from "./WhatsAppContactsScreen";
import { WhatsAppTemplatesScreen } from "./WhatsAppTemplatesScreen";

type WhatsAppTab = "home" | "broadcasts" | "contacts" | "templates";

const WHATSAPP_TABS: ProductTabItem[] = [
  {
    key: "home",
    label: "Overview",
    activeIcon: "chatbubbles",
    inactiveIcon: "chatbubbles-outline",
  },
  {
    key: "broadcasts",
    label: "Broadcasts",
    activeIcon: "megaphone",
    inactiveIcon: "megaphone-outline",
  },
  {
    key: "contacts",
    label: "Contacts",
    activeIcon: "people",
    inactiveIcon: "people-outline",
  },
  {
    key: "templates",
    label: "Templates",
    activeIcon: "document-text",
    inactiveIcon: "document-text-outline",
  },
];

export const WhatsAppHomeScreen: React.FC = () => {
  const router = useRouter();
  const { isDark } = useTheme();
  const color = getColors(isDark);
  const [activeTab, setActiveTab] = useState<WhatsAppTab>("home");
  const [showAccountSwitcher, setShowAccountSwitcher] =
    useState<boolean>(false);
  const [showMetaConnectModal, setShowMetaConnectModal] =
    useState<boolean>(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );

  const { hasWhatsApp, planLabel } = usePlatformSubscription();
  const [planModalVisible, setPlanModalVisible] = useState(false);
  const [lockedFeatureName, setLockedFeatureName] = useState("WhatsApp Automation");

  const openLockModal = (name: string) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setLockedFeatureName(name);
    setPlanModalVisible(true);
  };

  const {
    data: status,
    isLoading: statusLoading,
    refetch: refetchStatus,
    isRefetching: statusRefetching,
  } = useWhatsAppStatus();
  const { data: accountsData, refetch: refetchAccounts } =
    useWhatsAppAccounts();
  const { data: contactsData, refetch: refetchContacts } = useWhatsAppContacts({
    limit: 5,
  });
  const { data: templates, refetch: refetchTemplates } =
    useWhatsAppTemplates("APPROVED");
  const { data: broadcastsData, refetch: refetchBroadcasts } =
    useWhatsAppBroadcasts({ limit: 3 });
  const { data: usage, refetch: refetchUsage } = useWhatsAppUsage();

  useEffect(() => {
    const onHardwareBack = () => {
      if (activeTab !== "home") {
        setActiveTab("home");
        return true;
      }
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      router.replace("/(tabs)/products");
      return true;
    };

    const sub = BackHandler.addEventListener(
      "hardwareBackPress",
      onHardwareBack,
    );
    return () => sub.remove();
  }, [activeTab, router]);

  const handleRefresh = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await Promise.all([
      refetchStatus(),
      refetchAccounts(),
      refetchContacts(),
      refetchTemplates(),
      refetchBroadcasts(),
      refetchUsage(),
    ]);
  };

  const accounts = accountsData || [];
  const connectedAccounts = accounts.filter((a) => a.status === "connected");
  const activeAccount =
    connectedAccounts.find((a) => a.id === selectedAccountId) ||
    connectedAccounts[0];

  const currentConnection = activeAccount
    ? {
      connected: true,
      status: "connected",
      phone_number: activeAccount.display_phone_number,
      display_name: activeAccount.name,
      quality_rating: activeAccount.quality_rating,
      messaging_limit: activeAccount.messaging_limit,
    }
    : status?.connected
      ? status
      : undefined;

  const isConnected = Boolean(
    currentConnection?.connected && currentConnection?.phone_number,
  );

  const approvedTemplatesCount = templates?.length ?? 0;
  const totalContactsCount =
    contactsData?.total_count ?? contactsData?.contacts?.length ?? 0;
  const deliveryRate =
    usage && usage.messages_sent > 0
      ? `${Math.min(100, Math.round((usage.messages_delivered / usage.messages_sent) * 1000) / 10)}%`
      : "0%";

  const handleSelectTab = (tab: WhatsAppTab) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setActiveTab(tab);
  };

  return (
    <View className="flex-1" style={{ backgroundColor: color.background }}>
      <TabTransitionView activeKey={activeTab} items={WHATSAPP_TABS} style={{ flex: 1 }}>
      {activeTab === "contacts" && (
        <WhatsAppContactsScreen onBack={() => setActiveTab("home")} />
      )}
      {activeTab === "templates" && (
        <WhatsAppTemplatesScreen onBack={() => setActiveTab("home")} />
      )}
      {activeTab === "broadcasts" && (
        <WhatsAppBroadcastsScreen onBack={() => setActiveTab("home")} />
      )}

      {activeTab === "home" && (
        <View className="flex-1">
          <AppTopBar title="WhatsApp" onBackPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)/products")} />
          {statusLoading && !status ? (
            <WhatsAppHomeSkeleton />
          ) : (
            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingTop: 8,
                paddingBottom: 140,
                width: "100%",
                maxWidth: 1100,
                alignSelf: "center",
              }}
              refreshControl={
                <RefreshControl
                  refreshing={statusRefetching}
                  onRefresh={handleRefresh}
                  tintColor={isDark ? "#34D399" : "#059669"}
                />
              }
            >
              <WhatsAppOverviewTab
                connection={currentConnection}
                connectedAccounts={connectedAccounts}
                activeAccount={activeAccount}
                isConnected={isConnected}
                isLoading={statusLoading}
                totalContactsCount={totalContactsCount}
                approvedTemplatesCount={approvedTemplatesCount}
                deliveryRate={deliveryRate}
                usage={usage}
                broadcasts={broadcastsData?.broadcasts ?? []}
                hasWhatsApp={hasWhatsApp}
                planLabel={planLabel}
                onSelectTab={handleSelectTab}
                onSwitchAccountPress={() => setShowAccountSwitcher(true)}
                onConnectPress={() => {
                  if (!hasWhatsApp) {
                    openLockModal("WhatsApp Business Connection");
                    return;
                  }
                  setShowMetaConnectModal(true);
                }}
                onOpenLockModal={openLockModal}
              />
            </ScrollView>
          )}
        </View>
      )}
      </TabTransitionView>

      {/* Floating Bottom Navigation Bar with WhatsApp Green Accent */}
      <ProductFloatingBottomBar
        items={WHATSAPP_TABS}
        activeKey={activeTab}
        onChangeTab={(tab) => handleSelectTab(tab as WhatsAppTab)}
        accentColor={isDark ? "#25D366" : "#075E54"}
        moreMenuTitle="WhatsApp Business Suite"
      />

      <FeaturePlanModal
        visible={planModalVisible}
        onClose={() => setPlanModalVisible(false)}
        category="whatsapp"
        featureName={lockedFeatureName}
      />

      {/* Account Switcher Modal (iOS Bottom Sheet) */}
      <Modal
        visible={showAccountSwitcher && connectedAccounts.length > 1}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAccountSwitcher(false)}
      >
        <View className="flex-1 bg-black/60 justify-end sm:justify-center items-center p-4">
          <View
            style={{
              width: "100%",
              maxWidth: 420,
              padding: 20,
              backgroundColor: color.modalBackground,
              borderWidth: isDark ? 0 : 1,
              borderColor: color.modalBorder,
              borderRadius: HOME_RADIUS.large,
            }}
          >
            <View className="flex-row justify-between items-center mb-4">
              <View>
                <Text
                  style={{ color: color.textPrimary }}
                  className="text-lg font-bold"
                >
                  Switch Account
                </Text>
                <Text
                  style={{ color: color.textSecondary }}
                  className="text-xs"
                >
                  Select active WhatsApp phone number
                </Text>
              </View>
              <Pressable
                onPress={() => setShowAccountSwitcher(false)}
                style={{
                  width: 28,
                  height: 28,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: color.surfaceSecondary,
                  borderRadius: HOME_RADIUS.pill,
                }}
              >
                <Ionicons
                  name="close"
                  size={18}
                  color={color.textPrimary}
                />
              </Pressable>
            </View>

            <View className="gap-2.5">
              {connectedAccounts.map((account) => {
                const isSelected = activeAccount?.id === account.id;
                return (
                  <Pressable
                    key={account.id}
                    className="flex-row items-center p-3 active:opacity-75"
                    style={{
                      borderWidth: 0,
                      borderRadius: HOME_RADIUS.large,
                      backgroundColor: isSelected
                        ? isDark
                          ? "rgba(37, 211, 102, 0.20)"
                          : "rgba(37, 211, 102, 0.12)"
                        : color.surfaceSecondary,
                    }}
                    onPress={() => {
                      if (Platform.OS !== "web") {
                        Haptics.selectionAsync();
                      }
                      setSelectedAccountId(account.id);
                      setShowAccountSwitcher(false);
                    }}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 12,
                        backgroundColor: color.card,
                        borderRadius: HOME_RADIUS.card,
                      }}
                    >
                      <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
                    </View>
                    <View className="flex-1">
                      <Text
                        style={{ color: color.textPrimary }}
                        className="text-sm font-bold"
                      >
                        {account.name || "WhatsApp Business"}
                      </Text>
                      <Text
                        style={{ color: color.textSecondary }}
                        className="text-xs"
                      >
                        {account.display_phone_number}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={isDark ? "#34D399" : "#075E54"}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      <MetaWhatsAppConnectModal
        visible={showMetaConnectModal}
        onClose={() => setShowMetaConnectModal(false)}
        onConnected={async () => {
          await Promise.all([
            refetchStatus(),
            refetchAccounts(),
          ]);
        }}
      />
    </View>
  );
};
