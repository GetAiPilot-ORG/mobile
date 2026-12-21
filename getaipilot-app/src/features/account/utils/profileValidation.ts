export interface ProfileValidationResult {
  isValid: boolean;
  error?: string;
}

export const PROFILE_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

export const PROFILE_PHONE_ALLOWED_CHARS_REGEX = /^[+\d\s\-().]+$/;
export const PROFILE_PHONE_INDIAN_REGEX = /^(?:\+?91)?[6-9]\d{9}$/;
export const PROFILE_PHONE_E164_REGEX = /^\+[1-9]\d{6,14}$/;
export const PROFILE_PHONE_LOCAL_REGEX = /^[2-9]\d{9,14}$/;
export const REPEATED_DIGITS_REGEX = /^(\d)\1+$/;

const COMMON_EMAIL_DOMAIN_TYPOS = new Set([
  'gamil.com',
  'gaml.com',
  'gmai.com',
  'gmal.com',
  'gmail.co',
  'gmail.con',
  'yaho.com',
  'yahooo.com',
  'yahom.com',
  'hotmai.com',
  'hotmal.com',
  'outlok.com',
]);

interface ValidateOptions {
  required?: boolean;
}

/**
 * Validates a profile / backup / billing email address using regex.
 */
export function validateProfileEmail(
  rawEmail: string,
  options: ValidateOptions = {}
): ProfileValidationResult {
  const trimmed = rawEmail.trim().toLowerCase();
  if (!trimmed) {
    return options.required
      ? { isValid: false, error: 'Email address is required.' }
      : { isValid: true };
  }

  if (!PROFILE_EMAIL_REGEX.test(trimmed)) {
    return {
      isValid: false,
      error: 'Enter a valid email address (e.g. user@domain.com).',
    };
  }

  const domain = trimmed.split('@')[1];
  if (domain && COMMON_EMAIL_DOMAIN_TYPOS.has(domain)) {
    return {
      isValid: false,
      error: 'Please check the email domain spelling (e.g. gmail.com).',
    };
  }

  return { isValid: true };
}

/**
 * Validates a profile phone number (local 10-15 digit or +country code) using regex.
 */
export function validateProfilePhone(
  rawPhone: string,
  options: ValidateOptions = {}
): ProfileValidationResult {
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return options.required
      ? { isValid: false, error: 'Phone number is required.' }
      : { isValid: true };
  }

  if (!PROFILE_PHONE_ALLOWED_CHARS_REGEX.test(trimmed)) {
    return {
      isValid: false,
      error: 'Phone number can only contain digits, spaces, +, -, and ().',
    };
  }

  if (trimmed.indexOf('+') > 0 || (trimmed.match(/\+/g)?.length ?? 0) > 1) {
    return {
      isValid: false,
      error: 'Use "+" only once at the start of the country code.',
    };
  }

  const compact = trimmed.replace(/[\s\-().]/g, '');
  const digits = compact.replace(/\D/g, '');

  if (!digits || REPEATED_DIGITS_REGEX.test(digits)) {
    return {
      isValid: false,
      error: 'Enter a valid phone number.',
    };
  }

  if (compact.startsWith('+91') || (!compact.startsWith('+') && compact.length === 12 && compact.startsWith('91'))) {
    if (!PROFILE_PHONE_INDIAN_REGEX.test(compact)) {
      return {
        isValid: false,
        error: 'Indian phone number must be 10 digits starting with 6, 7, 8, or 9.',
      };
    }
    return { isValid: true };
  }

  if (compact.startsWith('+')) {
    if (!PROFILE_PHONE_E164_REGEX.test(compact)) {
      return {
        isValid: false,
        error: 'Enter a valid phone number with country code (7–15 digits).',
      };
    }
    return { isValid: true };
  }

  if (!PROFILE_PHONE_LOCAL_REGEX.test(digits)) {
    return {
      isValid: false,
      error: 'Enter a valid phone number (10 to 15 digits).',
    };
  }

  return { isValid: true };
}
