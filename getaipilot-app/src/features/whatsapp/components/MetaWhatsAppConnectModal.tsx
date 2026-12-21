import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as Haptics from '@/utils/haptics';
import { apiClient } from '../../../core/api/client';
import { useTheme, getColors } from '../../../theme';
import { HOME_RADIUS } from '@/theme';

interface MetaConnectConfig {
  appId: string;
  configId: string;
  redirectUri: string;
  hostedSignupUrl?: string;
  version?: string;
  sessionInfoVersion?: string;
}

interface MetaWhatsAppConnectModalProps {
  visible: boolean;
  onClose: () => void;
  onConnected?: () => void | Promise<void>;
}

const DEFAULT_META_CONFIG: MetaConnectConfig = {
  appId: '1459710399100167',
  configId: '1108075894853600',
  redirectUri: 'https://wb.getaipilot.in/wa-callback',
  version: 'v4',
  sessionInfoVersion: '3',
};

function buildMetaOAuthUrl(cfg: MetaConnectConfig): string {
  if (cfg.hostedSignupUrl && /^https:\/\//i.test(cfg.hostedSignupUrl)) {
    return cfg.hostedSignupUrl;
  }

  const extras = JSON.stringify({
    sessionInfoVersion: cfg.sessionInfoVersion || '3',
    version: cfg.version || 'v4',
  });

  const params = new URLSearchParams({
    app_id: cfg.appId,
    config_id: cfg.configId,
    extras,
  });

  return `https://business.facebook.com/messaging/whatsapp/onboard/?${params.toString()}`;
}

export const MetaWhatsAppConnectModal: React.FC<MetaWhatsAppConnectModalProps> = ({
  visible,
  onClose,
  onConnected,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [config, setConfig] = useState<MetaConnectConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [submittingCode, setSubmittingCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handledCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (!visible) {
      handledCodeRef.current = null;
      setSubmittingCode(false);
      setError(null);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoadingConfig(true);
      setError(null);
      try {
        const res = await apiClient.get<Partial<MetaConnectConfig>>(
          '/mobile/v1/whatsapp/connect/start'
        );
        if (cancelled) return;
        setConfig({
          appId: res?.appId || DEFAULT_META_CONFIG.appId,
          configId: res?.configId || DEFAULT_META_CONFIG.configId,
          redirectUri: res?.redirectUri || DEFAULT_META_CONFIG.redirectUri,
          hostedSignupUrl: res?.hostedSignupUrl,
          version: res?.version || DEFAULT_META_CONFIG.version,
          sessionInfoVersion:
            res?.sessionInfoVersion || DEFAULT_META_CONFIG.sessionInfoVersion,
        });
      } catch {
        if (!cancelled) {
          setConfig(DEFAULT_META_CONFIG);
        }
      } finally {
        if (!cancelled) {
          setLoadingConfig(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible]);

  const completeConnection = useCallback(
    async (
      code: string,
      redirectUri: string,
      wabaId?: string | null,
      phoneNumberId?: string | null
    ) => {
      if (handledCodeRef.current === code) return;
      handledCodeRef.current = code;
      setSubmittingCode(true);
      setError(null);

      try {
        const res = await apiClient.post<{
          success?: boolean;
          accounts?: any[];
          error?: string;
        }>('/mobile/v1/whatsapp/connect/callback', {
          code,
          redirect_uri: redirectUri,
          waba_id: wabaId || undefined,
          phone_number_id: phoneNumberId || undefined,
        });

        if (res?.success === false) {
          throw new Error(res.error || 'Failed to finalize WhatsApp connection.');
        }

        if (onConnected) {
          await onConnected();
        }
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        onClose();
        Alert.alert(
          'WhatsApp Connected',
          'Your WhatsApp Business account has been connected to GetAiPilot.'
        );
      } catch (err: any) {
        handledCodeRef.current = null;
        setError(err?.message || 'Failed to connect WhatsApp Business account.');
      } finally {
        setSubmittingCode(false);
      }
    },
    [onConnected, onClose]
  );

  const handleNavUrl = useCallback(
    (url: string): boolean => {
      const redirectUri = config?.redirectUri || DEFAULT_META_CONFIG.redirectUri;
      const isCallbackUrl =
        url.startsWith(redirectUri) ||
        url.startsWith('https://www.facebook.com/connect/login_success.html') ||
        url.includes('/wa-callback') ||
        (!url.includes('facebook.com') && !url.includes('fb.com') && /[?&#]code=/.test(url));

      if (!isCallbackUrl) {
        return true;
      }

      try {
        const parsed = new URL(url);
        const hashParams = new URLSearchParams(
          parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash
        );
        const code = parsed.searchParams.get('code') || hashParams.get('code');
        const errCode =
          parsed.searchParams.get('error_description') ||
          parsed.searchParams.get('error');
        const wabaId =
          parsed.searchParams.get('waba_id') || hashParams.get('waba_id');
        const phoneNumberId =
          parsed.searchParams.get('phone_number_id') ||
          hashParams.get('phone_number_id');

        if (errCode) {
          setError(decodeURIComponent(errCode));
          return false;
        }

        if (code) {
          const usedRedirectUri = url.startsWith(redirectUri) ? redirectUri : '';
          void completeConnection(code, usedRedirectUri, wabaId, phoneNumberId);
          return false;
        }
      } catch {}

      return false;
    },
    [config?.redirectUri, completeConnection]
  );

  if (!visible) return null;

  const oauthUrl = config ? buildMetaOAuthUrl(config) : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.card,
              borderBottomColor: isDark
                ? 'rgba(255,255,255,0.08)'
                : 'rgba(0,0,0,0.08)',
            },
          ]}
        >
          <View style={styles.headerLeft}>
            <View style={styles.metaBadge}>
              <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
                Connect WhatsApp Business
              </Text>
              <Text
                style={[styles.headerSubtitle, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                Official Meta Embedded Signup
              </Text>
            </View>
          </View>
          <Pressable
            cssInterop={false}
            onPress={onClose}
            hitSlop={8}
            style={[
              styles.closeBtn,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(0,0,0,0.05)',
              },
            ]}
          >
            <Ionicons name="close" size={19} color={colors.text} />
          </Pressable>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {loadingConfig || submittingCode ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#16A34A" />
            <Text style={[styles.statusText, { color: colors.text }]}>
              {submittingCode
                ? 'Finalizing your WhatsApp Business connection...'
                : 'Loading Meta Embedded Signup...'}
            </Text>
          </View>
        ) : Platform.OS === 'web' ? (
          <View style={styles.centerBox}>
            <View style={styles.webIconCircle}>
              <Ionicons name="logo-whatsapp" size={34} color="#16A34A" />
            </View>
            <Text style={[styles.webTitle, { color: colors.text }]}>
              Connect via Meta Business
            </Text>
            <Text style={[styles.webDesc, { color: colors.textSecondary }]}>
              Continue to Meta to authorize your WhatsApp Business Account and link your phone number.
            </Text>
            <Pressable
              cssInterop={false}
              onPress={() => {
                if (oauthUrl && typeof window !== 'undefined') {
                  window.open(oauthUrl, '_blank');
                }
              }}
              style={styles.webLaunchBtn}
            >
              <Ionicons name="logo-facebook" size={18} color="#FFFFFF" />
              <Text style={styles.webLaunchBtnText}>Continue with Meta</Text>
            </Pressable>
          </View>
        ) : oauthUrl ? (
          <WebView
            source={{ uri: oauthUrl }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            startInLoadingState
            scalesPageToFit={false}
            contentMode="mobile"
            injectedJavaScript={`
              (function() {
                try {
                  var meta = document.querySelector('meta[name="viewport"]');
                  if (!meta) {
                    meta = document.createElement('meta');
                    meta.name = 'viewport';
                    document.head.appendChild(meta);
                  }
                  meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
                } catch (e) {}
              })();
              true;
            `}
            onShouldStartLoadWithRequest={(req) => handleNavUrl(req.url)}
            onNavigationStateChange={(navState) => {
              if (navState?.url) {
                handleNavUrl(navState.url);
              }
            }}
            renderLoading={() => (
              <View style={styles.webviewLoading}>
                <ActivityIndicator size="large" color="#16A34A" />
              </View>
            )}
          />
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 16 : 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  metaBadge: {
    width: 36,
    height: 36,
    borderRadius: HOME_RADIUS.card,
    backgroundColor: 'rgba(22, 163, 74, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: HOME_RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 12,
    padding: 12,
    borderRadius: HOME_RADIUS.card,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#EF4444',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  webview: {
    flex: 1,
  },
  webviewLoading: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webIconCircle: {
    width: 68,
    height: 68,
    borderRadius: HOME_RADIUS.large,
    backgroundColor: 'rgba(22, 163, 74, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  webTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  webDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 8,
  },
  webLaunchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#16A34A',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: HOME_RADIUS.sm,
  },
  webLaunchBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
