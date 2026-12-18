/**
 * CI / local regression guard for the Two-Tier Icon System.
 * Fails if banned icon-tile wrappers or decorative Crown usages are introduced
 * in refactored core screens and components outside ChannelBadge.tsx.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const CHECKED_FILES = [
  'app/(tabs)/index.tsx',
  'app/(tabs)/tools.tsx',
  'app/(tabs)/activity.tsx',
  'src/components/ToolCard.tsx',
  'src/components/home/HomeSecurityAndInviteCards.tsx',
  'src/features/tools/components/RecentRow.tsx',
  'src/features/tools/components/UpgradeSheetModal.tsx',
  'src/features/activity/components/ActivityRow.tsx',
  'src/features/activity/components/GroupedActivityRow.tsx',
  'src/features/inbox/screens/InboxScreen.tsx',
  'src/features/account/components/SecurityTab.tsx',
  'src/features/account/components/AccountHeader.tsx',
  'src/features/account/components/AccountSheets.tsx',
  'src/features/account/components/ContactSupportModal.tsx',
  'src/features/theme/components/ThemeModeCard.tsx',
];

const BANNED_PATTERNS = [
  /\b(IconTile|IconBadge|IconBox|IconWrapper|IconContainer|IconCircle)\b/,
  /\b(iconTile|iconBox|iconSurface|iconCircle|logoTile|actionIconBox)\b/,
  /\bCrownIcon\b/,
];

let violations = 0;

for (const relPath of CHECKED_FILES) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) continue;

  const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    for (const pattern of BANNED_PATTERNS) {
      if (pattern.test(line)) {
        console.error(`[icon-guard] ${relPath}:${idx + 1} matches ${pattern}: ${line.trim()}`);
        violations++;
      }
    }
  });
}

if (violations > 0) {
  console.error(`\nFound ${violations} icon-system violation(s). See ICONS.md for rules.`);
  process.exit(1);
}

console.log(`check-icons passed (${CHECKED_FILES.length} core files verified).`);
