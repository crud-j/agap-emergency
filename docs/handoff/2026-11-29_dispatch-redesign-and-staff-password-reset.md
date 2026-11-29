# Seed fix + Gmail admin, Live Dispatch redesign (merge, icons, plain words, EN/FIL), staff "forgot password" → temporary password (24 h), backups deferred to Phase 8 — all committed and pushed

**Date:** 2026-11-29
**Status:** COMPLETED (6 feature commits `517ca40` → `e5dc4b3`, all pushed by the user; nothing tested in a browser this session; Railway reseed with the new admin **not confirmed**)
**Bead(s):** none (`bd` is not installed)
**Epic:** Deployment plan `docs/plans/DEPLOYMENT_PLAN.md` (demo prep) + user-requested features (dispatch UX for low-literacy users, admin password reset)
**Chain:** `standalone-953e4889` seq `10`
**Parent:** `docs/handoff/2026-11-27_responder-ringing-and-demo-reseed.md`
**Prior chain:** `docs/handoff/2026-11-24_deployment-phases-1-3.md` > `docs/handoff/2026-11-24_deployment-phases-3-4.md` > `docs/handoff/2026-11-24_deployment-phase-5-eas-id-ocr.md` > `docs/handoff/2026-11-24_deployment-phase-5-admin-sms-tracking.md` > `docs/handoff/2026-11-26_guest-follow-and-guest-security.md` > `docs/handoff/2026-11-26_trust-proxy-and-admin-sidebar.md` > `docs/handoff/2026-11-26_guest-one-open-report.md` > `docs/handoff/2026-11-27_guest-gate-onboarding-responder-alarm.md` > `docs/handoff/2026-11-27_responder-ringing-and-demo-reseed.md` > this

---

## Since Last Handoff

- **Parent step 1 (demo reseed) — done, with one failure first.** The user ran reset + seed + rotate on Railway (`gondola.proxy.rlwy.net:46160`). First seed failed with `P2002 incidents_public_reference_key` in `presentation-data.ts:509`; the immediate retry succeeded (56 incidents, INC-2026-000001…000056; "the next live report gets INC-2026-000057"). Rotate: `Done: 17 of 18 accounts now use NEW_DEMO_PASSWORD.`
- **Parent open question "Was the 18th unrotated account `admin@agap.local`?" — answered: yes.** `backend/.env` sets `INITIAL_ADMIN_EMAIL=admin@agap.local` (twice, lines 12 and 68), and the admin's password came from `INITIAL_ADMIN_PASSWORD`, which isn't a public seed password, so rotate skipped it. The user then asked for the admin to be `justinesolimanr08@gmail.com` with the dev password on every seed → done in `517ca40`.
- **Parent step 3 "push `07dcb8b`" — done** (it is in `main` history below `517ca40`; the user pushed everything).
- **Parent steps 2, 4, 5, 6 (ringing tests a–d on APK #2, box 360, 2e photo threshold, OPENAI key, Phase 6 boxes) — not touched this session.** Still open; carry forward.
- **Parent step 3 "rotate the PostGIS + Redis password" and "TCP proxy off" — not done / unknown.** The reseed used the public proxy host, so the proxy was ON during the session; whether it was turned off afterwards is unknown. Now also listed in Phase 8.2 of the deployment plan.
- **Trajectory shift:** the session moved from deployment/demo ops to UX and admin features at the user's request: (1) Live Dispatch redesign in 4 steps, (2) staff password reset requests + temporary password with 24 h expiry, (3) a decision to defer backups to a pilot requirement.

## Reference Documents

- `CLAUDE.md` — project conventions, 53 modules, non-negotiable rules (dispatcher confirms every dispatch, audit everything, SMS < 160 chars, etc.)
- `docs/plans/DEPLOYMENT_PLAN.md` — deployment phases; **new Phase 8** (pilot requirements: backups) added this session
- `docs/module-reports/MODULE_TESTING_GUIDE.md` — manual test steps; MOD-48 (System Administration) now has steps 8–14 for the reset flow
- `docs/USER_ACCOUNTS.md` — account list (admin now the Gmail address)
- Memory: `project-deployment-plan.md` (updated: backups deferred), `project-railway-gotchas.md`, `feedback-git-bash-commits.md` (give PowerShell + Git Bash commit forms), `project-frontend-lint-broken.md` (use `tsc --noEmit`), `project-backend-test-run.md`

## The Goal

AGAP is a capstone-grade emergency dispatch system for Bocaue MDRRMO, deployed for demos (Vercel web + Railway backend/PostGIS/Redis + R2 + EAS preview APK). This session's goals, all from the user: (1) make the demo reseed reliable and make the System Administrator account the user's Gmail with a known dev password that survives reseeds; (2) make the dispatcher's Live Dispatch screen less scattered and usable by a "non-literate person" — merge duplicated parts, better icons, plain words, and a Tagalog (FIL) toggle; (3) let staff (dispatcher, LGU, supervisor…) who forgot their password and have no passkey/authenticator ask the System Administrator for a reset, and let the admin give a temporary password that must be changed at next sign-in — expiring after 24 h; (4) decide on backups — recorded as a pilot requirement, explicitly **not implemented yet**.

## Where We Are

- `main` is at `e5dc4b3`, pushed. Working tree: only `frontend/tsconfig.tsbuildinfo` (build artifact), untracked `docs/presentation/Justine_Soliman_IPO_Report.md` (user's, not ours) and `mobile/modules/agap-alarm/android/.gradle/` (build cache; don't commit).
- **Seed:** admin is fixed to `justinesolimanr08@gmail.com` / `AgapDev2026!` (constant `SEED_ADMIN_EMAIL` in `backend/prisma/seed/seed.ts`, password = `DEV_PASSWORD`), `must_change_password: false`, and the upsert's `update` branch resets password + status on every seed. `INITIAL_ADMIN_*` env vars are no longer read.
- **Rotate script** (`backend/scripts/rotate-seeded-passwords.ts`) skips the admin via `KEEP_SEED_PASSWORD = ['justinesolimanr08@gmail.com']`, so "17 of 18" is now expected and correct.
- **Presentation seed** checks each reference before writing it and throws a plain message if a live report took it mid-seed.
- **Live Dispatch** (`frontend/app/(ops)/operations/dispatch/page.tsx`): count tiles are the tabs; Location tab gone; "Take this call" = Received + Acknowledged in one confirm; per-unit **Change crew**; plain words; unit-type and category icons; plain-word status chips with icons; 4-step progress bar with icons; EN/FIL toggle on the map.
- **Shared components gained opt-in overrides:** `StatusChip` (`plain`, `label`), `PriorityBadge` (`label`), `ConnectionIndicator` (`labels`), `SmsChannelBadge` (`label`, `hint`). Other pages are unchanged unless they opt in.
- **Category icons changed globally** (`frontend/lib/incident-format.ts` `categoryIcon`): Medical `HeartPulse`, Industrial `Factory`, Debris `Construction`. `LegChip` (12 px, pin/hospital icon, follows language) changed everywhere it's used, incl. the map popup in `IncidentMapView.tsx:538`.
- **Translations:** `frontend/lib/i18n/translations.ts` has a new `dispatch` section (≈230 keys incl. functions) in `en` and `fil`; `fil: typeof en` makes a missing Filipino string a type error. Language is the same persisted store as the login page (`agap_ops_prefs`, `lib/accessibility.store.ts`).
- **Staff password reset:** public `POST /v1/auth/staff-password-reset` (202, 3/min, 10/15 min) queues a request; admin endpoints `GET /v1/administration/password-reset-requests`, `GET …/count`, `POST …/:userId/dismiss`; answering = existing `POST /v1/administration/users/:id/temporary-password` (recent-auth required), which now also returns `expiresAt`.
- **Admin UI:** request list at top of **Users & Accounts** (hidden when none), key button on staff rows, dashboard tile "Password reset requests", bell notification to every active System Administrator.
- **Forgot password page** (`frontend/app/login/forgot/page.tsx`) is now a form (EN/FIL), same answer for every email.
- **24 h expiry:** sign-in and change-password refuse a temporary password issued > 24 h ago (403 `TEMPORARY_PASSWORD_EXPIRED`), audited as `LOGIN_FAILED`; only disclosed when the password is correct.
- **Deployment plan:** new **Phase 8: Before a pilot with real data** — backups required, not built; Phase 7 "Backups" row points to it; overview table has a Phase 8 row.
- **Tests:** frontend 274 passed / 29 suites (was 266 / 28 at session start); backend admin 45 / 5 suites; auth + admin 185 total (one `auth-phase2` load timeout in the combined run; alone 9/9 ✓). Backend + frontend `tsc --noEmit` clean after every step.
- **Not verified in a browser:** none of the UI work (dispatch tiles, FIL text fitting, forgot form, admin dialogs) was looked at in a running app this session.
- **Unknown:** whether the user re-ran reset + seed on Railway after `517ca40`. If not, Railway still has `admin@agap.local` (password from local `INITIAL_ADMIN_PASSWORD`) and no Gmail admin.

## What We Tried (Chronological)

1. **Seed P2002 diagnosis.** Hypothesis A: reset didn't truncate → rejected (`scripts/db/reset-data.sql` truncates every public table except `_prisma_migrations`, `geo_regions`, `spatial_ref_sys`, with RESTART IDENTITY CASCADE). Hypothesis B: random plan IDs → rejected (IDs are fixed, e.g. `00000000-0000-0000-0005-000000000001`; the clash pre-check excludes them). Conclusion: live references are count-based (`emergency-alerts.service.ts:190-194` and `incidents.service.ts:938-942`: `INC-{year}-{count+1}`), and the Railway backend stayed live during the seed, so a report arriving mid-seed took a number the seed hadn't written yet. The retry worked because nothing came in. Fix: re-check each reference inside the loop with a plain error, instead of changing numbering.
2. **Admin email.** Found `backend/.env` lines 12 + 68 `INITIAL_ADMIN_EMAIL=admin@agap.local` overriding the code default. First thought: change the default only → rejected because .env would still win. Chosen: fixed constant, ignore env.
3. **Admin password "AgapDev2026" vs "AgapDev2026!".** The user wrote it without "!"; used `DEV_PASSWORD = 'AgapDev2026!'` (the existing dev password; `rotate-seeded-passwords` requires 12+ chars and "AgapDev2026" is 11). Told the user; no correction came back.
4. **Dispatch analysis (read-only first).** Read all 1,715 lines of `page.tsx` + `RespondingList`, `UnitTrackingCard`, `MapLayersControl`. Produced: duplication table, icon table, low-literacy list, ASCII layout, 4-step order. User: "go ahead with 1 and 2, yes merge both steps".
5. **Step 1+2 (merge).** Connection indicator: considered moving the real one into the panel → rejected because the panel's queue view is hidden while an incident is open; kept the map's real one, deleted the fake always-green pill. Tiles → tabs via a new `CountTile` (tablist holds only Waiting/Responding; Free units is a plain count). Removed Location tab + `RoutePoints` (destination was hard-coded `null`). Take this call: two sequential `useUpdateIncidentStatus` calls (shared enum only allows `SUBMITTED → RECEIVED`), one confirm; partial failure message "Marked received, but not acknowledged". Crew: `crewTarget` now means "open picker", default null.
6. **Step 1+2 commit mishap.** The user ran `git add` but the commit didn't land (files showed `MM`); detected at the start of step 3 via `git log` and folded steps 1–3 into one commit `9e2a843`.
7. **Step 3 (icons + words).** First attempt to apply 26 replacements with an inline `python - <<'EOF'` inside Bash failed: `bash: -c: line 87: unexpected EOF while looking for matching '`. Fix: write the Python script to the scratchpad with the Write tool, then `python <file>`; all later bulk edits used this pattern with `assert count == 1` per replacement.
8. **StatusChip plain words — global vs opt-in.** Global would make Triage chips disagree with its "Mark Received / Acknowledged" buttons and the testing guide → chose opt-in `plain` prop, used only on Live Dispatch.
9. **Priority words.** Kept the shared MOD-24 labels (Immediate / Urgent / Prompt / Standard, `shared/src/enums/incident-priority.enum.ts:20`); only fixed the header colour box (MEDIUM amber, LOW slate instead of green).
10. **Step 4 (FIL).** Reused the existing `useTranslations()` + `accessibility.store` instead of a new i18n system. Considered putting translations in `StatusChip`/`ConnectionIndicator` via hooks → rejected (other pages would partially translate); added label override props instead. `LegChip` does call the hook (it derives the place from `chip.label` split on `' · '`), because adding a `place` field would break `live-tracking.spec.ts:327` `toEqual({ leg, label })`.
11. **Password reset — storage.** Considered a new `password_reset_requests` table → rejected for `account_lifecycle_events` rows (`PASSWORD_RESET_REQUESTED`, `PASSWORD_RESET_REQUEST_DISMISSED`, existing `TEMPORARY_PASSWORD_ISSUED`): no migration, one timeline per account.
12. **Password reset — placement.** Public controller lives in the administration module at path `auth/staff-password-reset` (AuthModule can't import admin; admin already imports Auth). Checked that `NotificationsModule` has no imports (no cycle) and `RealtimeModule` + `PrismaModule` are `@Global()`.
13. **How the password reaches the person.** SMS/email rejected (the forgot page's own comment: "a stolen SIM must not be enough"); shown once to the admin, told in person or by phone call.
14. **Expiry implementation.** No schema change: measured from the latest `TEMPORARY_PASSWORD_ISSUED` event when `must_change_password && !password_changed_at`. Status 403 chosen over 401 because `lib/api.ts` `authedFetch` refreshes + retries on any authed 401.
15. **Expiry tests.** First run: `auth-phase2.spec.ts` "clears the forced-change flag…" failed because `test/auth/fake-prisma.ts` `account_lifecycle_events` was `{ create: jest.fn() }` with no `findFirst`. Fix: backed it with a stored `table(db.lifecycle, 'le')` + reset. Second run: 1 unrelated failure ("distinguishes password suffixes beyond bcrypt's 72-byte limit") under load; alone the file passed 9/9 (known load timeout, memory `project-backend-test-run`).
16. **Backups.** Answered "no automatic backups" (only MFA backup codes in code; the deployment plan had a one-line to-do). The user asked whether backups are necessary → verdict: not for the reproducible demo seed, required for a pilot. The user: "add it to the deployment plan as a pilot requirement and do not implement it yet" → Phase 8 written; memory updated so no future session builds it unasked.

## Key Decisions

- **Seed race: report it, don't redesign numbering.** Count-based references are a live-server design (with retries in `incidents.service.ts:325`); the seed now fails loudly with "Stop the backend or wait for quiet, then run pnpm db:reset-data; pnpm db:seed again."
- **Admin fixed in code, not env.** Every seed resets it to `AgapDev2026!`, must-change off; rotate skips it. **Security trade-off accepted by the user:** the live internet admin has a password published in the repo, and the Gmail address is in git. Phase 8.2 lists "remove or disable demo accounts, including the System Administrator on the dev password" before a pilot.
- **"Take this call" merges Received + Acknowledged** (the user said "yes merge both steps"). Two audited status changes; ASSESSED dropped from the stepper (dispatch is allowed from ACKNOWLEDGED, `DISPATCHABLE = ['ACKNOWLEDGED','ASSESSED','DISPATCH_PENDING']`).
- **Plain-word statuses are opt-in**, Triage/Incident Queue keep exact status names.
- **"Responding" kept** (not renamed to "Out now"); "Free units" → "Ready units".
- **Authorize Dispatch → "Send ALPHA-1" / "Send 2 units"**, confirm "Yes, send". The explicit click + confirm (CLAUDE.md rule 8, MOD-31 authorization) is unchanged.
- **Replace / Recall → "Swap unit" / "Call back"** (UI words only; API stays `reassign` / `cancel`, reason codes stay English in the audit trail).
- **FIL in Taglish** ("unit", "crew", "GPS", "barangay" untranslated). Priority words in FIL: Agaran / Apurahan / Maagap / Karaniwan — flagged for native-speaker review.
- **Server text stays English:** error messages, "Why these units?" rationale, `timeAgo` ("5m ago"), `formatEta` ("~6 min"), `formatAge`.
- **Reset requests: same generic answer for every email**; only staff roles (not CITIZEN/BYSTANDER, not guests, not SUSPENDED/DEACTIVATED); one open request per account; open window 7 days.
- **Temporary password: shown once, never SMS/email; 24 h; `must_change_password` forced; sessions + trusted devices revoked; account unlocked** (existing `issueTemporaryPassword`).
- **Backups: deferred to a pilot requirement** (Phase 8), design = Railway cron `pg_dump` over the private network → encrypted → separate R2 bucket, 14 daily + 8 weekly; not a GitHub Action (would need the DB public).

## Evidence & Data

### Commits this session (all on `main`, all pushed)

| Hash | Summary | Size |
|---|---|---|
| `517ca40` | seed: admin is justinesolimanr08@gmail.com on the dev password; clear message when a live report takes a seed reference | 5 files, +39 −21 |
| `9e2a843` | feat(dispatch): simpler Live Dispatch: merged panel, one-press Take this call, icons and plain words | 14 files, +382 −347 |
| `dbbe649` | feat(dispatch): EN / FIL toggle on Live Dispatch | 14 files, +947 −239 |
| `659e2ea` | feat(admin): staff forgot-password requests answered with a temporary password (MOD-49) | 14 files, +906 −19 |
| `c3cd349` | feat(auth): temporary passwords expire after 24 hours (MOD-49) | 10 files, +191 −12 |
| `e5dc4b3` | docs(deploy): automatic backups are a pilot requirement (Phase 8, not built yet) | 1 file, +37 −1 |

### Test results

| Run | Result |
|---|---|
| Frontend `npx jest` (start of session) | 266 passed / 28 suites |
| Frontend after dispatch step 3 | 266 passed / 28 suites |
| Frontend after FIL (+`dispatch-translations.spec.ts`, 8 tests) | 274 passed / 29 suites |
| Frontend after reset + expiry | 274 passed / 29 suites |
| Backend `test/administration` after reset feature | 45 passed / 5 suites (incl. 9 new in `staff-password-reset.spec.ts`) |
| Backend `test/auth` + `test/administration` after expiry, combined | 184 passed, 1 failed (load timeout in `auth-phase2` bcrypt test) |
| `auth-phase2.spec.ts` alone | 9 / 9 passed |
| New `temporary-password-expiry.spec.ts` | 7 tests passed |
| `tsc --noEmit` backend + frontend | clean after every step |
| `__tests__/live-dispatch.spec.ts` + `live-tracking.spec.ts` after merge | 53 passed |

### Railway reseed output (from the user's paste)

```
host: gondola.proxy.rlwy.net:46160
Presentation incidents done: 56 (48 from the last 30 days, 8 on the current shift, 8 reported by SMS)
References INC-2026-000001 to INC-2026-000056; the next live report gets INC-2026-000057
Announcements done (6: 3 published, 2 archived, 1 awaiting Supervisor approval)
[skip] Bagumbayan: "769-2412" is not a usable number (MISSING_AREA_CODE)
[skip] Biñang 1st: "(044) 07924300" is not a usable number (MALFORMED)
Barangay directory: 48 created, 0 refreshed, 0 deactivated, 2 invalid skipped, 1 DEMO contact(s) present
Done: 17 of 18 accounts now use NEW_DEMO_PASSWORD.
```
First attempt before that: `PrismaClientKnownRequestError … Unique constraint failed on the constraint: incidents_public_reference_key` at `presentation-data.ts:509` (`prisma.incident.upsert`), code `P2002`.

### Dispatch: what was merged (step 2)

| Before | After |
|---|---|
| 4 tiles (Immediate, Waiting, Responding, Free units) + Waiting/Responding tab row + count on Back button | 3 tiles: Waiting (tab, red "N immediate" line) · Responding (tab) · Ready units (count only) |
| Fake always-green "Live" pill in panel + real ConnectionIndicator on map | Only the map's real indicator (with FIL labels) |
| Dispatch / Location tabs; address twice; "Destination: To be determined" | No tabs; address + "Affected:" in header |
| Status chip in header + stepper + "Step 1 of 2 before dispatch" | Stepper only: Call taken → Units sent → At scene → Done |
| "Mark as Received" + confirm, "Acknowledge Incident" + confirm | One "Take this call" + one confirm |
| Crew list + separate folded "Add or change crew" with "Crew for:" pills | "Change crew" / "Add crew" button per selected unit, picker opens under it; "Now on ALPHA-2: picking moves them here" |
| Nearest-unit pill "~X min · nearest unit" (2 min/km guess) | "Nearest unit · 1.20 km · about 3 min · estimate" |

### Dispatch: icon mapping (step 3)

| Thing | Before | After |
|---|---|---|
| Medical | `Activity` | `HeartPulse` |
| Industrial | `AlertTriangle` | `Factory` |
| Debris | `Layers` | `Construction` |
| Ambulance / Fire truck / Rescue truck / Rescue boat / Clearing / Motorcycle / Command / Other | all `Truck` | `Ambulance` / `FireExtinguisher` / `Truck` / `Ship` / `Construction` / `Bike` / `RadioTower` / `Truck` (`resourceTypeIcon`) |
| Stepper dots | numbers 1–5, 20 px | `PhoneCall`, `Send`, `MapPin`, `CheckCircle2`, 32 px |
| Leg chip | dot, 10 px | `MapPin` / `Hospital`, 12 px |
| Suggested unit rank | square "1"/"2" box | unit-type icon + "Best match" / "2nd choice" |

### Plain-word statuses (opt-in `StatusChip plain`)

| Status | EN | FIL |
|---|---|---|
| SUBMITTED | New | Bago |
| RECEIVED | Seen | Nakita na |
| ACKNOWLEDGED | Call taken | Tinanggap na |
| ASSESSED | Checked | Nasuri na |
| DISPATCH_PENDING | Needs a unit | Kailangan ng unit |
| DISPATCHED | Unit sent | Naipadala ang unit |
| EN_ROUTE | On the way | Papunta na |
| ON_SCENE | At scene | Nasa lugar na |
| TRANSPORTING | To hospital | Papuntang ospital |
| ASSISTING | Helping on scene | Tumutulong sa lugar |
| RESOLVED | Done | Tapos na |
| FALSE_ALERT / DUPLICATE / UNABLE_TO_RESPOND / REFERRED | False alert / Same as another / Could not respond / Passed on | Maling alerto / Kapareho ng iba / Hindi nakaresponde / Ipinasa |

### Key EN → FIL button words

| EN | FIL |
|---|---|
| Take this call | Tanggapin ang tawag |
| Send ALPHA-1 / Yes, send | Ipadala ang ALPHA-1 / Oo, ipadala |
| Send another unit | Magpadala ng isa pang unit |
| Swap unit / Call back | Palitan ang unit / Pabalikin |
| Change crew / Add crew / Done | Palitan ang crew / Magdagdag ng crew / Tapos |
| Ready units / Waiting / Responding | Handang unit / Naghihintay / Rumeresponde |
| Best match / 2nd choice | Pinakaangkop / Ika-2 na pagpipilian |
| Immediate / Urgent / Prompt / Standard | Agaran / Apurahan / Maagap / Karaniwan (**needs native review**) |

### Staff password reset: endpoints

| Method + path | Who | Notes |
|---|---|---|
| `POST /v1/auth/staff-password-reset` `{ email }` | public | 202; throttle burst 3/60 s, sustained 10/15 min; always `{ message: 'If this is a staff account, a System Administrator will contact you…' }` |
| `GET /v1/administration/password-reset-requests` | SYSTEM_ADMINISTRATOR | open requests, newest first: name, email, role, status, organization, requestedAt, hasPasskey, hasAuthenticator, locked |
| `GET /v1/administration/password-reset-requests/count` | SYSTEM_ADMINISTRATOR | `{ count }` for dashboard tile |
| `POST /v1/administration/password-reset-requests/:userId/dismiss` `{ reason }` | SYSTEM_ADMINISTRATOR | reason ≥ 10 chars; 404 if no open request |
| `POST /v1/administration/users/:id/temporary-password` `{ reason }` | SYSTEM_ADMINISTRATOR + recent auth (900 s) | existing; now returns `{ temporaryPassword, expiresAt }`; self → 409 |

### Request lifecycle (account_lifecycle_events)

```
PASSWORD_RESET_REQUESTED  (user_id, reason "Asked on the sign-in page (forgot password)")   → opens
TEMPORARY_PASSWORD_ISSUED (performed_by_id = admin, reason "...; identity confirmed by ...")  → closes
PASSWORD_RESET_REQUEST_DISMISSED (performed_by_id, reason)                                    → closes
users.password_changed_at > requested_at                                                     → closes
older than 7 days (REQUEST_OPEN_MS)                                                          → drops off
```

### Temporary password expiry rule

```
expired = must_change_password && password_changed_at == null
          && latest TEMPORARY_PASSWORD_ISSUED exists && now - occurred_at > 24 h
→ validateUser: only after the password is correct → audit LOGIN_FAILED {reason: TEMPORARY_PASSWORD_EXPIRED} → 403
→ changePassword: after current password check → 403
Seeded "must change" accounts (no event) → never expired
```

## Code Analysis

- `backend/src/auth/temporary-password.ts`: `TEMPORARY_PASSWORD_TTL_HOURS = 24`, `TEMPORARY_PASSWORD_TTL_MS`, `TEMPORARY_PASSWORD_ISSUED`, `TEMPORARY_PASSWORD_EXPIRED`, `isTemporaryPasswordExpired(user, issuedAt, now)`, `temporaryPasswordExpiredError()` (ForbiddenException, `code: 'TEMPORARY_PASSWORD_EXPIRED'`). The single place to change the 24 h.
- `AuthService.temporaryPasswordExpired(user)` (private, `auth.service.ts` just above `changePassword`) does the `account_lifecycle_events.findFirst` only for must-change accounts with null `password_changed_at`, so normal sign-ins cost nothing extra.
- `StaffPasswordResetService` (`backend/src/administration/staff-password-reset.service.ts`): `request(email, ctx)`, `listOpen()`, `countOpen()`, `dismiss(userId, reason, actorId)`, private `openRequests(userIds)` (replays events oldest → newest), `alertAdministrators()` (fire-and-forget `NotificationsService.create`, eventType `PASSWORD_RESET_REQUESTED`). Email match is `mode: 'insensitive'`.
- `SELF_SERVICE_ROLES = ['CITIZEN','BYSTANDER']` exists in both `staff-password-reset.service.ts` and `frontend/components/admin/AdminSections.tsx` (key button hidden for those and for your own row).
- Web step-up: a 401 with `code: 'STEP_UP_REQUIRED'` makes `lib/api.ts` fire `agap-step-up-required`, and `components/auth/IdleLockOverlay.tsx` opens the password prompt. The temp-password dialog catches it and says "enter your own password in the box that opened, then press again".
- There is **no global JWT guard**: `app.module.ts:106` `APP_GUARD` = `ThrottlerGuard` only. Controllers opt into `JwtAuthGuard`; `@Public()` is for the guard's metadata.
- Admin controller path is `administration` (`@Controller({ path: 'administration', version: '1' })`), not `admin`.
- `useDispatchText()` (`frontend/features/dispatch/use-dispatch-text.ts`) spreads `t.dispatch` and adds `categoryName`, `priorityName`, `statusName`, `unitTypeName`, `reasonName`. Every dispatch sub-component calls it itself (hooks placed before early returns).
- `STEPS` in `page.tsx` uses translation keys as labels (`'stepCallTaken' | 'stepUnitsSent' | 'stepAtScene' | 'stepDone'`) and renders `tx[step.label]`.
- `TAKE_CALL_STEPS = { SUBMITTED: ['RECEIVED','ACKNOWLEDGED'], RECEIVED: ['ACKNOWLEDGED'] }` in `page.tsx` `PreDispatchActions`.
- `PRIORITY_ICON_BOX` (header icon box colours) in `page.tsx`; "never green: green means ready / OK".
- `resourceTypeIcon(type)` in `frontend/features/resources/resource-type.ts`; `plainStatusLabel(status)` exported from `components/ui/status-chip.tsx`.

## Files Changed

### Backend (seed + scripts)
- `backend/prisma/seed/seed.ts` — `SEED_ADMIN_EMAIL` constant, admin upsert resets password (`devHash`), must-change false, summary lines.
- `backend/prisma/seed/presentation-data.ts` — per-incident reference check in the write loop with a plain error.
- `backend/scripts/rotate-seeded-passwords.ts` — `KEEP_SEED_PASSWORD` skip list.

### Backend (password reset + expiry)
- `backend/src/administration/staff-password-reset.service.ts` — new (request queue, list, count, dismiss, admin alerts).
- `backend/src/administration/staff-password-reset.controller.ts` — new public controller `auth/staff-password-reset`.
- `backend/src/administration/administration.controller.ts` — 3 endpoints for requests; injects the service.
- `backend/src/administration/administration.module.ts` — imports `NotificationsModule`; registers service + controller (file has a UTF-8 BOM; edited with `utf-8-sig`).
- `backend/src/administration/administration.service.ts` — uses `TEMPORARY_PASSWORD_ISSUED` constant; returns `expiresAt`.
- `backend/src/administration/dto/admin-requests.dto.ts` — `StaffPasswordResetRequestDto` (`@IsEmail`, `@MaxLength(255)`).
- `backend/src/auth/temporary-password.ts` — new (24 h rule).
- `backend/src/auth/auth.service.ts` — expiry check in `validateUser` (after the lock check) and `changePassword`.

### Backend tests
- `backend/test/administration/staff-password-reset.spec.ts` — new, 9 tests (queue + audit, same answer for unknown/citizen/guest/deactivated, no duplicate, 3 closing conditions, re-open after answer, dismiss needs reason).
- `backend/test/auth/temporary-password-expiry.spec.ts` — new, 7 tests (rule, sign-in fresh/expired + audit, wrong password stays generic, change-password refused, seeded account unaffected).
- `backend/test/auth/fake-prisma.ts` — `account_lifecycle_events` is now a stored table (`db.lifecycle`), reset clears it.

### Frontend (dispatch)
- `frontend/app/(ops)/operations/dispatch/page.tsx` — all 4 steps (merge, icons/words, FIL wiring); `CountTile` replaces `StatCard` + `ListTab`; `RoutePoints`, `TabButton`, `STATUS_ADVANCE`, `rankLabel` removed.
- `frontend/components/dispatch/RespondingList.tsx` — plain status, unit-type icons (`RespondingUnit.type`), FIL.
- `frontend/components/dispatch/UnitTrackingCard.tsx` — unit-type icon, "Arrives in about", Swap unit / Call back, FIL; `ChangeActions` takes `labels`.
- `frontend/components/dispatch/UnitChangePanel.tsx` — Swap / Call back words, translated reasons (audit stores codes), FIL.
- `frontend/components/dispatch/MapLayersControl.tsx` — 12 px, "What the map shows", FIL legend.
- `frontend/components/map/LegChip.tsx` — icons, 12 px, follows language.
- `frontend/components/ui/status-chip.tsx` — `PLAIN_STATUS`, `plain` + `label` props, `plainStatusLabel`.
- `frontend/components/ui/priority-badge.tsx` — `label` prop.
- `frontend/components/layout/ConnectionIndicator.tsx` — `labels` prop.
- `frontend/components/layout/LanguageToggle.tsx` — new EN/FIL toggle (rehydrates the store).
- `frontend/components/incidents/SmsChannelBadge.tsx` — `label` / `hint` props.
- `frontend/features/dispatch/use-dispatch-text.ts` — new hook.
- `frontend/features/dispatch/live-dispatch.ts` — comment only.
- `frontend/features/resources/resource-type.ts` — `resourceTypeIcon`.
- `frontend/lib/incident-format.ts` — category icons.
- `frontend/lib/i18n/translations.ts` — `dispatch` section (en + fil) and new `mfa.forgot*` keys.
- `frontend/__tests__/dispatch-translations.spec.ts` — new, 8 tests.

### Frontend (password reset)
- `frontend/app/login/forgot/page.tsx` — form.
- `frontend/components/admin/PasswordResetRequests.tsx` — new: list, `TemporaryPasswordDialog` (exported), `DismissRequestDialog`.
- `frontend/components/admin/AdminSections.tsx` — list on top of `UsersTab`, key button per staff row.
- `frontend/components/dashboard/AdminDashboard.tsx` — "Password reset requests" tile (grid now `lg:grid-cols-3 2xl:grid-cols-5`).
- `frontend/features/admin/api.ts` + `hooks.ts` — types, fetchers, `usePasswordResetRequests`, `usePasswordResetRequestCount`, `useIssueTemporaryPassword`, `useDismissPasswordResetRequest`.

### Docs
- `docs/USER_ACCOUNTS.md` — admin = Gmail / `AgapDev2026!` (the user's own uncommitted edits to this file went into `517ca40`, including a typo `dispatcher1@mdrrmo.bocaue.8gov.ph` at line 52 that I flagged but did not fix).
- `.env.example` — `INITIAL_ADMIN_*` lines replaced by a "not read any more" comment.
- `docs/presentation/AGAP_Live_Demo_Script.md:124` — Change crew → responder2 → Done; Send ALPHA-2.
- `docs/module-reports/MOD-30_*.md`, `MOD-31_*.md`, `MODULE_TESTING_GUIDE.md` — new button names; MOD-48 steps 8–14 (reset flow + 24 h test).
- `docs/plans/DEPLOYMENT_PLAN.md` — Phase 8 + overview row + Phase 7 row.

## User Feedback & Preferences (REQUIRED — never omit)

- "why the System administrator email is `admin@agap.local` it should be 'justinesolimanr08@gmail.com' and its default password should be AgapDev2026 even when reseed" → fixed in code; dev password with "!" used.
- "give me the command" / "give me the commit command" → wants copy-paste commands; memory says give **both PowerShell and Git Bash** commit forms; the user commits and pushes themselves ("already push").
- Dispatch: "some of the UI/UX feels scattered and the non-literate person might get confuse when they use it" → wants merged screens, good icons, plain words.
- "identify … first" → analysis before code for UX work, then the user picks steps ("go ahead with 1 and 2", "go ahead with 3", "go ahead with 4, tagalog toggle").
- "yes merge both steps" → Received + Acknowledged as one action.
- Password reset scope in the user's words: dispatchers, LGU, supervisor who forgot their password and haven't set passkey/authenticator can request a reset from the System Administrator, who gives a temporary password they must change later.
- "yes add the 24-hour expiry" → accepted my suggestion.
- "does it really requires or necessary backup?" → wanted an honest verdict, not a sales pitch.
- "add it to the deployment plan as a pilot requirement and do not implement it yet" → explicit: **don't build backups** until asked.
- Ends sessions with `/handoff` + "give me the prompt on the next session"; handoffs live in `docs/handoff/` (memory `feedback-git-bash-commits`).

## Where We're Going

1. **Check this session's UI in a browser** (`cd frontend; pnpm dev`): Live Dispatch in EN and FIL (do the longer Filipino words fit tiles, buttons, chips?), Take this call on a SUBMITTED incident, Change crew, Send; Forgot password form; admin request list, temporary-password dialog (incl. step-up prompt), close request, dashboard tile, bell.
2. **Railway: confirm the Gmail admin exists.** Ask whether reset + seed was re-run after `517ca40`. If not: TCP proxy on → `Read-Host -AsSecureString` URL → host check → `pnpm db:reset-data; if ($?) { pnpm db:seed }` → rotate (expect "17 of 18") → `Remove-Item Env:DATABASE_URL, Env:NEW_DEMO_PASSWORD` → proxy off. Stop or pause the Railway backend during the seed to avoid the reference race. Check Railway deployed `c3cd349`+.
3. **Run MODULE_TESTING_GUIDE MOD-48 steps 8–14** against Railway (forgot → bell → give temporary password → sign in → forced change; close request; 24 h test by back-dating the event row).
4. **Native-speaker review of `fil.dispatch`** in `frontend/lib/i18n/translations.ts` (priority words especially).
5. **Carry-over from parent:** ringing tests a–d on APK #2 (+ phone model), box 360, 2e photo threshold, Railway `OPENAI_API_KEY`, Phase 6 boxes 356/362/363; rotate PostGIS + Redis passwords; TCP proxy off.
6. **Possible follow-ups (only if asked):** web buttons for unlock and MFA reset (still Swagger-only), FIL for the remaining English bits on Live Dispatch (`timeAgo`, `formatEta`, map loading text "Loading operations map…"), extend FIL to other ops pages. Backups: **only before a pilot** (Phase 8).

## Ops Commands Given This Session (PowerShell, from `backend/`)

```powershell
cd $HOME\Music\agap-emergency\backend
# 1. Railway DB URL without echoing it (PostGIS TCP proxy must be ON for this)
$s = Read-Host "Railway PostGIS DATABASE_URL" -AsSecureString; $env:DATABASE_URL = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
"host: " + ($env:DATABASE_URL -replace '^[^@]*@([^/]*)/.*$', '$1')    # expect gondola.proxy.rlwy.net:46160
# 2. Empty + seed
pnpm db:reset-data; if ($?) { pnpm db:seed }
# 3. Rotate demo passwords (admin is skipped on purpose -> "17 of 18")
$p = Read-Host "New demo password (12+ chars)" -AsSecureString; $env:NEW_DEMO_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p))
pnpm db:rotate-seeded-passwords
# 4. Clear secrets
Remove-Item Env:DATABASE_URL, Env:NEW_DEMO_PASSWORD
```
Expected after `517ca40`: summary prints `SYSTEM_ADMINISTRATOR   : justinesolimanr08@gmail.com (reset to the dev password on every seed)`; sign in with `AgapDev2026!`. If the seed stops with "`INC-2026-0000xx was taken … a live report reached the server`", rerun step 2 (pause the Railway backend if it repeats).

Commit messages this session were given in both forms: PowerShell `git commit -m @' … '@` (closing `'@` at column 0) and Git Bash `git commit -F - <<'EOF' … EOF`, each ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Dispatch Analysis Items Deliberately Not Done

- Reference numbers still use the mono font in rows (only kept small and grey); the analysis suggested de-emphasising them more.
- "Responding" was not renamed to "Out now".
- No "what to do next" sentence under the progress bar (the body already is the next step; would duplicate the tracking card).
- `Wifi` icon pill kept around the map's ConnectionIndicator.
- English left on the dispatch screen: `timeAgo` ("5m ago"), `formatEta` ("~6 min", "Calculating…"), `formatAge` ("12 s ago"), map loading text "Loading operations map…" (`page.tsx` `IncidentMapView` dynamic loader and `dispatch/loading.tsx`), server error messages, "Why these units?" rationale, `n.need.reasons` from `recommendUnitsNeeded` (shared), toast for new incidents keeps the INC reference.
- The full-page incident view `app/(ops)/operations/dispatch/[incidentId]/page.tsx` (120 lines) was not touched (no FIL, old words).
- Triage page still has Mark Received → Acknowledged → Assessed as separate steps (intended; matches MODULE_TESTING_GUIDE MOD-25).

## Phase 8 (deployment plan) contents, for reference

| Item | Requirement |
|---|---|
| Targets | lose ≤ 24 h of data; running again within 4 h |
| Daily DB backup | Railway cron service, `pg_dump` over `postgis.railway.internal` (TCP proxy stays closed); not a GitHub Action |
| Encryption | compressed + encrypted with a separate backup key in Bitwarden |
| Storage | separate R2 bucket, write-only token, keep 14 daily + 8 weekly |
| Incident files | R2 versioning or scheduled copy of photos + ID images |
| Keys | `MEDICAL_ENCRYPTION_KEY`, `MFA_ENCRYPTION_KEY`, ID-image key, `ID_PIN_PEPPER` in Bitwarden with dates |
| Monitoring | each run logged; System health shows "last backup"; missed day flagged |
| Restore | `docs/operations/RESTORE.md` (to write) + one tested restore into a scratch DB, time recorded |
| Interim | keys in Bitwarden; manual `pg_dump` before any release with a new migration |
| 8.2 other pilot items | rotate PostGIS + Redis passwords; remove/disable demo accounts incl. admin on dev password; DPO sign-off on data outside PH; barangay SMS only after MDRRMO verifies numbers |

## Security Notes Raised to the User

- Admin on a repo-published password on an internet-facing deployment, and the user's Gmail address now in git history (`517ca40`). The user asked for it explicitly; warned once.
- The rotate script previously protected the admin (its password wasn't public); it now deliberately doesn't.
- Staff reset never uses SMS or email (stolen SIM / no mailer); the dialog tells the admin "Tell it to them in person or on a phone call. Don't text, email or chat it."
- Reset endpoint never reveals whether an account exists; expired-temp-password message only appears after a correct password (same rule as the 423 lock message).

## Gotchas Learned This Session

- **Inline `python - <<'EOF'` inside Bash breaks** on long scripts with backticks/quotes (`bash: -c: line 87: unexpected EOF while looking for matching '`). Write the script to the scratchpad with the Write tool and run `python "<path>"`; use `assert s.count(old) == 1` per replacement.
- `administration.module.ts` starts with a UTF-8 BOM → read/write with `encoding='utf-8-sig'`.
- `fil: typeof en` plus `as Record<string, string>` on lookup maps keeps both languages type-checked while allowing enum lookups.
- `lib/api.ts` `authedFetch`: an authed **401** triggers refresh + retry (and `STEP_UP_REQUIRED` opens the unlock overlay). Use **403** for "you can't do this" errors on authed endpoints.
- The web login page shows the server's `message` on failure (`app/login/page.tsx:87`), so server wording reaches the user.
- `live-tracking.spec.ts:327` asserts `legChip()` returns exactly `{ leg, label }` → don't add fields to `LegChip` data.
- `backend/test/auth/fake-prisma.ts` `table().findFirst` sorts by `created_at`, not by `orderBy` → give fake rows a `created_at`.
- Combined backend auth runs flake under load (`auth-phase2` bcrypt test); rerun the file alone before believing a failure.
- Count-based incident references + a live backend = a seed race. Pause the backend (or seed when quiet) on Railway.

## Risks & Blockers

- **Public admin password on a live deployment:** `justinesolimanr08@gmail.com` / `AgapDev2026!` is in the repo and not rotated by design. Anyone reading the repo can sign in as System Administrator on Railway (plus TOTP enrollment if MFA is enforced). Accepted for the demo; Phase 8.2 before a pilot.
- **No backups** (deliberate). A reseed or bad migration on Railway loses everything; fine only while the data is the seed.
- **Untested UI:** layout of FIL strings, the 2xl 5-column dashboard grid and the dialogs haven't been seen rendered.
- **Temporary password never sent by the system** — depends on the admin calling/meeting the person; no audit of *how* beyond the chosen reason text.
- PostGIS/Redis passwords still the ones leaked in chat on 2026-11-24 (parent risk, unchanged).

## Open Questions

- Was reset + seed re-run on Railway after `517ca40` (is the Gmail admin there)? Is the PostGIS TCP proxy off?
- Do the Filipino strings fit and read naturally (priority words Agaran / Apurahan / Maagap / Karaniwan)?
- Was the `8gov.ph` typo in `docs/USER_ACCOUNTS.md:52` fixed by the user?
- Parent: ringing tests a–d results and phone model; `OPENAI_API_KEY` on Railway; HEADWEAR threshold.
- Should staff also see a FIL toggle on the forgot page itself (it follows the login page's saved choice; no toggle there)?

## Quick Start for Next Session

```bash
# Restore context (bd not installed)
cat docs/handoff/2026-11-29_dispatch-redesign-and-staff-password-reset.md

# Reference docs
CLAUDE.md
docs/plans/DEPLOYMENT_PLAN.md            # Phase 8 = pilot requirements (backups)
docs/module-reports/MODULE_TESTING_GUIDE.md   # MOD-48 steps 8-14

# Key files to read first
frontend/app/(ops)/operations/dispatch/page.tsx
frontend/lib/i18n/translations.ts        # en.dispatch / fil.dispatch
backend/src/administration/staff-password-reset.service.ts
backend/src/auth/temporary-password.ts
frontend/components/admin/PasswordResetRequests.tsx

# Verify current state
cd frontend && npx tsc --noEmit && npx jest           # expect 274 passed / 29 suites
cd backend && npx tsc --noEmit -p tsconfig.json
cd backend && npx jest --config test/jest.config.ts test/administration test/auth/temporary-password-expiry.spec.ts

# Next action
Ask the user whether Railway was reseeded after 517ca40, then check the new UI in a browser (EN + FIL).
```

## Session Closed
**Closed at:** 2026-11-29 12:01 MPST
**Commit:** the `session: dispatch-redesign-and-staff-password-reset` commit that includes this note
**Session status:** Handed off to next session
