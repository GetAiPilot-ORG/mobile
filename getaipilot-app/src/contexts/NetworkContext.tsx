import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import NetInfo, { NetInfoState } from "@react-native-community/netinfo";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import * as Haptics from "@/utils/haptics";
import { NetworkStatusScreen } from "../components/StatusScreen";
import { LayoutSkeletonScreen } from "../components/skeletonScreen";
import { useTheme, getColors } from '@/theme';

export interface NetworkContextType {
  isOnline: boolean;
  isOffline: boolean;
  networkChecked: boolean;
  isChecking: boolean;
  isReconnected: boolean;
  connectionType: string | null;
  refresh: () => Promise<boolean>;
}

const NetworkContext = createContext<NetworkContextType>({
  isOnline: true,
  isOffline: false,
  networkChecked: false,
  isChecking: false,
  isReconnected: false,
  connectionType: null,
  refresh: async () => true,
});

export const useNetwork = () => useContext(NetworkContext);

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [networkChecked, setNetworkChecked] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isReconnected, setIsReconnected] = useState<boolean>(false);
  const [connectionType, setConnectionType] = useState<string | null>(null);

  const prevOnlineRef = useRef<boolean>(true);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const updateState = useCallback((state: NetInfoState) => {
    const online =
      state.isConnected === true && state.isInternetReachable !== false;

    setConnectionType(state.type);

    if (!prevOnlineRef.current && online) {
      setIsReconnected(true);
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      reconnectTimerRef.current = setTimeout(() => {
        setIsReconnected(false);
      }, 3000);
    } else if (!online) {
      setIsReconnected(false);
    }

    prevOnlineRef.current = online;
    setIsOnline(online);
    setNetworkChecked(true);
  }, []);

  useEffect(() => {
    NetInfo.fetch().then(updateState).catch(() => setNetworkChecked(true));

    const unsubscribe = NetInfo.addEventListener(updateState);

    return () => {
      unsubscribe();
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
    };
  }, [updateState]);

  const refresh = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsChecking(true);
    try {
      const state = await NetInfo.fetch();
      updateState(state);
      const online =
        state.isConnected === true && state.isInternetReachable !== false;
      return online;
    } finally {
      setIsChecking(false);
    }
  }, [updateState]);

  return (
    <NetworkContext.Provider
      value={{
        isOnline,
        isOffline: !isOnline,
        networkChecked,
        isChecking,
        isReconnected,
        connectionType,
        refresh,
      }}
    >
      {children}

      {/* 1. Initial network checking screen */}
      {!networkChecked && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 99998 }]}>
          <LayoutSkeletonScreen />
        </View>
      )}

      {/* 2. Global Offline UI design displayed everywhere when offline - NO Alert */}
      {networkChecked && !isOnline && (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.overlay,
            { backgroundColor: isDark ? "#000000" : "#F2F2F7", zIndex: 99999 },
          ]}
        >
          <NetworkStatusScreen
            onRetry={refresh}
            isChecking={isChecking}
          />
        </View>
      )}
    </NetworkContext.Provider>
  );
}

const styles = StyleSheet.create({
  centered: {
    justifyContent: "center",
    alignItems: "center",
    zIndex: 99998,
  },
  overlay: {
    zIndex: 99990,
  },
});
