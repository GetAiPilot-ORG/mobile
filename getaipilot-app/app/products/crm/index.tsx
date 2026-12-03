import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import {
  ProductFloatingBottomBar,
  ProductTabItem,
  TabTransitionView,
} from '../../../src/components/ProductFloatingBottomBar';
import { CRMDashboardScreen } from "../../../src/features/crm/screens/CRMDashboardScreen";
import { LeadListScreen } from "../../../src/features/crm/screens/LeadListScreen";
import { PlannerScreen } from "../../../src/features/team/screens/PlannerScreen";
import { TeamScreen } from "../../../src/features/team/screens/TeamScreen";
import { useCrmTheme } from '@/features/crm/hooks/useCrmTheme';

type CRMTab = "overview" | "leads" | "team" | "planner" | "calendar" | "communication";

const CRM_TABS: ProductTabItem[] = [
  {
    key: "overview",
    label: "Overview",
    activeIcon: "grid",
    inactiveIcon: "grid-outline",
    description: "CRM dashboard, stats & quick access",
  },
  {
    key: "leads",
    label: "Leads",
    activeIcon: "funnel",
    inactiveIcon: "funnel-outline",
    description: "Leads, prospects & customer directory",
  },
  {
    key: "team",
    label: "Team",
    activeIcon: "people",
    inactiveIcon: "people-outline",
    description: "Members, attendance, leave & presence",
  },
  {
    key: "planner",
    label: "Planner",
    activeIcon: "calendar",
    inactiveIcon: "calendar-outline",
    description: "Upcoming birthdays & company holidays",
  }
];

export default function CRMIndexRoute() {
  const router = useRouter();
  const { colors, accentColor } = useCrmTheme();
  const [activeTab, setActiveTab] = useState<CRMTab>("overview");

  useEffect(() => {
    const onHardwareBack = () => {
      if (activeTab !== "overview") {
        setActiveTab("overview");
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
      onHardwareBack
    );
    return () => sub.remove();
  }, [activeTab]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
    >
      <TabTransitionView
        activeKey={activeTab}
        items={CRM_TABS}
        style={styles.screenContainer}
      >
        {activeTab === "overview" && (
          <CRMDashboardScreen
            onNavigateSection={(section) => {
              if (section === "team") setActiveTab("team");
              else if (section === "planner") setActiveTab("planner");
              else if (section === "communication") setActiveTab("communication");
            }}
          />
        )}
        {activeTab === "leads" && (
          <LeadListScreen
            onSelectLead={(leadId) => router.push(`/products/crm/leads/${leadId}` as any)}
            onBack={() => setActiveTab("overview")}
          />
        )}
        {activeTab === "team" && <TeamScreen />}
        {activeTab === "planner" && <PlannerScreen />}
      </TabTransitionView>

      <ProductFloatingBottomBar
        items={CRM_TABS}
        activeKey={activeTab}
        onChangeTab={(key) => setActiveTab(key as CRMTab)}
        accentColor={accentColor}
        moreMenuTitle="CRM Navigation"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
});
