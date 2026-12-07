# SPORTXTREME EVENTS — Prioritized Remaining Work Plan

**Target:** Prepare Navi Mumbai Sports Championship 2026–27 for verified staging, client handover, and real championship operations.

---

## P0 — Mandatory Before Real Championship Operation

### P0-1. Apply Validated Migrations (`003`–`008`) & Clean Catalog Seed to Supabase TEST (and Production Project)
- **Why Necessary:** Live REST probes on `ddykazgkxodaoylcygzj` fail with `HTTP 401 (42501: permission denied)` on base tables and `HTTP 404 (PGRST205)` on `knockout_brackets`, `umpire_sport_assignments`, and `featured_matches`.
- **Exact Work Required:**
  1. Authenticate Supabase CLI (`supabase login`) or use Supabase SQL Editor on `ddykazgkxodaoylcygzj`.
  2. Verify `001_initial_schema` & `002_indexes_constraints` state in `supabase_migrations.schema_migrations` so CLI history aligns cleanly.
  3. Apply migrations strictly in order:
     - `supabase/migrations/20261206000003_access_control.sql`
     - `supabase/migrations/20261206000004_scoring_functions.sql`
     - `supabase/migrations/20261206000005_realtime_configuration.sql`
     - `supabase/migrations/20261206000006_phase3_operations.sql`
     - `supabase/migrations/20261206000007_featured_priority.sql`
     - `supabase/migrations/20261206000008_complete_live_integration.sql`
  4. Run `supabase/seed_catalog.sql` (populates 1 championship, 4 clubs, 5 venues, 14 sports, 113 `sport_events` with canonical `code` mapping).
- **Dependencies:** Project Owner access / `SUPABASE_ACCESS_TOKEN` or Dashboard SQL Editor access.
- **Acceptance Criteria:** Anonymous `GET /rest/v1/sports?select=id` returns 14 rows (`HTTP 200`), `GET /rest/v1/sport_events?select=id` returns 113 rows (`HTTP 200`), `GET /rest/v1/player_private_info` and `/rest/v1/audit_logs` deny `anon`, and `knockout_brackets`/`featured_matches`/`umpire_sport_assignments` exist.

### P0-2. Provision Authenticated Master Admin & Umpire Test/Production Accounts
- **Why Necessary:** Server-side RBAC (`is_super_admin()`, `is_assigned_referee()`), Admin governance, and Umpire scoring cannot run without real Supabase Auth users linked to `profiles`.
- **Exact Work Required:**
  1. Disable public self-signup in Supabase Dashboard -> **Authentication -> Providers -> Email**.
  2. Create Master Admin & Test Umpire users via Auth Users (Email/Password, auto-confirm).
  3. Insert matching rows in `public.profiles` (`role = 'super_admin'` / `'umpire'`), and populate `public.umpire_sport_assignments` and `public.umpire_category_assignments`.
- **Dependencies:** P0-1 completed.
- **Acceptance Criteria:** Admin signs in at `/officials` and opens `/admin`; Umpire A (Badminton) can start/score an assigned Badminton match and gets HTTP 401/RLS error when attempting to score an unassigned match or Tennis match.

### P0-3. Execute Skipped Live Database & Cross-Device Realtime E2E Integration Suite
- **Why Necessary:** End-to-end persistence across refreshes, RLS write blocking, append-only `score_events` immutability, knockout winner advancement, Featured priority ordering, and multi-device Realtime sync are currently **BLOCKED** and unverified on remote Postgres.
- **Exact Work Required:**
  1. Export isolated TEST variables (`TEST_SUPABASE_URL`, `TEST_SUPABASE_ANON_KEY`, `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`, `TEST_UMPIRE_EMAIL`, `TEST_UMPIRE_PASSWORD`) without committing credentials.
  2. Run `npm test -- --run` so all 62 tests execute (`0` skipped).
  3. Open two browser contexts (`/officials/matches/:id` and `/matches/:id` or `/championship`) to verify instant WebSocket updates + hard refresh persistence + `rpc_set_featured_match` slot sync.
- **Dependencies:** P0-1, P0-2.
- **Acceptance Criteria:** `tests/supabase-integration.test.ts` passes all E2E assertions (`62/62 passed`), second browser displays live score updates without refresh, and hard reload retains PostgreSQL results and bracket winners.

### P0-4. Gate Demo Bracket Roster Synthesis Off in Live Mode (`ChampionshipHub`, `Brackets`, `SportCategoryDetails`)
- **Why Necessary:** Currently `ChampionshipHub.tsx:153-161`, `Brackets.tsx:67-90`, and `SportCategoryDetails.tsx:57-70` invoke `getCategoryRoster(..., 8)` (`isDemo: true`) and allow public client-side bracket drawing whenever `brackets[categoryId]` is empty — causing fictional Demo player names to appear on a Live Championship website.
- **Exact Work Required:**
  1. Check `isDemoMode()` before calling `getCategoryRoster()` in `ChampionshipHub.tsx`, `Brackets.tsx`, and `SportCategoryDetails.tsx`.
  2. In `VITE_APP_MODE=live`, render an explicit `"Official Draw Not Published Yet"` / empty state when a category lacks a Postgres `knockout_brackets` row, and remove/hide public `Generate Draw` controls on `/brackets`.
- **Dependencies:** None (frontend code fix).
- **Acceptance Criteria:** Viewing `/brackets` or `/championship` in Live Mode against an empty DB never displays fabricated Demo athletes (`Aarav`, `Rohan`, etc.).

### P0-5. Eliminate Live-Mode `localStorage` Official Session Mirror (`auth.service.ts`)
- **Why Necessary:** `AuthService.setActiveOfficial` (`src/services/auth.service.ts:288-296`) still mirrors `OfficialUser` JSON to `localStorage` (`sx_active_official_v2`) in Live Mode; tampering or stale browser storage could desync UI state from Supabase JWT claims.
- **Exact Work Required:** Guard `localStorage.setItem` / `getItem` in `src/services/auth.service.ts` strictly inside `if (!isLiveMode())`, relying solely on in-memory `liveSessionUser` + Supabase's signed `auth.getSession()` / `onAuthStateChange` in Live Mode.
- **Dependencies:** P0-2 (for full Auth sign-in/refresh re-test).
- **Acceptance Criteria:** Browser `localStorage` contains zero `sx_active_official_v2` entries in Live Mode; refreshing preserves authenticated state purely from Supabase Auth token.

---

## P1 — Mandatory Before Client Handover

### P1-1. Resolve Remaining Organizer Branding & Config Copy Consistency
- **Why Necessary:** Prompt instructions previously requested removing `"ORGANIZED BY: Airoli Sports Association"`, yet static text remains in `src/config/championship.ts:15`, `src/pages/Home/Home.tsx:123-124`, `src/pages/ChampionshipHub/ChampionshipHub.tsx:209`, `src/pages/About/About.tsx:45,73,79`, and `src/pages/Admin/AdminDashboard.tsx:444`.
- **Exact Work Required:** Confirm final organizer vs management credit with client; either remove unconfirmed `Organized by Airoli Sports Association` prose/headers across `About.tsx`, `Home.tsx`, `ChampionshipHub.tsx`, `AdminDashboard.tsx`, `championship.ts`, and `supabase/seed_catalog.sql` OR update to client-approved official organizer copy.
- **Dependencies:** Client confirmation.
- **Acceptance Criteria:** Zero unconfirmed organizer claims appear anywhere across public or admin UI routes.

### P1-2. Populate Real Championship Configuration, Venues, Rules, Registered Players & Fixtures
- **Why Necessary:** Official dates (`Dates To Be Announced`), contacts, registration URL, sponsors, real registered players, venues, umpire rosters, and scheduled matches are placeholders prior to client launch.
- **Exact Work Required:**
  1. Update championship settings (`name`, `dates`, `registrationUrl`, verified support contacts) via `/admin` -> **Settings & Comms** (`rpc_update_championship_settings`) or `seed_catalog.sql`.
  2. Upload confirmed athlete/team CSV via `/admin` -> **Players & Teams**, verify `sport_id`/`categoryId`/`clubId` validation, assign courts & umpires, and generate official Knockout draws.
  3. Confirm rule specifics (Cricket `maxWickets`, Pickleball rally vs side-out scoring, Swimming multi-heat finals format) across all 14 sports.
- **Dependencies:** Client tournament data package + P0-1.
- **Acceptance Criteria:** Real fixtures, verified rulebooks/dates, and real registered competitors render cleanly with zero Demo flags.

### P1-3. Implement & Document Database Backup, Recovery, and Rollback Procedures
- **Why Necessary:** Zero documented PostgreSQL backup, PITR restore, or CSV export fallback procedure exists for live championship day recovery.
- **Exact Work Required:**
  1. Enable daily backups / Point-in-Time Recovery (PITR) on the Supabase production project (Pro plan recommended during tournament dates) or configure scheduled `pg_dump` snapshots.
  2. Document exact pre-event snapshot, mid-tournament recovery, and migration rollback commands inside `docs/DEPLOYMENT_AND_PROVISIONING.md` and verify `Export CSV` backups from `/admin` -> **Results**.
- **Dependencies:** Client Supabase account tier confirmation.
- **Acceptance Criteria:** Client team holds tested restore instructions and verified backup coverage before match day 1.

### P1-4. Reconcile Stale Documentation & Add Operational User Manuals
- **Why Necessary:** `README.md` and `docs/DEPLOYMENT_AND_PROVISIONING.md` list obsolete migration names (`001`–`006` and `seed.sql` rather than `20261206000001`–`008` and `seed_catalog.sql`) and lack step-by-step Admin/Umpire operational SOPs.
- **Exact Work Required:** Update `README.md` and `docs/DEPLOYMENT_AND_PROVISIONING.md` to match `supabase/README.md` accurately, and include concise **Master Admin SOP**, **Pitch-Side Umpire SOP** (including offline/correction handling), and **Troubleshooting Guide** (e.g., Supabase Auth UUID mapping workflow).
- **Dependencies:** P0-1, P1-3.
- **Acceptance Criteria:** New operators can deploy from scratch, provision umpires, score matches, recover disconnects, and export results using `docs/` alone.

### P1-5. Commit Verified Changes, Configure Production Vercel Env, and Deploy Live Build
- **Why Necessary:** Public Vercel URL currently runs older Demo commit `4d06f62`; 40+ workspace fixes (PDFs, image fix, Live integration, CSV export, mobile controls) exist only locally.
- **Exact Work Required:**
  1. Complete P0-4 & P0-5, run `npm test -- --run` and `npm run build`.
  2. Commit workspace changes cleanly to GitHub (verifying `.env` and `supabase/.temp` stay ignored).
  3. Set Production Vercel environment variables (`VITE_APP_MODE=live`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_CHAMPIONSHIP_ID`) pointing to client's Production Supabase project.
  4. Deploy and run post-deploy smoke test across `/` + `/championship` + `/officials` + `/admin` + mobile browser.
- **Dependencies:** P0-1 through P0-5, P1-1, Git/Vercel ownership setup.
- **Acceptance Criteria:** Live production domain loads HTTPS clean, shows Live Postgres data with `DEMO DATA` banner disabled, and passes two-device scoring sync smoke check.

---

## P2 — Improvements After Handover

### P2-1. Add Missing Category Rule Fields to `AdminSportsPanel.tsx` & Sport Adapter Polish
- **Why Necessary:** Turf/Tennis Cricket often uses fewer wickets (`6`–`8`), Snooker config supports `bestOfFrames`/`cueScoringFormat`, CrossFit config supports `wodType`/`timeCapMinutes`, and Pickleball USAPA side-out-only vs rally scoring toggle is useful if organizers customize per category.
- **Exact Work Required:**
  - Expose `maxWickets` (Cricket), `bestOfFrames` / `noAdScoring` (Snooker/Tennis), and `wodType`/`timeCapMinutes` (CrossFit) inside `AdminSportsPanel.tsx`.
  - Add optional `scoringMode: 'rally' | 'sideout'` check in `src/features/scoring/adapters/pickleball-scoring.ts`.
  - Add multi-run Bye/Leg-Bye selector (`1`–`4`) in `ScoringControls.tsx` for Cricket.
- **Dependencies:** None (non-blocking if defaults suit initial categories).
- **Acceptance Criteria:** Rules save through `rpc_update_event_rules` cleanly and unit tests cover both Pickleball modes.

### P2-2. Server-Side 1-Click Umpire Creation via Supabase Edge Function
- **Why Necessary:** `AdminUmpiresPanel.tsx` currently requires the Admin to manually create the account in Supabase Dashboard -> Auth -> Users and paste the Auth UUID into `rpc_provision_official`.
- **Exact Work Required:** Build a protected Supabase Edge Function (invoked only by authenticated `super_admin` JWT using server-only `SERVICE_ROLE_KEY`) to create `auth.users` + `profiles` + `umpire_sport_assignments` in one Admin form click.
- **Dependencies:** Supabase Edge Functions enabled.
- **Acceptance Criteria:** Admin adds an umpire email/name/sports in `/admin` without opening Supabase Dashboard.

### P2-3. Multi-Heat Swimming Combined Finals Bracket Seeding & Snooker Timed Frame Clock
- **Why Necessary:** Multi-heat swimming events (`Heats & Finals`) currently rank within each heat match rather than automatically merging Heat 1 + Heat 2 Top-8 finishers into a single Final match; Snooker `time_points` timer format currently tracks frames manually.
- **Exact Work Required:** Add a heat-merge action in `knockout-engine.ts` / `AdminMatchesPanel.tsx` and countdown timer state in `cue-sports-scoring.ts`.
- **Dependencies:** Client demand for multi-heat aquatics or timed billiards formats.
- **Acceptance Criteria:** Top finishers across multiple heats auto-populate Final heat lanes cleanly.

### P2-4. Bundle Size Code-Splitting Optimization (`AdminDashboard` / `index` Chunks)
- **Why Necessary:** Vite production build warns that main bundle `index-*.js` is ~697 kB minified (~186 kB gzipped).
- **Exact Work Required:** Configure `build.rollupOptions.output.manualChunks` in `vite.config.ts` to split vendor libs (`@supabase/supabase-js`, `lucide-react`, `zod`) for faster mobile first load at sports venues.
- **Dependencies:** None.
- **Acceptance Criteria:** Zero Vite chunk > 500 kB warning on `npm run build`.
