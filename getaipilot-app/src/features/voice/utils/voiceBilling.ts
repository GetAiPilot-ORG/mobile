import { QueryClient } from '@tanstack/react-query';
import {
  VOICE_WEB_BASE_URL,
  VOICE_PHONE_NUMBERS_URL,
  openVoiceHandoff,
  openVoicePhoneNumbersSSO,
} from './voiceHandoff';

export const VOICE_WEB_BILLING_URL = `${VOICE_WEB_BASE_URL}/dashboard/billing`;
export {
  VOICE_WEB_BASE_URL,
  VOICE_PHONE_NUMBERS_URL,
  openVoiceHandoff,
  openVoicePhoneNumbersSSO,
};

/**
 * Opens VoicePilot web billing dashboard via authenticated BFF SSO handoff.
 * Refetches Voice telemetry and subscriptions upon browser closure.
 */
export async function openVoiceWebBilling(
  queryClient?: QueryClient,
  isDark: boolean = false
) {
  return openVoiceHandoff(VOICE_WEB_BILLING_URL, queryClient, isDark);
}
