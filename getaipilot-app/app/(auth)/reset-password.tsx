import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from '@/utils/haptics';
import { supabase } from '../../src/lib/supabase';
import { useAuthStore } from '../../src/core/store/authStore';
import { useTheme, getColors, HOME_RADIUS } from '@/theme';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    access_token?: string;
    refresh_token?: string;
    code?: string;
    token_hash?: string;
    token?: string;
    type?: string;
    error_description?: string;
    error?: string;
  }>();
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const syncSession = useAuthStore((s) => s.syncSession);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifyingSession, setVerifyingSession] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const sessionReadyRef = useRef(false);

  const parseUrlParams = (rawUrl: string | null | undefined) => {
    const extracted = new URLSearchParams();
    if (!rawUrl) return extracted;
    const qIdx = rawUrl.indexOf('?');
    const hIdx = rawUrl.indexOf('#');
    if (qIdx !== -1) {
      const qEnd = hIdx > qIdx ? hIdx : rawUrl.length;
      new URLSearchParams(rawUrl.slice(qIdx + 1, qEnd)).forEach((v, k) => extracted.set(k, v));
    }
    if (hIdx !== -1) {
      new URLSearchParams(rawUrl.slice(hIdx + 1)).forEach((v, k) => extracted.set(k, v));
    }
    return extracted;
  };

  const ensureRecoverySession = useCallback(
    async (urlOverride?: string): Promise<boolean> => {
      try {
        const rawUrl =
          urlOverride ??
          (Platform.OS === 'web' && typeof window !== 'undefined'
            ? window.location.href
            : await Linking.getInitialURL().catch(() => null));
        const urlParams = parseUrlParams(rawUrl);

        const errDesc =
          params.error_description ||
          params.error ||
          urlParams.get('error_description') ||
          urlParams.get('error');
        if (errDesc) {
          setFeedback({
            type: 'error',
            message: decodeURIComponent(String(errDesc).replace(/\+/g, ' ')),
          });
          return false;
        }

        const accessToken = params.access_token || urlParams.get('access_token');
        const refreshToken = params.refresh_token || urlParams.get('refresh_token') || '';
        const code = params.code || urlParams.get('code');
        const tokenHash =
          params.token_hash ||
          params.token ||
          urlParams.get('token_hash') ||
          urlParams.get('token');
        const otpType = (params.type || urlParams.get('type') || 'recovery') as any;

        if (accessToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: String(accessToken),
            refresh_token: String(refreshToken),
          });
          if (error) throw error;
          if (data?.session) {
            sessionReadyRef.current = true;
            setFeedback(null);
            return true;
          }
        }

        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(String(code));
          if (error) throw error;
          if (data?.session) {
            sessionReadyRef.current = true;
            setFeedback(null);
            return true;
          }
        }

        if (tokenHash) {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: String(tokenHash),
            type: otpType,
          });
          if (error) throw error;
          if (data?.session) {
            sessionReadyRef.current = true;
            setFeedback(null);
            return true;
          }
        }

        const { data: existing } = await supabase.auth.getSession();
        if (existing?.session) {
          sessionReadyRef.current = true;
          return true;
        }

        return false;
      } catch (err: any) {
        setFeedback({
          type: 'error',
          message:
            err?.message ||
            'Your reset link has expired or is invalid. Please request a new reset email.',
        });
        return false;
      }
    },
    [
      params.access_token,
      params.refresh_token,
      params.code,
      params.token_hash,
      params.token,
      params.type,
      params.error_description,
      params.error,
    ]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      setVerifyingSession(true);
      await ensureRecoverySession();
      if (mounted) setVerifyingSession(false);
    })();

    const sub = Linking.addEventListener('url', ({ url }) => {
      void ensureRecoverySession(url);
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [ensureRecoverySession]);

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(style);
    }
  };

  const isFormValid = password.length >= 6 && password === confirmPassword;

  const handleUpdatePassword = async () => {
    Keyboard.dismiss();
    setFeedback(null);

    if (password.length < 6) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      setFeedback({ type: 'error', message: 'Password must be at least 6 characters.' });
      return;
    }

    if (password !== confirmPassword) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      setFeedback({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const hasSession = sessionReadyRef.current || (await ensureRecoverySession());
      if (!hasSession) {
        throw new Error(
          'Your password reset session is missing or expired. Please request a new reset link.'
        );
      }

      const { data, error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setFeedback({
        type: 'success',
        message: 'Password updated successfully! Entering your workspace...',
      });

      // Synchronize session if user is returned
      if (data?.user) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session) {
          await syncSession({
            access_token: sessionData.session.access_token,
            refresh_token: sessionData.session.refresh_token,
            user: sessionData.session.user,
          });
        }
      }

      setTimeout(() => {
        router.replace('/(tabs)');
      }, 1500);
    } catch (err: any) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to update password. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, isDark && styles.containerDark]}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: isDark ? 'rgba(10, 132, 255, 0.15)' : '#E0F2FE' },
              ]}
            >
              <Ionicons name="key-outline" size={32} color="#0A84FF" />
            </View>
            <Text style={[styles.title, isDark && styles.titleDark]}>Set New Password</Text>
            <Text style={[styles.subtitle, isDark && styles.subtitleDark]}>
              Please choose a strong password with at least 6 characters.
            </Text>
          </View>

          {/* Feedback Banner */}
          {feedback && (
            <View
              style={[
                styles.feedbackBox,
                feedback.type === 'error' ? styles.feedbackError : styles.feedbackSuccess,
              ]}
            >
              <Ionicons
                name={feedback.type === 'error' ? 'alert-circle' : 'checkmark-circle'}
                size={18}
                color={feedback.type === 'error' ? '#EF4444' : '#10B981'}
              />
              <Text
                style={[
                  styles.feedbackText,
                  feedback.type === 'error' ? styles.feedbackTextError : styles.feedbackTextSuccess,
                ]}
              >
                {feedback.message}
              </Text>
            </View>
          )}

          <View style={styles.form}>
            {/* New Password */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, isDark && styles.labelDark]}>New Password</Text>
              <View
                style={[
                  styles.passwordInputContainer,
                  isDark && styles.passwordInputContainerDark,
                ]}
              >
                <TextInput
                  style={[styles.inputFlex, isDark && styles.inputTextDark]}
                  placeholder="Min. 6 characters"
                  placeholderTextColor={isDark ? '#6B7280' : '#777383'}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  autoCapitalize="none"
                />
                <Pressable
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={8}
                  style={styles.eyeBtn}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={isDark ? '#777383' : '#6B7280'}
                  />
                </Pressable>
              </View>
            </View>

            {/* Confirm Password */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, isDark && styles.labelDark]}>Confirm Password</Text>
              <TextInput
                style={[styles.input, isDark && styles.inputDark]}
                placeholder="Re-enter password"
                placeholderTextColor={isDark ? '#6B7280' : '#777383'}
                secureTextEntry={!showPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                autoCapitalize="none"
              />
            </View>

            {/* Submit Button */}
            <Pressable
              style={[
                styles.primaryBtn,
                (!isFormValid || loading || verifyingSession) && styles.disabledBtn,
              ]}
              onPress={handleUpdatePassword}
              disabled={!isFormValid || loading || verifyingSession}
            >
              {loading || verifyingSession ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Update Password & Sign In</Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => router.replace('/(auth)/forgot-password' as any)}
              style={styles.backLink}
            >
              <Text style={[styles.backLinkText, { color: colors.textSecondary }]}>
                Request a new reset link
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F3FB',
  },
  containerDark: {
    backgroundColor: '#000000',
  },
  scrollContent: {
    paddingHorizontal: 24,
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: HOME_RADIUS.large,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  titleDark: {
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 300,
  },
  subtitleDark: {
    color: '#777383',
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: HOME_RADIUS.card,
    marginBottom: 16,
    gap: 8,
  },
  feedbackError: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  feedbackSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  feedbackText: {
    fontSize: 13,
    flex: 1,
    fontWeight: '500',
  },
  feedbackTextError: {
    color: '#EF4444',
  },
  feedbackTextSuccess: {
    color: '#10B981',
  },
  form: {
    gap: 16,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  labelDark: {
    color: '#D1D5DB',
  },
  input: {
    height: 48,
    borderRadius: HOME_RADIUS.card,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9E6F2',
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#111827',
  },
  inputDark: {
    backgroundColor: '#252230',
    borderColor: '#3A3549',
    color: '#FFFFFF',
  },
  passwordInputContainer: {
    height: 48,
    borderRadius: HOME_RADIUS.card,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9E6F2',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInputContainerDark: {
    backgroundColor: '#252230',
    borderColor: '#3A3549',
  },
  inputFlex: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
  },
  inputTextDark: {
    color: '#FFFFFF',
  },
  eyeBtn: {
    padding: 4,
  },
  primaryBtn: {
    height: 48,
    backgroundColor: '#0A84FF',
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  backLink: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  backLinkText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});
