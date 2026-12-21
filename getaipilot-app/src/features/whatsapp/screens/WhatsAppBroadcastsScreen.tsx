import { ProductPageHeader } from "@/components/ProductUI";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/utils/haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getColors, useTheme, HOME_RADIUS } from "@/theme";
import { WhatsAppBroadcastsSkeleton } from "../../../components/skeletonScreen";
import { BroadcastCard } from "../components";
import { useWhatsAppBroadcasts } from "../hooks/useWhatsAppBroadcasts";
import { WhatsAppBroadcast } from "../types";
import { WhatsAppBroadcastDetailScreen } from "./WhatsAppBroadcastDetailScreen";

interface WhatsAppBroadcastsScreenProps {
  onBack?: () => void;
}

export const WhatsAppBroadcastsScreen: React.FC<
  WhatsAppBroadcastsScreenProps
> = ({ onBack }) => {
  const router = useRouter();
  const { isDark } = useTheme();
  const color = getColors(isDark);
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedBroadcast, setSelectedBroadcast] =
    useState<WhatsAppBroadcast | null>(null);

  const { data, isLoading, refetch, isRefetching } = useWhatsAppBroadcasts({
    status: selectedStatus !== "all" ? selectedStatus : undefined,
  });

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

  const handleStatusSelect = (tab: string) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedStatus(tab);
  };

  if (selectedBroadcast) {
    return (
      <WhatsAppBroadcastDetailScreen
        broadcast={selectedBroadcast}
        onBack={() => setSelectedBroadcast(null)}
      />
    );
  }

  const broadcasts = data?.broadcasts || [];
  const statusTabs = [
    { id: "all", label: "All" },
    { id: "completed", label: "Completed" },
    { id: "queued", label: "Queued" },
    { id: "scheduled", label: "Scheduled" },
  ];

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1"
      style={{ backgroundColor: isDark ? "#14131B" : "#F5F3FB" }}
    >
      <View className="flex-1">
        <ProductPageHeader title="Your broadcasts" onBack={handleBack} />

        {/* Filter Pills */}
        <View className="flex-row px-4 py-2 gap-2">
          {statusTabs.map((tab) => {
            const isSelected = selectedStatus === tab.id;
            return (
              <Pressable
                key={tab.id}
                className={`px-3.5 py-1.5 border active:opacity-80 ${
                  isSelected
                    ? isDark
                      ? "bg-[#25D366]/15 border-[#25D366]/40"
                      : "bg-[#ECFDF5] border-[#A7F3D0]"
                    : isDark
                    ? "bg-[#1C1A25] border-[#2E2B3F]"
                    : "bg-[#F0EEF8] border-[#E9E6F2]"
                }`}
                style={{ borderRadius: HOME_RADIUS.pill }}
                onPress={() => handleStatusSelect(tab.id)}
              >
                <Text
                  className={`text-xs font-semibold tracking-tight ${
                    isSelected
                      ? isDark
                        ? "text-[#34D399] font-bold"
                        : "text-[#059669] font-bold"
                      : isDark
                      ? "text-[#ACA6BB]"
                      : "text-[#696575]"
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Broadcasts List */}
        {isLoading && !data ? (
          <WhatsAppBroadcastsSkeleton />
        ) : (
          <FlatList
            className="flex-1"
            data={broadcasts}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <BroadcastCard
                broadcast={item}
                onPress={(b) => setSelectedBroadcast(b)}
              />
            )}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 6,
              paddingBottom: 130,
            }}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => {
                  void refetch();
                }}
                tintColor="#25D366"
              />
            }
            ListEmptyComponent={
              <View className="p-10 items-center justify-center">
                <Text
                  className={`text-sm ${
                    isDark ? "text-[#777383]" : "text-[#64748B]"
                  }`}
                >
                  No broadcast campaigns found
                </Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};
