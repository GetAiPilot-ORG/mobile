import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

const isProduction = process.env.NODE_ENV === 'production';
const bffRootEnvDir = path.resolve(__dirname, '../..');
if (isProduction) {
  dotenv.config({ path: path.resolve(bffRootEnvDir, '.env.production') });
  dotenv.config({ path: path.resolve(process.cwd(), '.env.production') });
}
dotenv.config({ path: path.resolve(bffRootEnvDir, '.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_ISSUER: z.string().default('getaipilot-bff'),
  JWT_AUDIENCE: z.string().default('getaipilot-mobile'),

  // Supabase Production Identity Hub
  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  // Live Product Service Endpoints
  SOCIAL_SERVICE_URL: z.string().url(),
  VOICE_SERVICE_URL: z.string().url(),
  WHATSAPP_SERVICE_URL: z.string().url(),
  TELEGRAM_SERVICE_URL: z.string().url(),
  CRM_BASE_URL: z.string().url(),

  // Service Databases & Token Bridges
  CRM_SUPABASE_URL: z.string().url().default('https://hhieilvvechtdhhfjomn.supabase.co'),
  CRM_SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  VOICE_SUPABASE_URL: z.string().url().default('https://gkyilicraflkgcfgqypc.supabase.co'),
  VOICE_SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SOCIAL_SUPABASE_URL: z.string().url().default('https://oqaysrnncwbtrujnxsdo.supabase.co'),
  SOCIAL_SUPABASE_ANON_KEY: z.string().optional(),
  SOCIAL_SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  TOKEN_ENCRYPTION_KEY: z.string().optional(),
  WEB_APP_URL: z.string().url().default('https://getaipilot.in'),
  ALLOWED_WEB_ORIGINS: z
    .string()
    .default('https://getaipilot.in,https://app.getaipilot.in,https://social.getaipilot.in,https://app.getaipilot.com'),
  ALLOWED_CORS_ORIGINS: z
    .string()
    .default('https://getaipilot.in,https://app.getaipilot.in,https://social.getaipilot.in,https://app.getaipilot.com'),
  WEBVIEW_AUTH_CODE_TTL_SECONDS: z.coerce.number().int().min(30).max(600).default(300),
  RAZORPAY_KEY_ID: z.string().default(''),
  RAZORPAY_KEY_SECRET: z.string().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(''),
  INTERNAL_REALTIME_SECRET: z.string().default(''),
  VOMYRA_API_KEY: z.string().optional(),
  VOMYRA_BASE_URL: z.string().url().default('https://api.vomyra.com'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.1-flash-lite'),
  REDIS_URL: z.string().default('redis://127.0.0.1:6379'),
});

export const env = envSchema.parse(process.env);

if (env.NODE_ENV === 'production' && !env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('SUPABASE_SERVICE_ROLE_KEY is required in production');
}
if (env.TOKEN_ENCRYPTION_KEY && env.TOKEN_ENCRYPTION_KEY.length !== 32) {
  throw new Error('TOKEN_ENCRYPTION_KEY must be exactly 32 characters when configured');
}
