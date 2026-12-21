# GetAiPilot Icon System

GetAiPilot uses a strict **Two-Tier Icon System** plus one dedicated channel badge and one shared status pill.

## 1. `<FeatureIcon name size />` — Tier 1 (Feature & Hero Icons)
- **Where to use:** Plan cards, Security cards, Referral cards, Empty states, Tool grid cards (`Bio Templates`, `QuickForms`, `Link Shortener`, etc.), and modal heroes.
- **Appearance:** Glossy 3D illustrated asset (`44–56px`) sitting directly on the card with a gentle drop shadow. **No tile, border, background fill, or glow.**
- **Manifest:** Defined in `src/features/icons/featureIconManifest.ts` with light/dark variants and automatic fallback to `<AppIcon />` when a 3D asset PNG is not yet added.

## 2. `<AppIcon name size tone />` — Tier 2 (Functional Icons)
- **Where to use:** List rows, navigation tabs, menus, settings, search, chevrons, and action buttons.
- **Appearance:** Bare icon (`20–24px`, `1.65px` stroke) from `@hugeicons/react-native`.
- **Tones:** `neutral` (secondary text), `active` (brand purple), `danger`, `success`, `warning`.
- **Rules:** No background tile, no border, no glow.

## 3. `<ChannelBadge channel size />` — Channel Identity Only
- **Where to use:** Identifying a channel or sub-product source (`telegram`, `whatsapp`, `voice`, `crm`, `social`, `links`, `forms`, `events`, `files`, `qr`).
- **Appearance:** The **only** tile allowed in the app (`40px`, `12px` radius, 12% accent tint, real brand asset, no border, no glow).

## 4. `<Pill label tone />` — Status & Micro-Labels
- **Where to use:** Statuses (`Secure`, `Earn ₹100`, `Success`, `In progress`, `Neutral`, `Error`).
- **Appearance:** `12px` sentence-case text, **no border**, soft `10%` tinted background. Max one pill per card.

## Not Allowed
- Tinted rounded-square tiles (`iconBox`, `iconTile`, `iconCircle`, `IconWrapper`) around outline icons.
- Decorative `Crown`, `Sparkles`, `Rocket`, or `Zap` flourishes.
- Neon outlines, gradient borders, or inner glows behind icons.
- Icons placed beside text that already says the exact same thing.

## Verification
Run `node scripts/check-icons.js` to verify no banned icon-tile patterns or `CrownIcon` usages are present.
