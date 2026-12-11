import { Platform } from 'react-native';
import * as ExpoHaptics from 'expo-haptics';

export {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  AndroidHaptics,
} from 'expo-haptics';

/**
 * Trigger impact haptic feedback safely without throwing when native
 * ExpoHaptics is unavailable (e.g. Web or Android builds without ExpoHaptics).
 */
export async function impactAsync(
  style: ExpoHaptics.ImpactFeedbackStyle = ExpoHaptics.ImpactFeedbackStyle.Medium,
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await ExpoHaptics.impactAsync(style);
  } catch {
    // Ignore UnavailabilityError when native ExpoHaptics module is not linked
  }
}

/**
 * Trigger notification haptic feedback safely without throwing when native
 * ExpoHaptics is unavailable.
 */
export async function notificationAsync(
  type: ExpoHaptics.NotificationFeedbackType = ExpoHaptics.NotificationFeedbackType.Success,
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await ExpoHaptics.notificationAsync(type);
  } catch {
    // Ignore UnavailabilityError when native ExpoHaptics module is not linked
  }
}

/**
 * Trigger selection haptic feedback safely without throwing when native
 * ExpoHaptics is unavailable.
 */
export async function selectionAsync(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await ExpoHaptics.selectionAsync();
  } catch {
    // Ignore UnavailabilityError when native ExpoHaptics module is not linked
  }
}

/**
 * Trigger Android haptics safely without throwing when native
 * ExpoHaptics is unavailable.
 */
export async function performAndroidHapticsAsync(
  type: ExpoHaptics.AndroidHaptics,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await ExpoHaptics.performAndroidHapticsAsync(type);
  } catch {
    // Ignore UnavailabilityError when native ExpoHaptics module is not linked
  }
}
