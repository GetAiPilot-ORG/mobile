import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Activity,
  Home,
  Inbox,
  Layers,
  Mail,
  MessageSquare,
  Search,
  Settings,
} from 'lucide-react-native';
import {
  dsSpacing,
  getDesignTokens,
  getTypeStyle,
} from '@/theme';
import {
  BottomTabBar,
  Button,
  Card,
  Icon,
  Input,
  ListRow,
  Pill,
  SectionHeader,
} from '@/components';

const PreviewSection: React.FC<{ mode: 'dark' | 'light' }> = ({ mode }) => {
  const tokens = getDesignTokens(mode === 'dark');
  const [inputValue, setInputValue] = useState('');
  const [activeTab, setActiveTab] = useState('inbox');

  const tabItems = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'inbox', label: 'Inbox', icon: Inbox },
    { key: 'tools', label: 'Tools', icon: Layers },
    { key: 'activity', label: 'Activity', icon: Activity },
  ];

  return (
    <View
      style={[
        styles.themeBlock,
        {
          backgroundColor: tokens.bg,
          borderColor: tokens.border,
        },
      ]}
    >
      <View style={styles.blockHeader}>
        <Text style={getTypeStyle('title', { color: tokens.textPrimary })}>
          {mode === 'dark' ? 'Dark Foundation' : 'Light Foundation'}
        </Text>
        <Text style={getTypeStyle('caption', { color: tokens.textSecondary })}>
          bg {tokens.bg} · surface {tokens.surface} · brand {tokens.brand}
        </Text>
      </View>

      {/* Typography Scale */}
      <SectionHeader title="Typography" modeOverride={mode} />
      <Card padding="lg" modeOverride={mode}>
        <View style={styles.typeStack}>
          <Text style={getTypeStyle('title', { color: tokens.textPrimary })}>
            Title 28/34 Semibold
          </Text>
          <Text style={getTypeStyle('heading', { color: tokens.textPrimary })}>
            Heading 20/26 Semibold
          </Text>
          <Text style={getTypeStyle('body', { color: tokens.textPrimary })}>
            Body 15/22 Regular — calm, legible, high contrast.
          </Text>
          <Text style={getTypeStyle('label', { color: tokens.textSecondary })}>
            Label 13/18 Medium
          </Text>
          <Text
            style={getTypeStyle('caption', {
              tabular: true,
              color: tokens.textSecondary,
            })}
          >
            Caption 12/16 · Tabular metrics: 1,284 · 98.4% · ₹24,500
          </Text>
        </View>
      </Card>

      {/* Buttons */}
      <SectionHeader title="Buttons" modeOverride={mode} />
      <View style={styles.stack12}>
        <Button label="Primary action" variant="primary" fullWidth modeOverride={mode} />
        <View style={styles.rowGap12}>
          <View style={styles.flex1}>
            <Button label="Secondary" variant="secondary" fullWidth modeOverride={mode} />
          </View>
          <View style={styles.flex1}>
            <Button label="Ghost" variant="ghost" fullWidth modeOverride={mode} />
          </View>
        </View>
      </View>

      {/* Pills */}
      <SectionHeader title="Pills" modeOverride={mode} />
      <View style={styles.pillsRow}>
        <Pill label="Neutral" tone="neutral" modeOverride={mode} />
        <Pill label="Brand" tone="brand" modeOverride={mode} />
        <Pill label="Active" tone="success" modeOverride={mode} />
        <Pill label="Window closed" tone="warning" modeOverride={mode} />
        <Pill label="Failed" tone="danger" modeOverride={mode} />
      </View>

      {/* Inputs */}
      <SectionHeader title="Input" modeOverride={mode} />
      <View style={styles.stack12}>
        <Input
          label="Workspace email"
          placeholder="team@getaipilot.in"
          value={inputValue}
          onChangeText={setInputValue}
          helperText="10px radius, surfaceRaised fill, 1px border."
          modeOverride={mode}
        />
        <Input
          label="Webhook secret"
          value="invalid_key"
          error="Secret must be at least 32 characters"
          modeOverride={mode}
        />
      </View>

      {/* ListRows inside a single Card */}
      <SectionHeader
        title="List rows"
        trailing={<Pill label="4 items" tone="neutral" modeOverride={mode} />}
        modeOverride={mode}
      />
      <Card padding="none" modeOverride={mode}>
        <ListRow
          label="Unified Inbox"
          subtitle="WhatsApp, Instagram & Telegram"
          leading={<Icon icon={MessageSquare} active modeOverride={mode} />}
          trailingValue="18"
          showChevron
          modeOverride={mode}
          onPress={() => {}}
        />
        <ListRow
          label="Broadcasts"
          subtitle="Approved Meta templates"
          leading={<Icon icon={Mail} modeOverride={mode} />}
          trailing={<Pill label="Operational" tone="success" modeOverride={mode} />}
          showChevron
          modeOverride={mode}
          onPress={() => {}}
        />
        <ListRow
          label="Search index"
          leading={<Icon icon={Search} modeOverride={mode} />}
          trailingValue="99.8%"
          showChevron
          modeOverride={mode}
          onPress={() => {}}
        />
        <ListRow
          label="Preferences"
          leading={<Icon icon={Settings} modeOverride={mode} />}
          showChevron
          showDivider={false}
          modeOverride={mode}
          onPress={() => {}}
        />
      </Card>

      {/* Bottom Tab Bar */}
      <SectionHeader title="Bottom tab bar" modeOverride={mode} />
      <View style={[styles.tabPreviewWrap, { borderColor: tokens.border }]}>
        <BottomTabBar
          items={tabItems}
          activeKey={activeTab}
          onSelect={setActiveTab}
          safeBottomInset={8}
          modeOverride={mode}
        />
      </View>
    </View>
  );
};

export default function DesignPreviewScreen() {
  const insets = useSafeAreaInsets();
  const darkTokens = getDesignTokens(true);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: darkTokens.bg }}
      contentContainerStyle={{
        paddingTop: Math.max(insets.top, 16),
        paddingBottom: Math.max(insets.bottom, 24) + 24,
        gap: dsSpacing.s24,
      }}
    >
      <PreviewSection mode="dark" />
      <PreviewSection mode="light" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  themeBlock: {
    paddingHorizontal: dsSpacing.screenPadding,
    paddingVertical: dsSpacing.s24,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  blockHeader: {
    gap: dsSpacing.s4,
  },
  typeStack: {
    gap: dsSpacing.s8,
  },
  stack12: {
    gap: dsSpacing.s12,
  },
  rowGap12: {
    flexDirection: 'row',
    gap: dsSpacing.s12,
  },
  flex1: {
    flex: 1,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: dsSpacing.s8,
  },
  tabPreviewWrap: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
});
