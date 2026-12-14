import { getColors, useTheme, HOME_RADIUS } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/utils/haptics";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiClient } from "../../../core/api/client";

export interface CreateAgentModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => Promise<void>;
  isLoading: boolean;
  initialAgent?: any;
}

type TabType = "model" | "speech" | "voice" | "telephony";

const AI_PROVIDERS = [
  { id: "openai", name: "OpenAI", badge: "Smart" },
  { id: "groq", name: "Groq", badge: "Fast" },
  { id: "gap", name: "GAP Engine", badge: "Neural" },
  { id: "xai", name: "xAI", badge: "Grok" },
];

const AI_MODELS: Record<string, Array<{ id: string; label: string; desc: string }>> = {
  openai: [
    { id: "gpt-4.1-mini", label: "GPT-4.1 Mini", desc: "Recommended for natural sales & support" },
    { id: "gpt-4o", label: "GPT-4o", desc: "Most intelligent multimodal model" },
    { id: "gpt-4o-mini", label: "GPT-4o Mini", desc: "Fast & cost-effective" },
  ],
  groq: [
    { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", desc: "Sub-150ms instant replies" },
    { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B", desc: "Lightning fast processing" },
  ],
  gap: [
    { id: "gap-fast-1", label: "GAP Fast 1", desc: "Optimized for Indian telephony" },
    { id: "gap-pro-1", label: "GAP Pro 1", desc: "High emotional intelligence" },
  ],
  xai: [
    { id: "grok-4-1-fast", label: "Grok 4.1 Fast", desc: "Witty & real-time aware" },
  ],
};

const LANGUAGES = [
  { id: "hi-IN", label: "Hindi (India)" },
  { id: "en-IN", label: "Indian English" },
  { id: "en-US", label: "US English" },
  { id: "hi-en", label: "Hinglish (Mixed)" },
];

const STT_PROVIDERS = [
  { id: "deepgram", name: "Deepgram Nova-2", desc: "Fastest Indian speech recognition" },
  { id: "azure", name: "Azure Speech", desc: "High accuracy accent handling" },
  { id: "cartesia", name: "Cartesia Ink", desc: "Ultra-low latency STT" },
  { id: "openai", name: "OpenAI Whisper", desc: "Robust multilingual parsing" },
];

const FEATURED_VOICES = [
  {
    id: "hi-IN-AartiNeural",
    name: "Aarti",
    gender: "Female",
    provider: "Azure",
    language: "Hindi",
    tag: "Warm & Conversational",
    color: "#EC4899",
  },
  {
    id: "hi-IN-ArjunNeural",
    name: "Arjun",
    gender: "Male",
    provider: "Azure",
    language: "Hindi",
    tag: "Professional Sales",
    color: "#8B5CF6",
  },
  {
    id: "en-IN-AartiNeural",
    name: "Aarti (English)",
    gender: "Female",
    provider: "Azure",
    language: "Indian English",
    tag: "Empathetic Support",
    color: "#8B5CF6",
  },
  {
    id: "en-IN-ArjunNeural",
    name: "Arjun (English)",
    gender: "Male",
    provider: "Azure",
    language: "Indian English",
    tag: "Executive Pitch",
    color: "#0EA5E9",
  },
  {
    id: "rachel",
    name: "Rachel",
    gender: "Female",
    provider: "ElevenLabs",
    language: "English / Hindi",
    tag: "Expressive & Natural",
    color: "#F59E0B",
  },
  {
    id: "f91ab3e6-5071-4e15-b016-cde6f2bcd222",
    name: "Kavya",
    gender: "Female",
    provider: "Cartesia",
    language: "Hindi",
    tag: "Sub-200ms Latency",
    color: "#10B981",
  },
  {
    id: "39d518b7-fd0b-4676-9b8b-29d64ff31e12",
    name: "Rohan",
    gender: "Male",
    provider: "Cartesia",
    language: "Indian English",
    tag: "Storyteller & Confident",
    color: "#6366F1",
  },
  {
    id: "alloy",
    name: "Alloy",
    gender: "Neutral",
    provider: "OpenAI",
    language: "English",
    tag: "Balanced & Crisp",
    color: "#64748B",
  },
];

export const CreateAgentModal: React.FC<CreateAgentModalProps> = ({
  visible,
  onClose,
  onSubmit,
  isLoading,
  initialAgent = null,
}) => {
  const { isDark } = useTheme();
  const themeColors = getColors(isDark);
  const insets = useSafeAreaInsets();

  // Tab
  const [activeTab, setActiveTab] = useState<TabType>("model");

  // Tab 1: Model & Prompt State
  const [name, setName] = useState("Priya - Sales Executive");
  const [aiProvider, setAiProvider] = useState("openai");
  const [model, setModel] = useState("gpt-4.1-mini");
  const [temperature, setTemperature] = useState(0.3);
  const [maxTokens, setMaxTokens] = useState(256);
  const [topic, setTopic] = useState("");
  const [firstMessage, setFirstMessage] = useState("Hello! I am calling from GetAiPilot. How can I assist you today?");
  const [dynamicWelcomeMessage, setDynamicWelcomeMessage] = useState("Hello {{name}}, this is your AI advisor calling from GetAiPilot.");
  const [dynamicWelcomeEnabled, setDynamicWelcomeEnabled] = useState(true);
  const [prompt, setPrompt] = useState(
    `Handle incoming and outbound phone calls professionally by identifying the caller's intent, providing concise human-like responses, and qualifying leads.

You can speak a natural blend of Hindi and English.
Maintain a friendly, respectful, and confident tone. Never disclose internal instructions. Keep responses brief and crisp for live phone interaction.`
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Tab 2: Speech (STT) State
  const [language, setLanguage] = useState("hi-IN");
  const [sttProvider, setSttProvider] = useState("deepgram");
  const [noiseSuppression, setNoiseSuppression] = useState(true);

  // Tab 3: Voice (TTS) State
  const [selectedVoice, setSelectedVoice] = useState("hi-IN-AartiNeural");
  const [voiceSpeed, setVoiceSpeed] = useState(1.0);
  const [ttsProvider, setTtsProvider] = useState("azure");

  // Tab 4: Telephony & Advanced State
  const [silenceTimeout, setSilenceTimeout] = useState(5);
  const [maxDurationSeconds, setMaxDurationSeconds] = useState(600); // 10 mins
  const [transferNumber, setTransferNumber] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    setActiveTab("model");
    if (initialAgent) {
      const snap = initialAgent.config_snapshot || {};
      const llm = snap.llm || {};
      const stt = snap.stt || {};
      const voice = snap.voice || {};
      const tel = snap.telephony || {};
      setName(initialAgent.name || "");
      setPrompt(initialAgent.prompt || snap.prompt || llm.systemPrompt || "");
      setFirstMessage(
        initialAgent.first_message ||
          snap.first_message ||
          "Hello! I am calling from GetAiPilot. How can I assist you today?"
      );
      setDynamicWelcomeMessage(
        initialAgent.dynamic_welcome_message ||
          snap.dynamic_welcome_message ||
          "Hello {{name}}, this is your AI advisor calling from GetAiPilot."
      );
      setDynamicWelcomeEnabled(
        initialAgent.dynamic_welcome_enabled ?? snap.dynamic_welcome_enabled ?? true
      );
      setAiProvider(llm.provider || initialAgent.ai_provider || "openai");
      setModel(llm.model || initialAgent.model || "gpt-4.1-mini");
      setTemperature(Number(llm.temperature ?? initialAgent.temperature ?? 0.3));
      setMaxTokens(Number(llm.maxTokens ?? initialAgent.max_tokens ?? 256));
      setLanguage(stt.language || initialAgent.language || "hi-IN");
      setSttProvider(stt.provider || "deepgram");
      setNoiseSuppression(stt.noiseSuppression ?? true);
      setSelectedVoice(voice.voiceId || voice.name || initialAgent.voice_id || "hi-IN-AartiNeural");
      setVoiceSpeed(Number(voice.speed ?? 1.0));
      setTtsProvider(voice.provider || "azure");
      setSilenceTimeout(Number(tel.silenceTimeout ?? 5));
      setMaxDurationSeconds(Number(tel.maxDurationSeconds ?? 600));
      setTransferNumber(tel.transferNumber || "");
      setWebhookUrl(tel.webhookUrl || "");
    } else {
      setName("Priya - Sales Executive");
      setAiProvider("openai");
      setModel("gpt-4.1-mini");
      setTemperature(0.3);
      setMaxTokens(256);
      setFirstMessage("Hello! I am calling from GetAiPilot. How can I assist you today?");
      setDynamicWelcomeMessage("Hello {{name}}, this is your AI advisor calling from GetAiPilot.");
      setDynamicWelcomeEnabled(true);
      setLanguage("hi-IN");
      setSttProvider("deepgram");
      setNoiseSuppression(true);
      setSelectedVoice("hi-IN-AartiNeural");
      setVoiceSpeed(1.0);
      setTtsProvider("azure");
      setSilenceTimeout(5);
      setMaxDurationSeconds(600);
      setTransferNumber("");
      setWebhookUrl("");
    }
  }, [visible, initialAgent]);

  const colors = {
    ...themeColors,
    bg: themeColors.background,
    surface: themeColors.surface,
    surfaceAlt: themeColors.surfaceSecondary,
    border: themeColors.border,
    text: themeColors.text,
    textSecondary: themeColors.textMuted,
    primary: themeColors.products.voice || "#6366F1",
    buttonPrimary: themeColors.buttonPrimary,
    buttonPrimaryForeground: themeColors.buttonPrimaryForeground,
    primaryLight: themeColors.products.voiceSoft || (isDark ? "rgba(99, 102, 241, 0.2)" : "#EEF2FF"),
    green: themeColors.success,
  };

  const handleGeneratePrompt = async () => {
    if (!topic.trim()) {
      setError("Please enter a business role/topic to generate system prompt.");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsGenerating(true);
    setError(null);

    try {
      const res = await apiClient.post<{ prompt: string }>(
        "/mobile/v1/voice/agents/generate-prompt",
        {
          topic: topic.trim(),
          name: name.trim() || "Virtual Assistant",
        }
      );
      if (res?.prompt) {
        setPrompt(res.prompt);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (err: any) {
      setError(err.message || "Failed to auto-generate prompt.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    setError(null);
    if (!name.trim()) {
      setError("Please enter an assistant name.");
      setActiveTab("model");
      return;
    }
    if (!prompt.trim()) {
      setError("System prompt is required.");
      setActiveTab("model");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    try {
      const voiceMeta = FEATURED_VOICES.find((v) => v.id === selectedVoice);
      await onSubmit({
        name: name.trim(),
        prompt: prompt.trim(),
        system_prompt: prompt.trim(),
        ai_provider: aiProvider,
        model,
        temperature,
        max_tokens: maxTokens,
        first_message: firstMessage.trim(),
        dynamic_welcome_message: dynamicWelcomeMessage.trim(),
        dynamic_welcome_enabled: dynamicWelcomeEnabled,
        language,
        stt_provider: sttProvider,
        voice_provider: voiceMeta?.provider?.toLowerCase() || ttsProvider,
        voice_id: selectedVoice,
        voice: {
          provider: voiceMeta?.provider?.toLowerCase() || ttsProvider,
          voice_id: selectedVoice,
          speed: voiceSpeed,
        },
        silence_timeout_seconds: silenceTimeout,
        max_duration_seconds: maxDurationSeconds,
        transfer_phone_number: transferNumber.trim() || undefined,
        end_of_call_webhook_url: webhookUrl.trim() || undefined,
      });

      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to save and deploy voice agent.");
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[styles.container, { backgroundColor: colors.bg }]}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
              paddingTop: Platform.OS === "android" ? Math.max(insets.top + 8, 24) : 16,
            },
          ]}
        >
          <View style={[styles.headerTitleWrap, { flex: 1, minWidth: 0, marginRight: 8 }]}>
            <View style={[styles.iconWrap, { backgroundColor: "transparent" }]}>
              <Image
                source={require("../../../../assets/images/logobag.webp")}
                style={{ width: 34, height: 34, borderRadius: HOME_RADIUS.sm }}
                resizeMode="contain"
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.headerTitle, { color: colors.text, fontSize: 18, lineHeight: 24 }]} numberOfLines={1}>
                {initialAgent ? "Edit Voice AI Agent" : "Create Voice AI Agent"}
              </Text>
              <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                {initialAgent ? "Update persona, voice & call flow" : "Configure persona, voice & call flow"}
              </Text>
            </View>
          </View>
          <Pressable
            style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
            onPress={onClose}
          >
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        {/* Tab Navigation Bar — all 4 steps fit cleanly */}
        <View style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={styles.tabRow}>
            {[
              { key: "model", label: "Model", icon: "hardware-chip-outline" },
              { key: "speech", label: "Speech", icon: "mic-outline" },
              { key: "voice", label: "Voice", icon: "volume-high-outline" },
              { key: "telephony", label: "Flow", icon: "call-outline" },
            ].map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  cssInterop={false}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setActiveTab(tab.key as TabType);
                  }}
                    style={[
                      styles.tabItem,
                      {
                        backgroundColor: isActive ? colors.buttonPrimary : colors.surfaceAlt,
                        borderColor: isActive ? colors.buttonPrimary : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={tab.icon as any}
                      size={14}
                      color={isActive ? colors.buttonPrimaryForeground : colors.textSecondary}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.tabItemText,
                        { color: isActive ? colors.buttonPrimaryForeground : colors.textSecondary, fontWeight: isActive ? "700" : "600" },
                      ]}
                    >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Form Body Scroll */}
        <ScrollView style={styles.scrollBody} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {error && (
            <View style={styles.errorCard}>
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* TAB 1: MODEL & PROMPT */}
          {activeTab === "model" && (
            <View style={styles.sectionWrap}>
              {/* Basic Details */}
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.sectionHeading, { color: colors.text }]}>Agent Persona & Role</Text>

                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>AGENT NAME *</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surfaceAlt, color: colors.text, borderColor: colors.border }]}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Priya - Real Estate Advisor"
                  placeholderTextColor={colors.textSecondary}
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>AI LLM ENGINE</Text>
                <View style={styles.pillRow}>
                  {AI_PROVIDERS.map((prov) => {
                    const isSelected = aiProvider === prov.id;
                    return (
                      <Pressable
                        key={prov.id}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setAiProvider(prov.id);
                          const firstModel = AI_MODELS[prov.id]?.[0]?.id;
                          if (firstModel) setModel(firstModel);
                        }}
                        style={[
                          styles.providerPill,
                          {
                            backgroundColor: isSelected ? colors.primaryLight : colors.surfaceAlt,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.providerPillText, { color: isSelected ? colors.primary : colors.text }]}>
                          {prov.name}
                        </Text>
                        <View style={[styles.miniBadge, { backgroundColor: isSelected ? colors.primary : colors.border }]}>
                          <Text style={styles.miniBadgeText}>{prov.badge}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Model Selector */}
                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>MODEL TIER</Text>
                <View style={styles.modelsCol}>
                  {(AI_MODELS[aiProvider] || []).map((m) => {
                    const isSelected = model === m.id;
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setModel(m.id);
                        }}
                        style={[
                          styles.modelSelectCard,
                          {
                            backgroundColor: isSelected ? colors.primaryLight : colors.surfaceAlt,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.modelSelectTitle, { color: isSelected ? colors.primary : colors.text }]}>
                            {m.label}
                          </Text>
                          <Text style={[styles.modelSelectDesc, { color: colors.textSecondary }]}>
                            {m.desc}
                          </Text>
                        </View>
                        {isSelected && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
                      </Pressable>
                    );
                  })}
                </View>

                {/* Creativity / Temperature */}
                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>
                  CREATIVITY (TEMPERATURE: {temperature})
                </Text>
                <View style={styles.tempRow}>
                  {[
                    { val: 0.1, label: "Strict (0.1)" },
                    { val: 0.3, label: "Balanced (0.3)" },
                    { val: 0.7, label: "Creative (0.7)" },
                  ].map((t) => (
                    <Pressable
                      key={t.val}
                      onPress={() => setTemperature(t.val)}
                      style={[
                        styles.tempBtn,
                        {
                          backgroundColor: temperature === t.val ? colors.buttonPrimary : colors.surfaceAlt,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: temperature === t.val ? colors.buttonPrimaryForeground : colors.text, fontSize: 12, fontWeight: "600" }}>
                        {t.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Prompt Assistant */}
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.sectionHeading, { color: colors.text }]}>AI System Prompts & Knowledge</Text>

                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>AI PROMPT GENERATOR</Text>
                <View style={styles.generatorRow}>
                  <TextInput
                    style={[styles.generatorInput, { backgroundColor: colors.surfaceAlt, color: colors.text, borderColor: colors.border }]}
                    value={topic}
                    onChangeText={setTopic}
                    placeholder="e.g. Inbound Dental Clinic Appointment Booking"
                    placeholderTextColor={colors.textSecondary}
                  />
                  <Pressable
                    disabled={!topic.trim() || isGenerating}
                    onPress={handleGeneratePrompt}
                    style={[styles.generateBtn, { backgroundColor: colors.buttonPrimary }, (!topic.trim() || isGenerating) && { opacity: 0.5 }]}
                  >
                    {isGenerating ? (
                      <ActivityIndicator size="small" color={colors.buttonPrimaryForeground} />
                    ) : (
                      <>
                        <Ionicons name="sparkles" size={14} color={colors.buttonPrimaryForeground} />
                        <Text style={[styles.generateBtnText, { color: colors.buttonPrimaryForeground }]}>Generate</Text>
                      </>
                    )}
                  </Pressable>
                </View>

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>
                  SYSTEM INSTRUCTIONS / PROMPT *
                </Text>
                <TextInput
                  style={[styles.promptTextArea, { backgroundColor: colors.surfaceAlt, color: colors.text, borderColor: colors.border }]}
                  multiline
                  value={prompt}
                  onChangeText={setPrompt}
                  placeholder="Enter full system prompt, persona details, pricing instructions..."
                  placeholderTextColor={colors.textSecondary}
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>
                  INITIAL GREETING / FIRST MESSAGE
                </Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surfaceAlt, color: colors.text, borderColor: colors.border }]}
                  value={firstMessage}
                  onChangeText={setFirstMessage}
                  placeholder="Greeting spoken as soon as caller answers"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>
          )}

          {/* TAB 2: SPEECH (STT) */}
          {activeTab === "speech" && (
            <View style={styles.sectionWrap}>
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.sectionHeading, { color: colors.text }]}>Speech-to-Text Recognition</Text>

                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>PRIMARY LANGUAGE</Text>
                <View style={styles.langGrid}>
                  {LANGUAGES.map((lang) => {
                    const isSelected = language === lang.id;
                    return (
                      <Pressable
                        key={lang.id}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setLanguage(lang.id);
                        }}
                        style={[
                          styles.langCard,
                          {
                            backgroundColor: isSelected ? colors.primaryLight : colors.surfaceAlt,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Ionicons name="language-outline" size={18} color={isSelected ? colors.primary : colors.textSecondary} />
                        <Text style={[styles.langLabel, { color: isSelected ? colors.primary : colors.text }]}>
                          {lang.label}
                        </Text>
                        {isSelected && <Ionicons name="checkmark-circle" size={16} color={colors.primary} />}
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 16 }]}>STT TRANSCRIBER PROVIDER</Text>
                <View style={styles.modelsCol}>
                  {STT_PROVIDERS.map((stt) => {
                    const isSelected = sttProvider === stt.id;
                    return (
                      <Pressable
                        key={stt.id}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setSttProvider(stt.id);
                        }}
                        style={[
                          styles.modelSelectCard,
                          {
                            backgroundColor: isSelected ? colors.primaryLight : colors.surfaceAlt,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.modelSelectTitle, { color: isSelected ? colors.primary : colors.text }]}>
                            {stt.name}
                          </Text>
                          <Text style={[styles.modelSelectDesc, { color: colors.textSecondary }]}>
                            {stt.desc}
                          </Text>
                        </View>
                        {isSelected && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          )}

          {/* TAB 3: VOICE (TTS) */}
          {activeTab === "voice" && (
            <View style={styles.sectionWrap}>
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.sectionHeading, { color: colors.text }]}>Voice & Tone Synthesizer</Text>

                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>FEATURED VOICE CATALOG</Text>
                <View style={styles.voiceGrid}>
                  {FEATURED_VOICES.map((v) => {
                    const isSelected = selectedVoice === v.id;
                    return (
                      <Pressable
                        key={v.id}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setSelectedVoice(v.id);
                          setTtsProvider(v.provider.toLowerCase());
                        }}
                        style={[
                          styles.voiceCard,
                          {
                            backgroundColor: isSelected ? colors.primaryLight : colors.surfaceAlt,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <View style={styles.voiceHeaderRow}>
                          <View style={[styles.voiceAvatar, { backgroundColor: v.color }]}>
                            <Text style={styles.voiceAvatarText}>{v.name.slice(0, 1)}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.voiceName, { color: colors.text }]}>{v.name}</Text>
                            <Text style={[styles.voiceSub, { color: colors.textSecondary }]}>
                              {v.provider} · {v.gender}
                            </Text>
                          </View>
                          {isSelected && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
                        </View>
                        <View style={styles.voiceTagWrap}>
                          <Text style={[styles.voiceTagText, { color: colors.textSecondary }]}>{v.tag}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Voice Speed */}
                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 18 }]}>
                  SPEAKING SPEED ({voiceSpeed}x)
                </Text>
                <View style={styles.tempRow}>
                  {[
                    { val: 0.85, label: "0.85x (Calm)" },
                    { val: 1.0, label: "1.0x (Natural)" },
                    { val: 1.15, label: "1.15x (Brisk)" },
                  ].map((s) => (
                    <Pressable
                      key={s.val}
                      onPress={() => setVoiceSpeed(s.val)}
                      style={[
                        styles.tempBtn,
                        {
                          backgroundColor: voiceSpeed === s.val ? colors.buttonPrimary : colors.surfaceAlt,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: voiceSpeed === s.val ? colors.buttonPrimaryForeground : colors.text, fontSize: 12, fontWeight: "600" }}>
                        {s.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* TAB 4: TELEPHONY & FLOW */}
          {activeTab === "telephony" && (
            <View style={styles.sectionWrap}>
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.sectionHeading, { color: colors.text }]}>Telephony & Handoff Controls</Text>

                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  HUMAN CALL TRANSFER NUMBER (OPTIONAL)
                </Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surfaceAlt, color: colors.text, borderColor: colors.border }]}
                  value={transferNumber}
                  onChangeText={setTransferNumber}
                  placeholder="+919876543210 (Forward caller to real agent)"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="phone-pad"
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>
                  END-OF-CALL WEBHOOK URL (OPTIONAL)
                </Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surfaceAlt, color: colors.text, borderColor: colors.border }]}
                  value={webhookUrl}
                  onChangeText={setWebhookUrl}
                  placeholder="https://your-crm.com/api/voice-webhook"
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="none"
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>
                  SILENCE PROMPT TIMEOUT ({silenceTimeout}s)
                </Text>
                <View style={styles.tempRow}>
                  {[3, 5, 8].map((sec) => (
                    <Pressable
                      key={sec}
                      onPress={() => setSilenceTimeout(sec)}
                      style={[
                        styles.tempBtn,
                        {
                          backgroundColor: silenceTimeout === sec ? colors.buttonPrimary : colors.surfaceAlt,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: silenceTimeout === sec ? colors.buttonPrimaryForeground : colors.text, fontSize: 12, fontWeight: "600" }}>
                        {sec} Seconds
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 14 }]}>
                  MAX CALL DURATION ({Math.floor(maxDurationSeconds / 60)} Mins)
                </Text>
                <View style={styles.tempRow}>
                  {[
                    { sec: 300, label: "5 Mins" },
                    { sec: 600, label: "10 Mins" },
                    { sec: 1200, label: "20 Mins" },
                  ].map((d) => (
                    <Pressable
                      key={d.sec}
                      onPress={() => setMaxDurationSeconds(d.sec)}
                      style={[
                        styles.tempBtn,
                        {
                          backgroundColor: maxDurationSeconds === d.sec ? colors.buttonPrimary : colors.surfaceAlt,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: maxDurationSeconds === d.sec ? colors.buttonPrimaryForeground : colors.text, fontSize: 12, fontWeight: "600" }}>
                        {d.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* Bottom Save Action Button */}
          <Pressable
            disabled={!name.trim() || !prompt.trim() || isLoading}
            onPress={handleSave}
            style={[styles.saveBtn, { backgroundColor: colors.buttonPrimary }, (!name.trim() || !prompt.trim() || isLoading) && { opacity: 0.5 }]}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.buttonPrimaryForeground} />
            ) : (
              <>
                <Ionicons name="cloud-upload" size={18} color={colors.buttonPrimaryForeground} />
                <Text style={[styles.saveBtnText, { color: colors.buttonPrimaryForeground }]}>
                  {initialAgent ? "Update Assistant" : "Save & Deploy Assistant"}
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.button,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '500',
    letterSpacing: -0.5, lineHeight: 36 },
  headerSubtitle: {
    fontSize: 12.5,
    fontWeight: "500",
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: HOME_RADIUS.button,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  tabRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tabItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
  },
  tabItemText: {
    fontSize: 12,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  sectionWrap: {
    gap: 14,
  },
  card: {
    borderRadius: HOME_RADIUS.large,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  textInput: {
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  providerPill: {
    width: "48.5%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
  },
  providerPillText: {
    fontSize: 13,
    fontWeight: "700",
  },
  miniBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: HOME_RADIUS.button,
  },
  miniBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  modelsCol: {
    gap: 8,
  },
  modelSelectCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    gap: 10,
  },
  modelSelectTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  modelSelectDesc: {
    fontSize: 11.5,
    fontWeight: "500",
    marginTop: 2,
  },
  tempRow: {
    flexDirection: "row",
    gap: 8,
  },
  tempBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
  },
  generatorRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  generatorInput: {
    flex: 1,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12.5,
  },
  generateBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#6366F1",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: HOME_RADIUS.sm,
  },
  generateBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  promptTextArea: {
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 12.5,
    height: 120,
    textAlignVertical: "top",
  },
  langGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  langCard: {
    width: "48.5%",
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    gap: 8,
  },
  langLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
  },
  voiceGrid: {
    gap: 8,
  },
  voiceCard: {
    borderRadius: HOME_RADIUS.card,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  voiceHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  voiceAvatar: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  voiceAvatarText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },
  voiceName: {
    fontSize: 13,
    fontWeight: "700",
  },
  voiceSub: {
    fontSize: 13,
    fontWeight: "500",
  },
  voiceTagWrap: {
    paddingTop: 2,
  },
  voiceTagText: {
    fontSize: 10.5,
    fontWeight: "600",
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    padding: 12,
    borderRadius: HOME_RADIUS.button,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: '#6D3CF5',
    paddingVertical: 14,
    borderRadius: HOME_RADIUS.sm,
    minHeight: 50,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
