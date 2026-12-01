# Mobile UI Screens — Incident Detail Accordion, Help & Support, About AGAP

**Date:** 2026-12-01
**Status:** IN PROGRESS
**Bead(s):** none
**Epic:** none
**Chain:** `standalone-dba26f39` seq `2`
**Parent:** `HANDOFF_standalone-dba26f39_dev-setup-metro-and-registration-fixes_2026-12-01.md`
**Prior chain:** `HANDOFF_standalone-dba26f39_dev-setup-metro-and-registration-fixes_2026-12-01.md` > this

---

## Since Last Handoff

Parent's "Where We're Going" vs what happened:

- **Step 1 (Commit)** — was already done before session closed; commit `3260790` on `main` before we even started
- **Step 2 (Deploy backend to Railway)** — `railway login` fails in non-interactive mode; pushed 2 local commits (`21183be` + `3260790`) to `origin/main`; user will trigger redeploy from Railway web dashboard. Status at session close: **unknown** (web deploy likely triggered, not confirmed)
- **Step 3 (Seed geo_regions)** — not done this session; still pending
- **Step 4 (E2E registration test on S21)** — not done this session; still pending
- **Step 5 (Continue mobile development)** — done: 3 mobile screens built/redesigned

**Key discovery on onboarding:** `mobile/.env` had already been changed from ngrok to Railway production URL (`https://agap-emergency-production.up.railway.app`) between sessions. The mobile no longer points at a local ngrok backend — it talks directly to Railway production. The old ngrok domain in the file comment (`await-endearing-prevail.ngrok-free.dev`) differs from the one the parent handoff mentioned (`gush-coliseum-subgroup.ngrok-free.dev`).

**Risk from parent that materialized:** Railway CLI authentication doesn't work non-interactively (`railway login` → "Cannot login in non-interactive mode"); Railway CLI deploy is not viable from Claude Code's context.

---

## Reference Documents

- `CLAUDE.md` — full project context, 53 modules, stack, all architectural rules
- `docs/AGAP_Complete_Master_Enterprise_Architecture.md` — master architecture reference
- `backend/prisma/schema.prisma` — DB source of truth
- `mobile/.env` — `EXPO_PUBLIC_API_URL=https://agap-emergency-production.up.railway.app` (Railway prod)
- `mobile/.env.development` — `EXPO_PUBLIC_DEV_SKIP_GEO_FENCE=true` (still dead code)

---

## The Goal

This session continued the mobile development work started in seq 1. After confirming the dev client + Metro fixes from last session were committed, the focus shifted to improving three mobile screens: redesigning the Incident Detail screen for better readability, building out the Help & Support screen from a placeholder, and rebuilding the About AGAP screen with real content. The underlying driver is making the AGAP citizen app feel complete and professional for the Bocaue MDRRMO pilot.

---

## Where We Are

- **`mobile/app/history/[id].tsx`** — REDESIGNED, uncommitted. Replaced the 5-tab layout (Overview / Timeline / Notifications / Location / Resolution) with 5 collapsible `Accordion` sections on a single scroll. App bar simplified (removed AGAP branding, online/offline chip, bell icon). Hero card shows type icon (52px), type name, reference in monospace, status badge, then date/location/people meta rows. `LayoutAnimation.easeInEaseOut` used for accordion toggle. Track Transmission banner retained for active incidents. Sections: What Happened (open), Status Updates (open if >0, shows count badge), Location (open if data), Notifications Sent (collapsed), Resolution (open if terminal status).

- **`mobile/app/profile/help.tsx`** — BUILT FROM SCRATCH, uncommitted. Replaced `PlaceholderScreen`. Emergency hotlines always visible at top (Rule 9): one-tap Call 911 + MDRRMO hotline buttons. Two accordion FAQ groups: Getting Started (6 items) + Troubleshooting (5 items). Contact Support section with 3 tappable rows (MDRRMO phone, email, office/Maps). Amber tip card. Same `LayoutAnimation` accordion pattern.

- **`mobile/app/profile/about.tsx`** — REBUILT, uncommitted. Was 47 lines (logo + 3 sentences). Now 320+ lines. Hero section: logo, big "AGAP" title, tagline, version badge (Version 0.1.0 · Expo SDK 57). Mission card (green-tinted). Emergency category grid: 4-column, 8 types (Medical, Road, Flood, Fire, Rescue, Industrial, Debris, Other) with color-coded icon circles. Service Area card: Bocaue municipality header + 5 operational facts (river critical level 11.50 m, flood barangays, fireworks industry zone, traffic corridors, BFP partner). How It Works: 3-step numbered flow. Operated By: MDRRMO card with phone + address + 24/7 note. Legal: Privacy (links to `/profile/privacy`) + RA 10173 (opens DILG). Important Notice amber card. Footer with version + operator.

- **Git state:** 3 files modified, uncommitted. 2 untracked: `docs/presentation/Justine_Soliman_IPO_Report.md` + `mobile/modules/agap-alarm/android/.gradle/`

- **Railway:** 2 commits pushed to `origin/main` (`e5dc4b3..3260790`). Web deploy status unknown — user was deploying manually.

- **`mobile/.env`** currently reads:
  ```
  EXPO_PUBLIC_API_URL=https://agap-emergency-production.up.railway.app
  EXPO_PUBLIC_WS_URL=wss://agap-emergency-production.up.railway.app
  EXPO_PUBLIC_PASSKEY_RP_ID=agap-emergency-production.up.railway.app
  ```

- **`EXPO_PUBLIC_DEV_SKIP_GEO_FENCE=true`** in `mobile/.env.development` — still never read anywhere in codebase; registration always performs GPS check.

- **Other profile screens still on PlaceholderScreen:** check `mobile/app/profile/accessibility.tsx`, `mobile/app/profile/passkeys.tsx`, `mobile/app/profile/id-verification.tsx` (passkeys and id-verification may already be real screens).

---

## What We Tried (Chronological)

### 1. Onboarding verification
Confirmed all 7 changed files from parent session were committed in `3260790` before session closed. `git status` showed only 2 untracked files (`Justine_Soliman_IPO_Report.md` + `.gradle/`), no modified files. `mobile/.env` read to confirm Railway URL (key discovery — different from parent handoff).

### 2. Railway CLI authentication attempt
Ran `railway status` → "No linked project found." Ran `railway list` → "Unauthorized." Tried `! railway login` → "Cannot login in non-interactive mode." Railway CLI v4.11.1 is installed but requires interactive browser auth which Claude Code can't provide. No `railway.toml` in repo. Conclusion: use Railway web dashboard for redeploys. No `RAILWAY_TOKEN` env var in `backend/.env`.

### 3. Git push to origin/main
Local branch was 2 commits ahead (`21183be` dispatch-redesign + `3260790` dev-setup). Pushed with `git push origin main`. Output: `e5dc4b3..3260790  main -> main`. Both commits now on GitHub; Railway should auto-deploy if configured.

### 4. Incident Detail screen redesign — read phase
Read `mobile/app/history/[id].tsx` (1122 lines, 5 tabs), `mobile/src/components/incidents/incident-history-list.tsx`, `mobile/src/theme/tokens.ts`. Identified problem: 5 tabs require users to know which tab holds which info; most users need Overview + Timeline, rarely navigate to other tabs.

### 5. Incident Detail screen redesign — write phase
Replaced 5-tab pattern with single-scroll accordion. Retained all data types (`IncidentHistoryDetail`, `IncidentTimelineEntry`, `IncidentNotificationEntry`), all display maps (`TYPE_LABELS`, `STATUS_LABELS`, timeline icons, notif icons), all helpers (`formatDate`, `formatTime`, `statusBadgeStyle`). Dropped `TabKey`, `TABS` constant, `activeTab` useState, `useNetworkStatus`, `TYPE_LABELS_SHORT`, the separate `OverviewTab`/`TimelineTab`/etc. components. Added `Accordion` component + `LayoutAnimation` import. Result: ~1084 lines vs original ~1122.

### 6. Help & Support screen — research phase
Read `mobile/src/components/ui/placeholder-screen.tsx` (the placeholder), `mobile/app/profile/index.tsx` (full profile screen for design language), `mobile/app/profile/about.tsx`, `mobile/src/components/ui/screen-header.tsx`. Noted: profile bg is `#F3F6F5`, cards use `borderRadius: 17, borderColor: '#E1E8E5'`, section labels use `fontSize: 11, fontWeight: '800', color: '#71817A', textTransform: uppercase, letterSpacing: 1.05`. MDRRMO hotline number from `registration.tsx`: `+6344691-1830`.

### 7. Help & Support screen — build
Built 360-line screen from scratch. Emergency hotlines section mirrors profile `hotlineCard` style but with two tappable buttons. FAQ data stored as `{ q: string; a: string }[]` arrays outside component. `FaqItem` component uses `LayoutAnimation` + `useState`. `ContactRow` component for the support section. Used `Linking.openURL` for phone, email, Maps.

### 8. Help screen syntax error — apostrophe in single-quoted string
Metro bundling failed immediately with `SyntaxError: Unexpected token, expected ","` at column 237 of line 33. Root cause: `responder's ETA` — the apostrophe breaks the single-quoted JS string. Babel parser can't distinguish it from the closing quote. Fix: switched that specific string's delimiters from single quotes to double quotes. Lesson: scan all string data arrays for possessives/contractions before saving.

### 9. About screen rebuild
Was 47 lines (logo, version text, 3-sentence description, hotline note). Read the existing file. Built 320+ line screen with `ScrollView` + `ScreenHeader`. Content pulled from `CLAUDE.md` operational facts (river level, flood barangays, fireworks industry zone, traffic corridors, BFP partner). Emergency category grid uses same icon/color data as incident detail screen. Used `useRouter` for Privacy navigation. `Linking.openURL` for RA 10173 and Maps.

---

## Key Decisions

- **Accordion over tabs for Incident Detail** — 5 tabs require knowing which tab has what. Accordion exposes all sections at a glance; user scrolls and taps to expand. Rejected: inline expansion within the history list cards (data too heavy for in-list display — timeline + notifications + resolution would overflow).

- **`LayoutAnimation.easeInEaseOut` for accordion** — Simpler than tracking individual `Animated.Value` heights per section. Requires `UIManager.setLayoutAnimationEnabledExperimental(true)` on Android at module level (outside component function). Rejected: instant toggle (would work but feels abrupt), `Animated` with `maxHeight` (verbose, needs `useRef` per section).

- **Emergency hotlines always visible at top of Help screen (not behind a FAQ)** — Architectural Rule 9: 911 and MDRRMO hotlines must always be accessible. Rejected: putting hotlines at the bottom or inside a "Contact" accordion (would hide them).

- **About screen uses `ScrollView` not centered `View`** — Original centered body didn't scale to real content. `ScrollView` with sections matches profile screen pattern and accommodates the operational facts, category grid, etc.

- **Railway CLI deploy not viable; web dashboard instead** — `railway login` requires interactive browser auth. No `RAILWAY_TOKEN` in env. No `railway.toml` in repo. Web dashboard is the only path.

- **`mobile/.env` permanently points at Railway production** — Not ngrok. This means changes to `checkGeoFence` backend need a Railway deploy to affect mobile behavior. Local backend dev now requires manually editing `mobile/.env` to point at ngrok.

- **Double quotes for FAQ strings containing apostrophes** — Single-quoted JS strings break at any apostrophe/possessive. For string data arrays with natural language, prefer double quotes.

- **`ScreenHeader` component for profile sub-screens** — consistent pattern across all profile sub-screens (`about`, `help`, `privacy`, `accessibility`). Takes `title: string` + optional `right?: React.ReactNode`. Uses `goBack()` from `@/src/lib/navigation`. White SafeAreaView background, `height: 56`, `arrow-back` icon.

---

## Evidence & Data

### Files changed this session

| File | Lines before | Lines after | Type of change |
|---|---|---|---|
| `mobile/app/history/[id].tsx` | ~1122 | ~1084 | Full rewrite — tab → accordion |
| `mobile/app/profile/help.tsx` | 14 (placeholder) | ~360 | Built from scratch |
| `mobile/app/profile/about.tsx` | 47 | ~320 | Full content rebuild |

### Uncommitted files

| File | Status |
|---|---|
| `mobile/app/history/[id].tsx` | Modified (M) |
| `mobile/app/profile/about.tsx` | Modified (M) |
| `mobile/app/profile/help.tsx` | Modified (M) |
| `docs/presentation/Justine_Soliman_IPO_Report.md` | Untracked (??) |
| `mobile/modules/agap-alarm/android/.gradle/` | Untracked (??) |

### Git log (recent)

| Commit | Message |
|---|---|
| `3260790` | session: dev-setup-metro-and-registration-fixes [standalone-dba26f39] |
| `21183be` | session: dispatch-redesign-and-staff-password-reset [standalone-953e4889] |
| `e5dc4b3` | docs(deploy): automatic backups are a pilot requirement (Phase 8, not built yet) |
| `c3cd349` | feat(auth): temporary passwords expire after 24 hours (MOD-49) |
| `659e2ea` | feat(admin): staff forgot-password requests answered with a temporary password (MOD-49) |

### Incident Detail accordion sections — default open state logic

| Section | Icon | Default Open | Badge |
|---|---|---|---|
| What Happened | `document-text-outline` | `true` (always) | none |
| Status Updates | `git-branch-outline` | `data.timeline.length > 0` | count |
| Location | `location-outline` | `!!data.location` | none |
| Notifications Sent | `notifications-outline` | `false` | count |
| Resolution | `flag-outline` | `TERMINAL_POSITIVE.has(status) \|\| TERMINAL_NEGATIVE.has(status)` | none |

### Help screen FAQ counts

| Section | Count | Implementation |
|---|---|---|
| Getting Started FAQs | 6 items | `FAQ_GETTING_STARTED` const array |
| Troubleshooting FAQs | 5 items | `FAQ_TROUBLESHOOTING` const array |
| Contact Support rows | 3 rows | MDRRMO phone, email, office |

### About screen sections

| Section | Key content |
|---|---|
| Hero | Logo, "AGAP", tagline, `Version 0.1.0 · Expo SDK 57` badge |
| Mission | CLAUDE.md mission statement verbatim |
| Emergency Types | 8-category 4-column icon grid |
| Service Area | 5 Bocaue operational facts |
| How It Works | 3-step numbered flow |
| Operated By | MDRRMO phone + address + dispatch note |
| Legal | Privacy screen link + RA 10173 |
| Notice | Amber card: not a 911 replacement |

### Design token reference (profile sub-screen pattern)

| Token | Value |
|---|---|
| Root background | `#F3F6F5` |
| Card background | `#FFFFFF` |
| Card border radius | `17` |
| Card border color | `#E1E8E5` |
| Section label color | `#71817A` |
| Section label size | `11px`, `800`, uppercase, `letterSpacing: 1.05` |
| Primary | `#0D6053` |
| Primary soft bg | `#EEF6F2` |
| Text primary | `#1F302A` |
| Text sub | `#71817A` / `#7C8983` |

---

## Code Analysis

- **`Accordion` component (in `[id].tsx` and `help.tsx`):** `useState(defaultOpen)`, `LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)` before `setOpen(v => !v)`. Props: `icon: IoniconName`, `title: string`, `defaultOpen?: boolean`, `badge?: number`, `children: ReactNode`. Badge is only shown if `badge != null && badge > 0`.

- **`UIManager.setLayoutAnimationEnabledExperimental(true)` guard:** Always wrapped in `if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental)`. Called at MODULE level (outside all functions), not inside component or useEffect.

- **`ScreenHeader` component** (`mobile/src/components/ui/screen-header.tsx`): `{ title: string; right?: React.ReactNode }`. Uses `goBack()` from `@/src/lib/navigation`. White SafeAreaView, `edges: ['top']`, `height: 56`, `arrow-back` 22px icon, title `fontSize: 18, fontWeight: '700'`.

- **`FaqItem` in help.tsx:** `const [open, setOpen] = useState(false)`. Same `LayoutAnimation` pattern. Answer rendered in a tinted `backgroundColor: '#F8FAF9'` box with `borderRadius: 10`.

- **`StatusBadgeStyle` logic in `[id].tsx`:** `TERMINAL_POSITIVE = new Set(['RESOLVED', 'CLOSED', 'REFERRED'])` → green; `TERMINAL_NEGATIVE = new Set(['CANCELLED', 'FALSE_ALERT', 'DUPLICATE', 'UNABLE_TO_RESPOND'])` → red; default → `colors.primarySoft` with `colors.primary` text (active/in-progress).

- **`ContactRow` in help.tsx:** `icon, label, value, onPress, last`. Opens phone via `Linking.openURL('tel:...')`, email via `Linking.openURL('mailto:...')`. Alert fallback if Linking fails.

- **About screen `StepRow`:** `number: string, title: string, body: string, last?: boolean`. Number rendered as `28x28` circle `backgroundColor: '#0D6053'`.

- **MDRRMO phone number used:** `+6344691-1830` (from `registration.tsx` outside-Bocaue screen — consistent across the app).

- **About screen `COVERAGE_FACTS` array:** 5 items pulled from CLAUDE.md operational context (river level 11.50 m, flood-prone barangays, fireworks industry, traffic corridors, BFP partner). Const outside component.

---

## Files Changed

### Source code
- `mobile/app/history/[id].tsx` — 5-tab → 5-accordion redesign; simplified app bar; `Accordion` component with `LayoutAnimation`; hero card; same API types/data
- `mobile/app/profile/help.tsx` — built from scratch; replaces PlaceholderScreen; hotlines, 2 FAQ groups, contact rows
- `mobile/app/profile/about.tsx` — full rebuild; hero, mission, category grid, service area, how it works, operator, legal, notice

---

## User Feedback & Preferences

- Wants incident detail "not so complicated and hard to understand" — led to accordion replacing tabs
- Suggested "dropdown" for incident details — confirmed this meant accordion/collapsible pattern
- Explicitly asked for Help screen to be developed (was "In development")
- Explicitly asked About to be "more detailed"
- Deploys Railway via web dashboard (not CLI)
- Uses Git Bash OR PowerShell (from parent memory) — provide both commit forms
- After syntax error on help.tsx: reported the exact Metro error; didn't want explanation, wanted fix

---

## Where We're Going

1. **Commit the 3 changed screens** — `mobile/app/history/[id].tsx`, `mobile/app/profile/help.tsx`, `mobile/app/profile/about.tsx`. Do NOT include `docs/presentation/Justine_Soliman_IPO_Report.md` or `mobile/modules/agap-alarm/android/.gradle/`.
2. **Push to origin/main** — triggers Railway redeploy (or user triggers manually from dashboard)
3. **Verify Railway deploy succeeded** — check that `checkGeoFence` fallback is live; `mobile/.env` already points at Railway production
4. **Test on Galaxy S21 dev client** — navigate to Incident History → tap an incident → verify accordion layout; Profile → Help & Support; Profile → About AGAP
5. **Seed `geo_regions` on local PostgreSQL** (if doing local dev) — `SELECT count(*) FROM geo_regions WHERE name='Bocaue'`; run migration if empty
6. **Wire `EXPO_PUBLIC_DEV_SKIP_GEO_FENCE`** in `mobile/app/auth/registration.tsx` — currently dead code; add `if (process.env.EXPO_PUBLIC_DEV_SKIP_GEO_FENCE === 'true') { _sessionCoords = { latitude: 14.82, longitude: 120.93 }; setStep('id_choose'); return; }` at start of `handleGeoFenceCheck` so devs outside Bocaue can test registration

---

## Risks & Blockers

- **Railway deploy unconfirmed** — pushed to GitHub but web deploy status unknown. `checkGeoFence` fallback may or may not be live yet.
- **`mobile/.env` → Railway production** — if testing registration and Railway deploy isn't done, the geo-check will still fail with 503 (empty `geo_regions`). Mobile no longer falls back to local backend automatically.
- **`mobile/modules/agap-alarm/android/.gradle/` untracked** — Android Gradle cache; should be in `.gitignore`. Harmless to leave untracked, but noisy in `git status`.
- **Dev client APK locked to Expo SDK 57** — any native dep change requires new EAS build.

---

## Open Questions

- Did Railway auto-deploy after the push? (Check Railway dashboard for `agap-emergency-production` service build log)
- Is `geo_regions` seeded on Railway PostgreSQL? (`SELECT count(*) FROM geo_regions WHERE name='Bocaue' AND region_type='municipality'` via Railway DB console)
- Should `EXPO_PUBLIC_DEV_SKIP_GEO_FENCE` be wired — it's been dead code across two sessions now?
- Should `mobile/modules/agap-alarm/android/.gradle/` be gitignored? (`echo 'mobile/modules/agap-alarm/android/.gradle/' >> .gitignore`)

---

## Session Closed

**Closed at:** 2026-12-01
**Commit:** session: mobile-ui-screens [standalone-dba26f39]
**Session status:** Handed off to next session

---

## Quick Start for Next Session

```bash
# Reference docs
# CLAUDE.md — full project context
# docs/AGAP_Complete_Master_Enterprise_Architecture.md

# Key files to read first
# mobile/app/history/[id].tsx           — accordion-based incident detail screen
# mobile/app/profile/help.tsx           — Help & Support (FAQs + hotlines + contact)
# mobile/app/profile/about.tsx          — About AGAP (full content rebuild)
# mobile/.env                           — EXPO_PUBLIC_API_URL=https://agap-emergency-production.up.railway.app

# Check git state
git status -s
git log --oneline -5

# Start dev workflow (mobile points at Railway — no ngrok needed)
cd mobile && npx expo start --clear    # Metro hot-reload

# If doing local backend dev, update mobile/.env first:
# EXPO_PUBLIC_API_URL=https://{ngrok-domain}

# Commit the 3 changed screens (Git Bash):
git add mobile/app/history/[id].tsx mobile/app/profile/help.tsx mobile/app/profile/about.tsx
git commit -m "$(cat <<'EOF'
feat(mobile): incident detail accordion + Help & Support + About AGAP screens

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"

# PowerShell form:
# git commit -m @'
# feat(mobile): incident detail accordion + Help & Support + About AGAP screens
#
# Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
# '@

git push origin main

# Next action
# Verify Railway deploy succeeded, then test Help / About / Incident Detail on Galaxy S21
```
