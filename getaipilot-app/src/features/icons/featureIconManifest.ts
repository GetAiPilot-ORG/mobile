import { AppIconName, AppIconTone } from '../../components/AppIcon';

export type FeatureIconName =
  | 'plan'
  | 'security'
  | 'referral'
  | 'voice'
  | 'forms'
  | 'links'
  | 'pages'
  | 'designs'
  | 'events'
  | 'files'
  | 'qr'
  | 'analytics'
  | 'devices'
  | 'billing'
  | 'network'
  | 'ai-speech';

export interface FeatureAssetSpec {
  name: FeatureIconName;
  lightAsset: any | null;
  darkAsset: any | null;
  fallbackIcon: AppIconName;
  fallbackTone: AppIconTone;
  recommendedSizes: number[];
  exportNames?: string[];
  generationPrompt?: string;
}

/**
 * Single manifest for all Tier 1 3D Feature icons (light/dark variants,
 * Tier 2 fallbacks, and ready-to-use image generation prompts for missing PNGs).
 */
export const FEATURE_ICON_MANIFEST: Record<FeatureIconName, FeatureAssetSpec> = {
  plan: {
    name: 'plan',
    lightAsset: null,
    darkAsset: null,
    fallbackIcon: 'shield',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
    exportNames: [
      'assets/icons/feature-plan.png (512x512)',
      'assets/icons/feature-plan@2x.png (1024x1024)',
      'assets/icons/feature-plan@3x.png (1536x1536)',
    ],
    generationPrompt:
      'Glossy 3D sculpted faceted amethyst gem crest, soft rounded edges, translucent brand purple (#6C55C5) core with subtle lavender specular highlight and soft warm gold rim accent, three-quarter isometric front view, soft studio lighting, subtle soft contact shadow underneath, isolated on transparent background, 512x512 PNG, matching Apple-style 3D SaaS product icons.',
  },
  security: {
    name: 'security',
    lightAsset: null,
    darkAsset: null,
    fallbackIcon: 'security',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
    exportNames: [
      'assets/icons/feature-security.png (512x512)',
      'assets/icons/feature-security@2x.png (1024x1024)',
      'assets/icons/feature-security@3x.png (1536x1536)',
    ],
    generationPrompt:
      'Glossy 3D rounded shield with a recessed metallic emerald-green checkmark badge in the center, smooth satin-matte brand purple (#6C55C5) body with crisp white specular rim highlight, three-quarter isometric front view, soft studio lighting, subtle drop shadow, transparent background, 512x512 PNG.',
  },
  referral: {
    name: 'referral',
    lightAsset: require('../../../assets/images/referral-lift-hero.png'),
    darkAsset: require('../../../assets/images/referral-lift-hero.png'),
    fallbackIcon: 'gift',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
    exportNames: [
      'assets/icons/feature-referral.png (512x512)',
      'assets/icons/feature-referral@2x.png (1024x1024)',
      'assets/icons/feature-referral@3x.png (1536x1536)',
    ],
    generationPrompt:
      'Glossy 3D rounded gift box in frosted lavender-white with a satin brand purple (#6C55C5) ribbon and soft coral-amber bow accent, three-quarter isometric front view, soft studio lighting, subtle contact shadow, transparent background, 512x512 PNG.',
  },
  voice: {
    name: 'voice',
    lightAsset: require('../../../assets/images/products/voice.webp'),
    darkAsset: require('../../../assets/images/products/voice.webp'),
    fallbackIcon: 'mic',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  forms: {
    name: 'forms',
    lightAsset: require('../../../assets/icons/quick-form.webp'),
    darkAsset: require('../../../assets/icons/quick-form.webp'),
    fallbackIcon: 'file',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  links: {
    name: 'links',
    lightAsset: require('../../../assets/icons/link-shortner.webp'),
    darkAsset: require('../../../assets/icons/link-shortner.webp'),
    fallbackIcon: 'link',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  pages: {
    name: 'pages',
    lightAsset: require('../../../assets/icons/bio-template.webp'),
    darkAsset: require('../../../assets/icons/bio-template.webp'),
    fallbackIcon: 'phone',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  designs: {
    name: 'designs',
    lightAsset: require('../../../assets/icons/my-design.webp'),
    darkAsset: require('../../../assets/icons/my-design.webp'),
    fallbackIcon: 'paintbrush',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  events: {
    name: 'events',
    lightAsset: require('../../../assets/icons/event-links.webp'),
    darkAsset: require('../../../assets/icons/event-links.webp'),
    fallbackIcon: 'calendar-event',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  files: {
    name: 'files',
    lightAsset: require('../../../assets/icons/file-linker.webp'),
    darkAsset: require('../../../assets/icons/file-linker.webp'),
    fallbackIcon: 'folder',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  qr: {
    name: 'qr',
    lightAsset: require('../../../assets/icons/QR-code.webp'),
    darkAsset: require('../../../assets/icons/QR-code.webp'),
    fallbackIcon: 'qr',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  analytics: {
    name: 'analytics',
    lightAsset: null,
    darkAsset: null,
    fallbackIcon: 'activity',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
    exportNames: [
      'assets/icons/feature-analytics.png (512x512)',
      'assets/icons/feature-analytics@2x.png (1024x1024)',
      'assets/icons/feature-analytics@3x.png (1536x1536)',
    ],
    generationPrompt:
      'Glossy 3D rounded bar chart card with 3 ascending bars in brand purple (#6C55C5) and sky-blue accent, smooth glassmorphic backplate, three-quarter isometric view, soft studio lighting, transparent background, 512x512 PNG.',
  },
  devices: {
    name: 'devices',
    lightAsset: null,
    darkAsset: null,
    fallbackIcon: 'phone',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
    exportNames: [
      'assets/icons/feature-devices.png (512x512)',
      'assets/icons/feature-devices@2x.png (1024x1024)',
      'assets/icons/feature-devices@3x.png (1536x1536)',
    ],
    generationPrompt:
      'Glossy 3D sleek smartphone overlapping a rounded laptop frame in satin silver and brand purple (#6C55C5) screen glow, three-quarter isometric view, soft studio lighting, transparent background, 512x512 PNG.',
  },
  billing: {
    name: 'billing',
    lightAsset: null,
    darkAsset: null,
    fallbackIcon: 'credit-card',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
    exportNames: [
      'assets/icons/feature-billing.png (512x512)',
      'assets/icons/feature-billing@2x.png (1024x1024)',
      'assets/icons/feature-billing@3x.png (1536x1536)',
    ],
    generationPrompt:
      'Glossy 3D floating payment card in brand purple (#6C55C5) with a brushed gold EMV chip and soft translucent glass edge, three-quarter isometric view, soft studio lighting, transparent background, 512x512 PNG.',
  },
  network: {
    name: 'network',
    lightAsset: require('../../../assets/images/network.webp'),
    darkAsset: require('../../../assets/images/network.webp'),
    fallbackIcon: 'wifi',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
  'ai-speech': {
    name: 'ai-speech',
    lightAsset: require('../../../assets/icons/ai-speech.webp'),
    darkAsset: require('../../../assets/icons/ai-speech.webp'),
    fallbackIcon: 'mic',
    fallbackTone: 'active',
    recommendedSizes: [44, 48, 56],
  },
};
