import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useTheme, getColors, HOME_RADIUS } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "@/utils/haptics";

interface KycRequestModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    businessName: string;
    documentType: string;
    idNumber: string;
    comments?: string;
  }) => Promise<void>;
  isLoading: boolean;
}

const DOC_TYPES = [
  "GST Certificate",
  "Company Incorporation Certificate",
  "Aadhaar / Passport of Director",
  "PAN Card of Enterprise",
];

export const KycRequestModal: React.FC<KycRequestModalProps> = ({
  visible,
  onClose,
  onSubmit,
  isLoading,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [businessName, setBusinessName] = useState("");
  const [documentType, setDocumentType] = useState(DOC_TYPES[0]);
  const [idNumber, setIdNumber] = useState("");
  const [comments, setComments] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!businessName.trim()) {
      setError("Please enter your registered Business / Organization name.");
      return;
    }
    if (!idNumber.trim()) {
      setError(
        "Please provide the identification number / GSTIN for verification.",
      );
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await onSubmit({
        businessName: businessName.trim(),
        documentType,
        idNumber: idNumber.trim(),
        comments: comments.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to submit KYC verification request.");
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.container,
          isDark ? styles.containerDark : styles.containerLight,
        ]}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            isDark ? styles.headerDark : styles.headerLight,
          ]}
        >
          <View>
            <Text style={[styles.headerTitle, isDark && styles.textDark]}>
              Business KYC Verification
            </Text>
            <Text style={styles.headerSubtitle}>
              Mandatory for Dedicated Indian Virtual Numbers
            </Text>
          </View>
          <Pressable
            style={[
              styles.closeBtn,
              isDark ? styles.closeBtnDark : styles.closeBtnLight,
            ]}
            onPress={onClose}
          >
            <Ionicons
              name="close"
              size={20}
              color={isDark ? "#F0EEF8" : "#202027"}
            />
          </Pressable>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {error && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Compliance Notice Card */}
          <View
            style={[
              styles.noticeCard,
              isDark ? styles.noticeCardDark : styles.noticeCardLight,
            ]}
          >
            <Ionicons name="shield-checkmark" size={20} color="#8B5CF6" />
            <Text style={[styles.noticeText, isDark && styles.textDark]}>
              As per DoT & TRAI regulations, all dedicated telecalling lines
              require enterprise identity verification before active outbound
              calling is unlocked.
            </Text>
          </View>

          {/* Business Name Field */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>LEGAL BUSINESS NAME</Text>
            <TextInput
              style={[
                styles.input,
                isDark ? styles.inputDark : styles.inputLight,
              ]}
              placeholder="e.g. Acme Technologies Private Limited"
              placeholderTextColor="#8E8E93"
              value={businessName}
              onChangeText={setBusinessName}
            />
          </View>

          {/* Document Type Selector */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>VERIFICATION DOCUMENT TYPE</Text>
            <View style={styles.docOptionsGrid}>
              {DOC_TYPES.map((dt) => {
                const isSelected = documentType === dt;
                return (
                  <Pressable
                    key={dt}
                    style={[
                      styles.docChip,
                      isDark ? styles.docChipDark : styles.docChipLight,
                      isSelected && styles.docChipSelected,
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setDocumentType(dt);
                    }}
                  >
                    <Ionicons
                      name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                      size={14}
                      color={isSelected ? "#6D3CF5" : "#8E8E93"}
                    />
                    <Text
                      style={[
                        styles.docChipText,
                        isDark && styles.textDark,
                        isSelected && styles.docChipTextSelected,
                      ]}
                    >
                      {dt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Document ID Number */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>DOCUMENT / GSTIN NUMBER</Text>
            <TextInput
              style={[
                styles.input,
                isDark ? styles.inputDark : styles.inputLight,
              ]}
              placeholder="e.g. 29ABCDE1234F1Z5"
              placeholderTextColor="#8E8E93"
              autoCapitalize="characters"
              value={idNumber}
              onChangeText={setIdNumber}
            />
          </View>

          {/* Remarks */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>ADDITIONAL REMARKS (OPTIONAL)</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                isDark ? styles.inputDark : styles.inputLight,
              ]}
              placeholder="Authorized signatory details or notes..."
              placeholderTextColor="#8E8E93"
              multiline
              numberOfLines={3}
              value={comments}
              onChangeText={setComments}
            />
          </View>

          {/* Submit Action */}
          <Pressable
            style={[styles.submitButton, { backgroundColor: colors.buttonPrimary }, isLoading && styles.btnDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.buttonPrimaryForeground} />
            ) : (
              <>
                <Ionicons
                  name="checkmark-done-circle"
                  size={18}
                  color={colors.buttonPrimaryForeground}
                />
                <Text style={[styles.submitBtnText, { color: colors.buttonPrimaryForeground }]}>Submit KYC Application</Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  containerLight: { backgroundColor: "#F5F3FB" },
  containerDark: { backgroundColor: "#14131B" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 38 : 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLight: { backgroundColor: "#FFFFFF", borderBottomColor: "#E9E6F2" },
  headerDark: { backgroundColor: "#252230", borderBottomColor: "#2E2B3F" },
  headerTitle: { fontSize: 20, fontWeight: '700', lineHeight: 26, letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 13, color: "#65656B", marginTop: 2 },
  textDark: { color: "#F0EEF8" },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: HOME_RADIUS.button,
    justifyContent: "center",
    alignItems: "center",
  },
  closeBtnLight: { backgroundColor: "#E9E6F2" },
  closeBtnDark: { backgroundColor: "#2E2B3F" },
  content: { flex: 1 },
  contentContainer: { padding: 16, gap: 16, paddingBottom: 40 },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    padding: 12,
    borderRadius: HOME_RADIUS.card,
  },
  errorText: { color: "#EF4444", fontSize: 12.5, fontWeight: "600", flex: 1 },
  noticeCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: HOME_RADIUS.large,
    borderWidth: 0},
  noticeCardLight: { backgroundColor: "#F3EFFE", borderColor: "#DDD6FE" },
  noticeCardDark: {
    backgroundColor: "rgba(139, 92, 246, 0.1)",
    borderColor: "rgba(139, 92, 246, 0.2)",
  },
  noticeText: { fontSize: 12, color: "#1E40AF", lineHeight: 17, flex: 1 },
  fieldGroup: { gap: 6 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#65656B",
    letterSpacing: 0.5,
  },
  input: {
    height: 48,
    borderRadius: HOME_RADIUS.large,
    paddingHorizontal: 14,
    fontSize: 14,
    borderWidth: 0, minHeight: 48 },
  inputLight: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E9E6F2",
    color: "#202027",
  },
  inputDark: {
    backgroundColor: "#252230",
    borderColor: "#2E2B3F",
    color: "#F0EEF8",
  },
  textArea: { height: 80, paddingTop: 12, textAlignVertical: "top" },
  docOptionsGrid: { gap: 8 },
  docChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: HOME_RADIUS.button,
    borderWidth: 1.5,
  },
  docChipLight: { backgroundColor: "#FFFFFF", borderColor: "#E9E6F2" },
  docChipDark: { backgroundColor: "#252230", borderColor: "#2E2B3F" },
  docChipSelected: {
    borderColor: "#6D3CF5",
    backgroundColor: "rgba(109, 60, 245, 0.08)",
  },
  docChipText: { fontSize: 13, fontWeight: "500" },
  docChipTextSelected: { color: "#6D3CF5", fontWeight: "700" },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#6D3CF5",
    paddingVertical: 14,
    borderRadius: HOME_RADIUS.sm,
    marginTop: 8,
  },
  submitBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  btnDisabled: { opacity: 0.6 },
});
