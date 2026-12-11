import { Platform } from 'react-native';
import * as Haptics from '@/utils/haptics';

export type SoundType = 'click' | 'pop' | 'success' | 'radar';

type NativeAudioDispatcher = (type: SoundType, volume: number) => void;

export function registerNativeAudioBridge(_dispatcher: NativeAudioDispatcher) {
  return () => {};
}

/**
 * Feedback service with audio output disabled across all buttons/screens;
 * preserves optional native haptic feedback.
 */
class SoundFeedbackService {
  private isAudioEnabled = false;
  private isHapticsEnabled = true;
  private lastPlayTimestamp = 0;
  private minIntervalMs = 40;

  public setSoundEnabled(_enabled: boolean) {
    this.isAudioEnabled = false;
  }

  public setHapticsEnabled(enabled: boolean) {
    this.isHapticsEnabled = enabled;
  }

  public isSoundOn() {
    return this.isAudioEnabled;
  }

  public isHapticsOn() {
    return this.isHapticsEnabled;
  }

  public async play(
    type: SoundType = 'click',
    options?: {
      volume?: number;
      haptic?: boolean;
    }
  ) {
    const now = Date.now();
    if (now - this.lastPlayTimestamp < this.minIntervalMs) {
      return;
    }
    this.lastPlayTimestamp = now;

    // Preserve native haptic feedback without playing audio
    if (this.isHapticsEnabled && options?.haptic !== false && Platform.OS !== 'web') {
      try {
        switch (type) {
          case 'success':
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            break;
          case 'radar':
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            break;
          default:
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            break;
        }
      } catch {
        // Safe fallback
      }
    }
  }
}

export const soundService = new SoundFeedbackService();
