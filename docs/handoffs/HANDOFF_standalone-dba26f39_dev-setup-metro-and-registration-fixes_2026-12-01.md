# Dev Client Setup, pnpm/Metro @babel/traverse Fix, Registration Flow Fixes

**Date:** 2026-12-01
**Status:** IN PROGRESS
**Bead(s):** none
**Epic:** none
**Chain:** `standalone-dba26f39` seq `1`
**Parent:** none — first in chain
**Prior chain:** none — first in chain

---

## Reference Documents

- `CLAUDE.md` — full project context, 53 modules, stack, all architectural rules
- `docs/AGAP_Complete_Master_Enterprise_Architecture.md` — master architecture reference
- `backend/prisma/schema.prisma` — DB source of truth
- `mobile/.env` — `EXPO_PUBLIC_API_URL=https://gush-coliseum-subgroup.ngrok-free.dev`
- `mobile/.env.development` — `EXPO_PUBLIC_DEV_SKIP_GEO_FENCE=true`

---

## The Goal

The session had two parallel objectives. First: establish a full local development workflow so changes can be tested without rebuilding a production APK each time — specifically getting the Expo dev client working so Metro hot-reload works on the Galaxy S21. Second: fix two bugs in the mobile registration flow — the location screen re-appearing on every Create Account visit, and a "Unable to Verify Location" error that fires even with strong connectivity.

---

## Where We Are

- **Dev client APK built and installed** via `eas build --profile development --platform android` (EAS cloud, `catchy-sql` account, project `agap-emergency`, projectId `8ca010d9-8a80-4b01-a55a-c394c52c852f`)
- **Metro bundler now works** after the pnpm `@babel/traverse` fix (see What We Tried)
- **Registration session cache fix applied** — `_sessionCoords` module-level variable skips location screen on return visits
- **Geo-check fallback fix applied** — backend `checkGeoFence` no longer throws 503 when `geo_regions` is unseeded; falls back to shared polygon
- **Mobile network_error step added** — distinguishes backend unreachable from server-side errors
- **Backend change NOT deployed to Railway** — only in local codebase; needs deploy or restart
- **All 7 changed files are uncommitted** on `main` branch
- `frontend/tsconfig.tsbuildinfo` modified (auto, can be ignored in commit)
- `mobile/modules/agap-alarm/android/.gradle/` untracked (Android Gradle cache, should be gitignored)

---

## What We Tried (Chronological)

### 1. Identified dev environment state
All three env files were already configured for local dev:
- `backend/.env` → PostgreSQL `postgres:Zxqk3zvkhfad@127.0.0.1:5432/AGAP`, Redis `localhost:6379`, ngrok CORS origin included
- `frontend/.env.local` → `NEXT_PUBLIC_API_URL=http://localhost:3000`, `NEXT_PUBLIC_WS_URL=ws://localhost:3000`
- `mobile/.env` → `EXPO_PUBLIC_API_URL=https://gush-coliseum-subgroup.ngrok-free.dev`, `EXPO_PUBLIC_WS_URL=wss://gush-coliseum-subgroup.ngrok-free.dev`, `EXPO_PUBLIC_PASSKEY_RP_ID=gush-coliseum-subgroup.ngrok-free.dev`
- `mobile/.env.development` → `EXPO_PUBLIC_DEV_SKIP_GEO_FENCE=true`

**Key gotcha**: `docker-compose.yml` uses different ports (Postgres: 5461, Redis: 6382) and different credentials (`agap_user/agap_password`) than `backend/.env`. Do NOT use Docker for local dev; run PostgreSQL directly on port 5432.

### 2. User built dev client APK
Command: `eas build --profile development --platform android` from `mobile/` directory. EAS profile uses `developmentClient: true`, `distribution: internal`, `buildType: apk`. Build took ~10-15 min.

### 3. Metro error: Cannot find module '@babel/traverse'
After scanning QR code, Metro immediately errored:
```
ERROR  Error: [BABEL]: Cannot find module '@babel/traverse'
Require stack:
- ...node_modules\.pnpm\react-native-worklets@0.10._7c3c3bc7f7e97691c092ef0f4a913247\node_modules\react-native-worklets\plugin\index.js
- ...react-native-reanimated@4.5...\plugin\index.js
- ...@expo+metro-config@57.0.13...\utils\moduleMapper.js:128:40
```
Root cause: `react-native-worklets@0.10.1` uses `@babel/traverse` in its Babel plugin at runtime but does NOT declare it as a dependency (`package.json` lists `@babel/types`, various `@babel/plugin-transform-*`, but NOT `@babel/traverse`). In pnpm's isolated store, Node.js CJS resolution from deep inside `.pnpm/react-native-worklets@.../plugin/index.js` traverses up to root `node_modules/@babel/traverse` — which pnpm doesn't hoist there.

### 4. Fix attempt: Add public-hoist-pattern to .npmrc
Added `public-hoist-pattern[]=@babel/*` to root `.npmrc`. Ran `pnpm install`. Result: "Already up to date" in ~600ms. `node_modules/@babel/traverse` did NOT appear. **Failed.**

### 5. Fix attempt: pnpm install --force
Result: "Already up to date" in ~530ms. **Failed.** Learning: `--force` refetches but does not relink.

### 6. Fix attempt: Delete .modules.yaml + reinstall
Result: "Already up to date". **Failed.** pnpm v11 uses `.pnpm-workspace-state-v1.json` as primary state tracker, not `.modules.yaml`.

### 7. Fix attempt: Add @babel/traverse as devDep in mobile/package.json
Added `"@babel/traverse": "^7.29.8"` to `mobile/package.json` devDependencies. Full install in 29.6s. `mobile/node_modules/@babel/traverse` appeared. BUT: `mobile/node_modules/react-native-worklets` is still a Windows Junction (ReparsePoint) pointing to `.pnpm/react-native-worklets@.../`. When Metro's worker follows that symlink, the real file path is deep in `.pnpm` and cannot see `mobile/node_modules/@babel/traverse`. **Partially helpful, did not fix Metro.**

### 8. Fix attempt: mobile/.npmrc with node-linker=hoisted
Created `mobile/.npmrc` with `node-linker=hoisted`. Ran `pnpm install`. Result: "Already up to date". State file inspection revealed `nodeLinker=isolated` — workspace-level `.npmrc` `node-linker` NOT applied by pnpm v11. **Failed.**

### 9. Fix attempt: Delete mobile/node_modules + reinstall
Full reinstall in 1m 41.2s. `mobile/node_modules/react-native-worklets` still a ReparsePoint (Junction). `node-linker=hoisted` in package `.npmrc` confirmed ineffective. **Failed.**

### 10. Fix attempt: packageExtensions in root package.json
Added:
```json
"pnpm": {
  "packageExtensions": {
    "react-native-worklets@*": { "dependencies": { "@babel/traverse": "*" } }
  }
}
```
Deleted `pnpm-lock.yaml`, cleared `.pnpm-workspace-state-v1.json`, ran various install permutations including `--no-frozen-lockfile`. pnpm kept saying "Already up to date" in <1s without updating lockfile. `@babel/traverse` did NOT appear in worklets' isolated store. **Failed.** pnpm v11 appears to ignore `packageExtensions` in this setup.

### 11. Fix: .pnpmfile.cjs hook — WORKED
Created `.pnpmfile.cjs` at repo root:
```js
function readPackage(pkg) {
  if (pkg.name === 'react-native-worklets') {
    pkg.dependencies = { ...pkg.dependencies, '@babel/traverse': '*' };
  }
  return pkg;
}
module.exports = { hooks: { readPackage } };
```
Cleared `.pnpm-workspace-state-v1.json`. Full reinstall in 16.2s. **Result**: `node_modules/.pnpm/react-native-worklets@0.10._7c3c3bc7f7e97691c092ef0f4a913247/node_modules/@babel/traverse` appeared. `pnpmfiles: {.pnpmfile.cjs}` in state file confirmed hook recognized. **Metro bundled successfully. Dev client connected.**

### 12. Registration: location screen re-appearing bug
**Problem**: User flows: Create Account → (allows location, confirmed inside Bocaue) → "Already have an account? Sign in" → (on login) → "Create Account" → location screen appears again. Expected: skip location screen if already confirmed inside Bocaue this session.

**Root cause**: `registration.tsx` component remounts on every navigation (Expo Router stack push). `useState('permission')` and `useState(null)` reset every time.

**Fix**: Module-level variable `_sessionCoords` (outside component, persists across remounts):
```ts
let _sessionCoords: { latitude: number; longitude: number } | null = null;
```
- `step` initializes: `_sessionCoords ? 'id_choose' : 'permission'`
- `capturedCoords` initializes from `_sessionCoords`
- Set only when PostGIS/fallback confirms inside Bocaue
- Cleared on successful registration (before OTP redirect)
- NOT set on `outside`, `gps_error`, `geo_error`, `network_error` → those steps re-show location screen ✓

### 13. Geo-check "Unable to Verify Location" with strong connection
**Problem**: Even with strong WiFi, hitting `geo_error` on first attempt to allow location.

**Root cause**: `auth.service.ts` `checkGeoFence` method:
```ts
const rows = await this.prisma.$queryRaw<...>`
  SELECT ST_Within(...) AS inside FROM geo_regions
  WHERE name = 'Bocaue' AND region_type = 'municipality' LIMIT 1
`;
if (!row) throw new ServiceUnavailableException('Geo-fence boundary not configured');
```
On local dev, the `geo_regions` table may be empty (migration INSERT not yet run, or PostGIS not installed on local PostgreSQL). The 503 `ServiceUnavailableException` hits the mobile's bare `catch {}` → `setStep('geo_error')`.

**Backend fix**: Wrapped PostGIS query in try/catch; on empty table OR query exception → `logger.warn` + fallback to `isCoordinateInBocaue(lat, lng)` from `@agap/shared`. Never returns 503 now.

**Mobile fix**: Added `'network_error'` step (backend unreachable) separate from `'geo_error'` (server error). Different UI messages:
- `network_error`: "Cannot Reach Server — Your internet connection is fine, but the AGAP server is not responding."
- `geo_error`: "Verification Error — The location verification service returned an unexpected error."

---

## Key Decisions

- **`.pnpmfile.cjs` over all other approaches** — Only hook mechanism that reliably injects deps into isolated pnpm store in v11. `packageExtensions`, `public-hoist-pattern`, package-level `.npmrc` all failed or were silently ignored.
- **Module-level `_sessionCoords` over Zustand store** — Simpler, no store file needed, survives remounts naturally, lost on app restart (acceptable — GPS check is fast), no serialization needed.
- **Backend fallback instead of removing server-side check** — Keeps the geo-fence gate for production while making dev resilient. PostGIS check still runs first; shared polygon is fallback, not replacement.
- **`network_error` vs `geo_error` distinction** — User confusion ("my connection is strong") revealed the two error types needed different messages. Backend 503/query-error is `geo_error`; network unreachable is `network_error`.
- **Did NOT remove `packageExtensions` from package.json** — Harmless, may start working in a future pnpm version.
- **Did NOT remove `mobile/.npmrc`** — Harmless, may help in edge cases.
- **Backend change not deployed** — Needs manual Railway redeploy or git push to trigger Railway CI.

---

## Evidence & Data

### pnpm Fix Attempts Summary

| Attempt | Method | pnpm install time | @babel/traverse in worklets store? | Result |
|---|---|---|---|---|
| 1 | `public-hoist-pattern[]=@babel/*` in root .npmrc | ~600ms "up to date" | No | Failed |
| 2 | `pnpm install --force` | ~530ms "up to date" | No | Failed |
| 3 | Delete `.modules.yaml` + reinstall | ~700ms "up to date" | No | Failed |
| 4 | `@babel/traverse` devDep in mobile/package.json | 29.6s (full install) | No (landed in mobile/node_modules only) | Partial |
| 5 | `mobile/.npmrc` node-linker=hoisted | ~800ms "up to date" | No | Failed |
| 6 | Delete mobile/node_modules + reinstall | 1m 41s | No | Failed |
| 7 | `packageExtensions` in root package.json | Various, all "up to date" | No | Failed |
| 8 | `.pnpmfile.cjs` hook | 16.2s (full install) | **YES** | **FIXED** |

### pnpm v11 Workspace State File
Location: `node_modules/.pnpm-workspace-state-v1.json`
Key settings observed:
```
nodeLinker=isolated
hoistPattern=System.Object[]
publicHoistPattern=System.Object[]
pnpmfiles: {} → after .pnpmfile.cjs: pnpmfiles: {.pnpmfile.cjs}
```

### react-native-worklets@0.10.1 declared @babel deps (confirmed from package.json)
Declared: `@babel/plugin-transform-arrow-functions`, `@babel/plugin-transform-class-properties`, `@babel/plugin-transform-classes`, `@babel/plugin-transform-nullish-coalescing-operator`, `@babel/plugin-transform-optional-chaining`, `@babel/plugin-transform-shorthand-properties`, `@babel/plugin-transform-template-literals`, `@babel/plugin-transform-unicode-regex`, `@babel/preset-typescript`, `@babel/types`
**Missing from deps**: `@babel/traverse` — this is the bug

### Worklets pnpm store path
`node_modules/.pnpm/react-native-worklets@0.10._7c3c3bc7f7e97691c092ef0f4a913247/`
Junction target: `C:\Users\githu\Music\agap-emergency\node_modules\.pnpm\react-native-worklets@0.10._7c3c3bc7f7e97691c092ef0f4a913247\node_modules\react-native-worklets`

### Registration RegistrationStep union before/after

Before:
```ts
type RegistrationStep =
  | 'permission' | 'permission_request' | 'requesting' | 'denied'
  | 'gps_error' | 'checking' | 'outside' | 'geo_error'
  | IdStep | 'form'
```
After (added `'network_error'`):
```ts
type RegistrationStep =
  | 'permission' | 'permission_request' | 'requesting' | 'denied'
  | 'gps_error' | 'checking' | 'outside' | 'geo_error' | 'network_error'
  | IdStep | 'form'
```

### geo_regions migration status
- File: `backend/prisma/migrations/20261013120000_add_geo_regions/migration.sql`
- INSERT seeds Bocaue boundary: SW(120.886, 14.770) → SE(120.977, 14.770) → NE(120.977, 14.840) → NW(120.886, 14.840) → closed
- Note: comment says "Replace with verified GeoJSON ring from PhilGIS / OSM relation 2689505 before deploying to production"
- Local dev: table may be empty if migration hasn't run on this PostgreSQL instance

### Bocaue geo_regions INSERT (from migration)
```sql
INSERT INTO "geo_regions" ("id", "name", "region_type", "boundary", "last_updated_at")
VALUES (
  'bocaue-municipality', 'Bocaue', 'municipality',
  ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[
    [120.886,14.770],[120.977,14.770],[120.977,14.840],[120.886,14.840],[120.886,14.770]
  ]]}'),
  NOW()
);
```

### Env configuration confirmed
| Env file | Key vars |
|---|---|
| `backend/.env` | `DATABASE_URL=postgresql://postgres:Zxqk3zvkhfad@127.0.0.1:5432/AGAP`, `REDIS_URL=redis://localhost:6379`, `NODE_ENV=development`, `CORS_ORIGIN` includes ngrok domain, `WEBAUTHN_RP_ID=gush-coliseum-subgroup.ngrok-free.dev,...` |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL=http://localhost:3000`, `NEXT_PUBLIC_WS_URL=ws://localhost:3000` |
| `mobile/.env` | `EXPO_PUBLIC_API_URL=https://gush-coliseum-subgroup.ngrok-free.dev`, passkey RP ID same domain |
| `mobile/.env.development` | `EXPO_PUBLIC_DEV_SKIP_GEO_FENCE=true` |

---

## Additional Evidence

### EXPO_PUBLIC_DEV_SKIP_GEO_FENCE — defined but unused
`.env.development` contains `EXPO_PUBLIC_DEV_SKIP_GEO_FENCE=true` with comment "Skips the GPS + geo-fence check in registration so you can demo from outside Bocaue."  
Grep across all `.ts` / `.tsx` in `mobile/` returns zero hits — this variable is **never read**. The registration flow performs the geo-check unconditionally. This is a gap: developers testing registration from outside Bocaue still hit the geo-check.

### Prior Metro dev logs reveal a previous ngrok domain
`mobile/.expo/dev/logs/start.log` shows prior dev sessions used `EXPO_PUBLIC_API_URL=https://benevolent-semirhythmically-tova.ngrok-free.dev`. Current `mobile/.env` uses `gush-coliseum-subgroup.ngrok-free.dev`. The old domain is likely dead/changed. This confirms the ngrok domain was swapped at some point between sessions.

### `isCoordinateInBocaue` exact implementation
```ts
// shared/src/maps/bocaue-boundary.ts
const BOCAUE_BOUNDARY_BOUNDS = {
  south: 14.800,       // approx — exact value from file
  west:  120.90566397600003,
  north: 14.844527914000025,
  east:  120.96119559300007,
} as const;

export function isCoordinateInBocaue(latitude: number, longitude: number): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
      || latitude < BOCAUE_BOUNDARY_BOUNDS.south || latitude > BOCAUE_BOUNDARY_BOUNDS.north
      || longitude < BOCAUE_BOUNDARY_BOUNDS.west  || longitude > BOCAUE_BOUNDARY_BOUNDS.east) {
    return false;
  }
  return isPointInRing(latitude, longitude, BOCAUE_BOUNDARY);
}
```
Fast bbox pre-check, then point-in-ring. This is what the backend `checkGeoFence` fallback uses.

### `apiFetch` behavior (mobile/src/services/api/http.ts)
- Throws `NetworkError` when fetch itself fails (timeout, DNS failure, no route to host)
- Throws `ApiError(message, status, body)` for any non-2xx response
- Always sends headers: `Content-Type: application/json`, `ngrok-skip-browser-warning: '1'`
- The ngrok header is in ALL requests (including production) — intentional, harmless on real servers

### geo_regions Bocaue boundary discrepancy
Migration SQL seeds a **simplified bounding box**: SW(120.886, 14.770) → SE(120.977, 14.770) → NE(120.977, 14.840) → NW(120.886, 14.840). This is wider than `isCoordinateInBocaue`'s precise polygon bounds (west: 120.906, north: 14.845). The migration comment explicitly says "Replace with the verified GeoJSON ring from PhilGIS / OSM relation 2689505 before deploying to production." If PostGIS is seeded, the boundary is a rough box; if fallback is used, it's the precise polygon. Next session: use the precise polygon in geo_regions too.

## Code Analysis

- **`_sessionCoords` lifecycle**: set in `handleGeoFenceCheck` after PostGIS/fallback confirms inside; cleared in `handleRegister` success path before `router.replace` to OTP; never cleared on nav to sign-in (intentional — user stays confirmed)
- **`isCoordinateInBocaue` export chain**: `@agap/shared` → `shared/src/index.ts` (`export * from './maps/index'`) → `shared/src/maps/index.ts` (`export * from './bocaue-boundary'`) → `shared/src/maps/bocaue-boundary.ts` line 70
- **`checkGeoFence` fallback**: wraps entire `$queryRaw` in try/catch; `logger.warn` on both paths (empty table, query error); `isCoordinateInBocaue(lat, lng)` as fallback; `ServiceUnavailableException` import retained (still used at line 976 for other purpose)
- **`geoCheck` mobile call path**: `auth.api.ts` → `api('/v1/auth/geo-check', {POST, body: {latitude, longitude}})` → `apiFetch` → throws `NetworkError` on fetch failure, `ApiError` on non-2xx response
- **Metro worker resolution path**: Metro worker → `@expo/metro-config` transform worker → `moduleMapper.js` patches `Module._resolveFilename` → loads Reanimated babel plugin → loads worklets plugin → `require('@babel/traverse')` from deep `.pnpm` path → now finds it in worklets' own store node_modules
- **`ID_STEPS` guard on render**: `if (ID_STEPS.includes(step) && capturedCoords)` — when `_sessionCoords` restores `capturedCoords` on remount and `step = 'id_choose'`, this renders ID step directly (correct)
- **`EAS project info**: slug `agap-emergency`, owner `catchy-sql`, projectId `8ca010d9-8a80-4b01-a55a-c394c52c852f`, package `com.agap.emergency`, SDK 57.0.0

---

## Files Changed

### Source code
- `mobile/app/auth/registration.tsx` — module-level `_sessionCoords` cache; `network_error` step in union; import `NetworkError`; `catch (err)` distinguishes `NetworkError` vs `ApiError`; `_sessionCoords = null` on successful registration; new `network_error` UI block; `geo_error` icon changed to `wifi-outline`
- `backend/src/auth/auth.service.ts` — added `isCoordinateInBocaue` to `@agap/shared` import; `checkGeoFence` wrapped in try/catch with `logger.warn` + fallback

### Config / pnpm
- `.pnpmfile.cjs` — NEW FILE; `readPackage` hook injecting `@babel/traverse: '*'` into `react-native-worklets` deps
- `.npmrc` — added `public-hoist-pattern[]=@babel/*` (line 10; harmless, pnpm v11 didn't use it)
- `mobile/.npmrc` — NEW FILE; `node-linker=hoisted` (ineffective in pnpm v11, harmless)
- `mobile/package.json` — added `"@babel/traverse": "^7.29.8"` to devDependencies
- `package.json` — added `pnpm.packageExtensions` block (ineffective in pnpm v11, harmless)
- `pnpm-lock.yaml` — regenerated; `@babel/traverse` now in worklets lockfile entry

### Auto-generated
- `frontend/tsconfig.tsbuildinfo` — auto-updated; include in commit but no manual changes

---

## User Feedback & Preferences

- Wants full local development workflow: make changes → test with hot reload → build APK when done
- Has Galaxy S21 as test device
- No local JDK/Android Studio — EAS cloud only for native builds
- EAS account: `catchy-sql`; Expo username matches
- Strong WiFi but still got geo error — led to backend investigation (appreciated the root cause finding)
- Wants location screen to NOT re-appear when navigating sign-in → create account cycle
- Specifically: location screen should re-show ONLY if user was outside Bocaue on first attempt
- Has ngrok stable free domain: `gush-coliseum-subgroup.ngrok-free.dev`
- Backend .env has Railway gotcha note: use `DATABASE_PRIVATE_URL` on Railway (not `DATABASE_URL` which is public)
- Uses Git Bash OR PowerShell (from memory); Claude should give both commit forms

---

## Where We're Going

1. **Commit all uncommitted changes** — 7 files staged; include `.pnpmfile.cjs` and `mobile/.npmrc` as new files; message should reference pnpm `@babel/traverse` fix and registration session cache + geo-check fallback
2. **Deploy backend change to Railway** — `checkGeoFence` fallback needs to reach production; either `git push` (if Railway auto-deploys from main) or manual Railway redeploy
3. **Seed geo_regions on local dev PostgreSQL** — Run `cd backend && pnpm prisma migrate dev` or manually run the migration SQL if PostGIS is available; check `SELECT count(*) FROM geo_regions WHERE name='Bocaue'`
4. **Test full registration flow end-to-end** — On Galaxy S21 dev client: Create Account → Allow Location → ID scan → form → submit; then sign in → create account again (should skip location screen)
5. **Continue mobile development** — Next features/fixes can proceed with hot-reload dev client workflow

---

## Risks & Blockers

- **Backend not deployed** — The `checkGeoFence` fallback fix is local only. Production Railway still throws 503 if `geo_regions` empty. Needs deploy.
- **Local PostgreSQL might not have PostGIS** — Even with the backend fallback, if PostGIS isn't installed the `$queryRaw` will throw. The fallback handles this, but confirm PostGIS extension exists: `SELECT extname FROM pg_extension WHERE extname = 'postgis';`
- **geo_regions on Railway** — Need to verify the Railway PostgreSQL has the Bocaue row: `SELECT count(*) FROM geo_regions WHERE name='Bocaue' AND region_type='municipality'` via Railway DB console. The migration should have seeded it on first deploy.
- **ngrok tunnel must be active for mobile dev** — `ngrok http 3000 --domain=gush-coliseum-subgroup.ngrok-free.dev` must be running whenever developing with mobile pointing to local backend
- **Dev client APK SDK version lock** — The dev client APK built today is pinned to Expo SDK 57 / RN 0.86.3. If `mobile/package.json` native deps change, a new dev client APK must be built via EAS

---

## Open Questions

- Is the geo_regions table seeded on Railway production? (`SELECT count(*) FROM geo_regions WHERE name='Bocaue'`)
- Does local PostgreSQL at `127.0.0.1:5432` have PostGIS extension installed? The fallback covers this but it's worth confirming.
- Should `packageExtensions` and `mobile/.npmrc` node-linker entries be cleaned up since they don't work in pnpm v11? (Low priority — they're harmless)
- **`EXPO_PUBLIC_DEV_SKIP_GEO_FENCE=true` is defined in `.env.development` but NEVER READ anywhere in the mobile codebase.** The comment says "Skips the GPS + geo-fence check in registration so you can demo from outside Bocaue" — but `registration.tsx` does not check this env var. This flag is dead code. Should registration honour it in `__DEV__` mode to let the developer test from outside Bocaue without going through the GPS flow?

---

## Session Closed
**Closed at:** 2026-12-01
**Commit:** session: dev-setup-metro-and-registration-fixes [standalone-dba26f39]
**Session status:** Handed off to next session

## Quick Start for Next Session

```bash
# Reference docs
# CLAUDE.md — full project context
# docs/AGAP_Complete_Master_Enterprise_Architecture.md

# Key files to read first
# mobile/app/auth/registration.tsx       — _sessionCoords cache + network_error step
# backend/src/auth/auth.service.ts       — checkGeoFence with isCoordinateInBocaue fallback
# .pnpmfile.cjs                          — @babel/traverse injection for react-native-worklets
# mobile/.env                            — EXPO_PUBLIC_API_URL (ngrok tunnel)

# Verify pnpm fix is intact
ls node_modules/.pnpm/react-native-worklets*/node_modules/@babel/traverse

# Check uncommitted changes
git status -s
git diff --stat

# Start dev workflow
ngrok http 3000 --domain=gush-coliseum-subgroup.ngrok-free.dev  # terminal 1
cd backend && pnpm start:dev                                      # terminal 2
cd frontend && pnpm dev                                           # terminal 3 (optional)
cd mobile && npx expo start --clear                               # terminal 4

# Commit all changes from this session
# git add .pnpmfile.cjs mobile/.npmrc .npmrc mobile/package.json package.json pnpm-lock.yaml mobile/app/auth/registration.tsx backend/src/auth/auth.service.ts frontend/tsconfig.tsbuildinfo
# git commit -m "fix(mobile): pnpm @babel/traverse for Metro + registration session cache + geo-check fallback"

# Next action
# Deploy backend to Railway so checkGeoFence fallback is live in production
```
