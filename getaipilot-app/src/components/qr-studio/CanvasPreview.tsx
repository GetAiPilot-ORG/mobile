import React, { useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { CanvasConfig, CanvasTemplateId, QRStyles, QRType } from './types';
import { buildCanvasHtml } from './htmlCanvasRenderer';
import { useTheme, getColors } from '@/theme';

interface CanvasPreviewProps {
  canvasId: CanvasTemplateId;
  config: CanvasConfig;
  styles: QRStyles;
  qrContent: string;
  qrType: QRType;
  title: string;
  onSaveToDashboard: () => Promise<void>;
  isSaving: boolean;
  isSaved: boolean;
}

export const CanvasPreview: React.FC<CanvasPreviewProps> = ({
  canvasId,
  config,
  styles: qrStyles,
  qrContent,
  title,
  onSaveToDashboard,
  isSaving,
  isSaved,
}) => {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [isExporting, setIsExporting] = useState(false);
  const [canvasHeight, setCanvasHeight] = useState<number>(580);

  const webViewRef = useRef<any>(null);

  const htmlContent = useMemo(() => {
    return buildCanvasHtml(canvasId, config, qrStyles, qrContent);
  }, [canvasId, config, qrStyles, qrContent]);

  const handleExportCanvas = () => {
    setIsExporting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });

    webViewRef.current?.injectJavaScript(`
      if (typeof window.exportCanvas === 'function') {
        window.exportCanvas(3);
      } else {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'EXPORT_ERROR',
          error: 'Export engine not loaded yet. Please wait a second and retry.'
        }));
      }
      true;
    `);
  };

  const handleWebViewMessage = async (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'CANVAS_HEIGHT' && typeof data.height === 'number') {
        const clamped = Math.max(420, Math.min(820, Math.ceil(data.height)));
        setCanvasHeight(clamped);
        return;
      }
      if (data.type === 'EXPORT_SUCCESS' && data.dataUrl) {
        const base64Data = data.dataUrl.replace(/^data:image\/png;base64,/, '');
        const filename = `${title.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'qr-standee'}-300dpi.png`;
        const fileUri = `${FileSystem.cacheDirectory}${filename}`;

        await FileSystem.writeAsStringAsync(fileUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'image/png',
            dialogTitle: 'Download 300 DPI Standee Print',
          });
        } else {
          Alert.alert('Success', 'Standee PNG saved to cache.');
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
      } else if (data.type === 'EXPORT_ERROR') {
        Alert.alert('Export Error', data.error || 'Failed to render 300 DPI image');
      }
    } catch (err: any) {
      console.warn('[CanvasPreview] Error processing WebView message:', err);
    } finally {
      if (event.nativeEvent.data && !event.nativeEvent.data.includes('CANVAS_HEIGHT')) {
        setIsExporting(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* Main Preview Viewport */}
      <View
        style={[
          styles.viewportCard,
          {
            backgroundColor: isDark ? '#14131C' : '#F1F5F9',
            borderColor: colors.border,
          },
        ]}
      >
        <View style={[styles.webViewContainer, { height: canvasHeight }]}>
          <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: htmlContent }}
            onMessage={handleWebViewMessage}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            style={styles.webView}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
          />
        </View>
      </View>

      {/* Primary Action Buttons Deck */}
      <View style={styles.actionDeck}>
        <Pressable
          style={[
            styles.downloadBtn,
            { backgroundColor: '#0A4737' },
            isExporting && { opacity: 0.7 },
          ]}
          onPress={handleExportCanvas}
          disabled={isExporting}
        >
          {isExporting ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.downloadBtnText}>Rendering 300 DPI Standee...</Text>
            </>
          ) : (
            <>
              <Ionicons name="cloud-download-outline" size={20} color="#FFFFFF" />
              <Text style={styles.downloadBtnText}>
                Download Print Canvas (300 DPI PNG)
              </Text>
            </>
          )}
        </Pressable>

        <Pressable
          style={[
            styles.saveBtn,
            {
              backgroundColor: isSaved
                ? isDark
                  ? '#143126'
                  : '#ECFDF5'
                : isDark
                  ? '#222030'
                  : '#FFFFFF',
              borderColor: isSaved ? '#0A4737' : colors.border,
            },
          ]}
          onPress={onSaveToDashboard}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#0A4737" />
          ) : (
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isSaved ? '#0A4737' : colors.foreground}
            />
          )}
          <Text
            style={[
              styles.saveBtnText,
              {
                color: isSaved ? '#0A4737' : colors.foreground,
                fontWeight: isSaved ? '800' : '600',
              },
            ]}
          >
            {isSaved ? 'Saved to Dashboard' : 'Save to Dashboard'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
    gap: 12,
  },
  viewportCard: {
    borderRadius: 24,
    borderWidth: 1,
    minHeight: 460,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 8,
  },
  webViewContainer: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  actionDeck: {
    gap: 10,
    marginTop: 4,
  },
  downloadBtn: {
    height: 50,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  downloadBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  saveBtn: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: {
    fontSize: 13,
  },
});
