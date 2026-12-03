import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getColors, useTheme } from "../../../theme";
import { useWhatsAppBroadcasts } from "../hooks/useWhatsAppBroadcasts";
import { WhatsAppBroadcast } from "../types";

interface WhatsAppBroadcastDetailScreenProps {
  broadcast?: WhatsAppBroadcast;
  broadcastId?: string;
  onBack?: () => void;
}

export const WhatsAppBroadcastDetailScreen: React.FC<
  WhatsAppBroadcastDetailScreenProps
> = ({ broadcast: initialBroadcast, broadcastId, onBack }) => {
  const router = useRouter();
  const { isDark } = useTheme();
  const color = getColors(isDark);

  const handleBack = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/products/whatsapp");
    }
  };

  const { data: broadcastsData, isLoading } = useWhatsAppBroadcasts();
  const broadcast =
    initialBroadcast ||
    broadcastsData?.broadcasts.find((b) => b.id === broadcastId);

  if (isLoading && !broadcast) {
    return (
      <SafeAreaView
        edges={["top", "left", "right"]}
        className="flex-1"
        style={{ backgroundColor: color.background }}
      >
        <View className="flex-1 justify-center items-center p-6">
          <ActivityIndicator
            size="large"
            color={isDark ? "#34D399" : "#10B981"}
          />
          <Text
            className={`text-sm mt-3 ${
              isDark ? "text-[#777383]" : "text-[#64748B]"
            }`}
          >
            Loading broadcast analytics...
          </Text>
          <Pressable
            onPress={handleBack}
            className="mt-4 px-4 py-2 rounded-full bg-[#1C1A25] border border-white/10"
          >
            <Text className="text-xs font-semibold text-[#F5F3FB]">Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!broadcast) {
    return (
      <SafeAreaView
        edges={["top", "left", "right"]}
        className="flex-1"
        style={{ backgroundColor: color.background }}
      >
        <View className="flex-1 justify-center items-center p-6">
          <Text
            className={`text-base font-semibold ${
              isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"
            }`}
          >
            Broadcast campaign not found
          </Text>
          <Pressable
            className={`flex-row items-center px-4 py-2.5 rounded-full mt-3.5 active:opacity-75 shadow-sm ${
              isDark
                ? "bg-[#252230] border-[#3A3549]"
                : "bg-white border-transparent"
            }`}
            style={{ borderWidth: 0, elevation: 1 }}
            onPress={handleBack}
          >
            <Ionicons
              name="chevron-back"
              size={16}
              color={isDark ? "#F5F3FB" : "#1C1A25"}
              style={{ marginRight: 4 }}
            />
            <Text
              className={`text-sm font-semibold ${
                isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"
              }`}
            >
              Return to Broadcasts
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isCompleted = broadcast.status === "completed";
  const isQueued =
    broadcast.status === "queued" || broadcast.status === "preparing";
  const isScheduled = broadcast.status === "scheduled";

  const statusBg = isCompleted
    ? isDark
      ? "rgba(37, 211, 102, 0.16)"
      : "rgba(37, 211, 102, 0.10)"
    : isQueued
      ? isDark
        ? "rgba(10, 132, 255, 0.16)"
        : "rgba(0, 122, 255, 0.10)"
      : isScheduled
        ? isDark
          ? "rgba(251, 191, 36, 0.16)"
          : "rgba(217, 119, 6, 0.10)"
        : isDark
          ? "rgba(255, 69, 58, 0.16)"
          : "rgba(220, 38, 38, 0.10)";

  const statusText = isCompleted
    ? isDark
      ? "#25D366"
      : "#075E54"
    : isQueued
      ? isDark
        ? "#10B981"
        : "#007AFF"
      : isScheduled
        ? isDark
          ? "#FBBF24"
          : "#B45309"
        : isDark
          ? "#FF453A"
          : "#DC2626";

  const deliveryRate =
    broadcast.sent_count > 0
      ? Math.round((broadcast.delivered_count / broadcast.sent_count) * 100)
      : 0;
  const readRate =
    broadcast.sent_count > 0
      ? Math.round((broadcast.read_count / broadcast.sent_count) * 100)
      : 0;

  const funnelSteps = [
    {
      label: "Total Audience",
      value: broadcast.recipients_count.toLocaleString(),
      icon: "people-outline" as const,
      iconColor: isDark ? "#777383" : "#64748B",
      bgColor: isDark ? "rgba(255, 255, 255, 0.06)" : "#F0EEF8",
    },
    {
      label: "Dispatched / Sent",
      value: broadcast.sent_count.toLocaleString(),
      icon: "paper-plane-outline" as const,
      iconColor: "#10B981",
      bgColor: isDark ? "rgba(10, 132, 255, 0.12)" : "rgba(0, 122, 255, 0.08)",
    },
    {
      label: `Delivered (${deliveryRate}%)`,
      value: broadcast.delivered_count.toLocaleString(),
      icon: "checkmark-done-outline" as const,
      iconColor: isDark ? "#25D366" : "#075E54",
      bgColor: isDark ? "rgba(37, 211, 102, 0.16)" : "rgba(37, 211, 102, 0.10)",
    },
    {
      label: `Read / Opened (${readRate}%)`,
      value: broadcast.read_count.toLocaleString(),
      icon: "mail-open-outline" as const,
      iconColor: isDark ? "#34D399" : "#059669",
      bgColor: isDark ? "rgba(56, 189, 248, 0.16)" : "rgba(2, 132, 199, 0.08)",
    },
    ...(broadcast.failed_count > 0
      ? [
        {
          label: "Failed / Undelivered",
          value: broadcast.failed_count.toLocaleString(),
          icon: "alert-circle-outline" as const,
          iconColor: isDark ? "#FF453A" : "#DC2626",
          bgColor: isDark
            ? "rgba(255, 69, 58, 0.12)"
            : "rgba(220, 38, 38, 0.08)",
        },
      ]
      : []),
  ];

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1"
      style={{ backgroundColor: color.background }}
    >
      {/* Header */}
      <View
        className="flex-row items-center px-4 py-3"
        style={{
          backgroundColor: color.surface,
          borderBottomWidth: 1,
          borderBottomColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
        }}
      >
        <View className="flex-row items-center flex-1">
          <Pressable
            className="w-10 h-10 rounded-full justify-center items-center mr-3 active:opacity-70"
            style={{
              backgroundColor: isDark ? "#252230" : "#F0EEF8",
            }}
            onPress={handleBack}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color={isDark ? "#F5F3FB" : "#1C1A25"}
            />
          </Pressable>
          <Text
            className={`text-xl font-bold tracking-tight flex-1 ${
              isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"
            }`}
            numberOfLines={1}
          >
            {broadcast.name}
          </Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Campaign Summary Card (Borderless) */}
        <View
          className={`rounded-[24px] p-4 border-0 mb-4  ${
            isDark ? "bg-[#252230] border-[#3A3549]" : "bg-white border-transparent"
          }`}
          style={{
            borderWidth: 0,
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: isDark ? 0.25 : 0.05,
            shadowRadius: 4,
          }}
        >
          <View className="flex-row justify-between items-center mb-2">
            <Text
              className={`text-xs font-semibold ${
                isDark ? "text-[#8E8E93]" : "text-[#64748B]"
              }`}
            >
              Execution Status
            </Text>
            <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: statusBg }}>
              <Text className="text-xs font-semibold" style={{ color: statusText }}>
                {broadcast.status.charAt(0).toUpperCase() +
                  broadcast.status.slice(1).toLowerCase()}
              </Text>
            </View>
          </View>
          <Text
            className={`text-xl font-bold tracking-tight mb-1 ${
              isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"
            }`}
          >
            {broadcast.name}
          </Text>
          <Text
            className={`text-xs font-medium ${
              isDark ? "text-[#777383]" : "text-[#64748B]"
            }`}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            Template: {broadcast.template_name} ({broadcast.template_language})
          </Text>
        </View>

        {/* Funnel Telemetry Breakdown */}
        <Text
          className={`text-xs font-semibold  uppercase mb-2 ml-1 ${
            isDark ? "text-[#8E8E93]" : "text-[#64748B]"
          }`}
        >
          Delivery Funnel
        </Text>
        <View
          className={`rounded-2xl border mb-5 shadow-sm overflow-hidden ${
            isDark ? "bg-[#252230] border-[#3A3549]" : "bg-white border-transparent"
          }`}
          style={{
            borderWidth: 0,
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: isDark ? 0.25 : 0.05,
            shadowRadius: 4,
          }}
        >
          {funnelSteps.map((step, index) => (
            <React.Fragment key={step.label}>
              <View className="flex-row items-center p-3.5">
                <View
                  className="w-9 h-9 rounded-xl items-center justify-center mr-3"
                  style={{ backgroundColor: step.bgColor }}
                >
                  <Ionicons name={step.icon} size={18} color={step.iconColor} />
                </View>
                <View className="flex-1 flex-row items-center justify-between gap-3">
                  <Text
                    className={`text-xs font-medium flex-1 ${
                      isDark ? "text-[#ACA6BB]" : "text-[#64748B]"
                    }`}
                  >
                    {step.label}
                  </Text>
                  <Text
                    className={`text-base font-bold ${
                      isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"
                    }`}
                  >
                    {step.value}
                  </Text>
                </View>
              </View>
              {index < funnelSteps.length - 1 && (
                <View
                  className={`h-[1px] ${
                    isDark ? "bg-white/[0.08]" : "bg-black/[0.06]"
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </View>

        {/* Campaign Metadata Details */}
        <Text
          className={`text-xs font-semibold  uppercase mb-2 ml-1 ${
            isDark ? "text-[#8E8E93]" : "text-[#64748B]"
          }`}
        >
          Campaign Details
        </Text>
        <View
          className={`rounded-2xl border mb-8 shadow-sm overflow-hidden ${
            isDark ? "bg-[#252230] border-[#3A3549]" : "bg-white border-transparent"
          }`}
          style={{
            borderWidth: 0,
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: isDark ? 0.25 : 0.05,
            shadowRadius: 4,
          }}
        >
          <View className="flex-row justify-between items-center p-3.5">
            <Text className={`text-xs font-medium ${isDark ? "text-[#777383]" : "text-[#64748B]"}`}>
              Audience Segment
            </Text>
            <Text className={`text-sm font-semibold ${isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"}`}>
              {broadcast.audience_tag || "All Contacts"}
            </Text>
          </View>

          <View className="flex-row justify-between items-center p-3.5">
            <Text className={`text-xs font-medium ${isDark ? "text-[#777383]" : "text-[#64748B]"}`}>
              Audience Type
            </Text>
            <Text className={`text-sm font-semibold ${isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"}`}>
              {broadcast.audience_type
                ? broadcast.audience_type.charAt(0).toUpperCase() +
                  broadcast.audience_type.slice(1).toLowerCase()
                : "Custom"}
            </Text>
          </View>

          <View className="flex-row justify-between items-center p-3.5">
            <Text className={`text-xs font-medium ${isDark ? "text-[#777383]" : "text-[#64748B]"}`}>
              Cost Incurred
            </Text>
            <Text className={`text-sm font-semibold ${isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"}`}>
              ₹
              {(
                (broadcast.actual_cost_paise ||
                  broadcast.estimated_cost_paise ||
                  0) / 100
              ).toFixed(2)}
            </Text>
          </View>

          <View className="flex-row justify-between items-center p-3.5">
            <Text className={`text-xs font-medium ${isDark ? "text-[#777383]" : "text-[#64748B]"}`}>
              Created At
            </Text>
            <Text className={`text-sm font-semibold ${isDark ? "text-[#F5F3FB]" : "text-[#1C1A25]"}`}>
              {new Date(broadcast.created_at).toLocaleString()}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};
