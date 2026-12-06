# SPORTXTREME EVENTS — LIVE CHAMPIONSHIP MANAGEMENT PLATFORM
### Navi Mumbai Inter Club Sports Championship 2026–27

> **Organized by:** Airoli Sports Association (ASA)  
> **Managed by:** SPORTXTREME EVENTS  
> **Brand Tagline:** *THE PLAN BEHIND THE PLAY*  
> **Phase:** Phase 3 — Complete Tournament Operations, RBAC, Admin Suite & Realtime Engine

---

## 🏆 Platform Overview

The **SPORTXTREME EVENTS Championship Platform** is a complete, mobile-responsive multi-sport tournament operations, referee scoring, and spectator broadcast web application covering **14 Sports**, **113 Event Categories**, **Knockout Bracket Automation**, and **4 Participating Clubs**.

### Three Access Levels
1. **Public Spectator (No Login Required):**
   - Free access to Homepage (`/`, `/championship`), Live Match Centre (`/live-scores`), Match Details (`/matches/:matchId`), Sports & Categories (`/sports`, `/sports/:sportId/:categoryId`), Fixtures (`/fixtures`), Results (`/results`), Knockout Brackets (`/brackets`), Players (`/players`), Clubs (`/clubs`), Standings (`/standings`), Rule Books (`/rule-books`), and Gallery (`/gallery`).
2. **Umpire / Referee (`/officials`, `/officials/dashboard`, `/officials/matches/:matchId`):**
   - Protected login at `/officials` (**no public self-registration**).
   - **MY ASSIGNED MATCHES** mobile dashboard (`/officials/dashboard`) with `Upcoming`, `Live`, and `Completed` tabs.
   - Strict sport + match permission isolation (an official assigned to Badminton cannot open or edit Tennis or another umpire's unassigned Badminton match).
   - Mobile-first pitch-side scoring screen (`/officials/matches/:matchId`) with sport-specific controls and a mandatory **`CONFIRM FINAL RESULT`** confirmation modal that locks finalized matches and auto-advances knockout brackets.
3. **Master Admin (`/admin`):**
   - Complete governance dashboard covering:
     - **Dashboard Overview** (KPI cards, Featured Live Monitor, Audit Feed)
     - **14 Sports & 113 Categories** (Enable/Disable + Configurable Scoring Rules)
     - **Players, Teams & CSV Importer** (Add/Edit athletes, create Doubles Pairs/Teams, upload CSV strictly validated against the 113 categories & 4 clubs)
     - **Matches & Brackets** (Create Match Wizard, Knockout Bracket Generator, Reschedule, Cancel, Assign Umpires, **Toggle Featured Live Match**)
     - **Umpire Governance** (Provision accounts, grant/revoke sport permissions, activate/deactivate access)
     - **Results & Audit Logs** (Resolve tie-breaks, award walkovers, perform audited overrides with downstream bracket warnings)
     - **Settings & Comms** (Edit Championship Title, Dates, Registration URL, Announcements, Rule Books)

---

## 🗄️ Database & Security Architecture (`supabase/migrations/`)

| File | Responsibility |
| :--- | :--- |
| `001_initial_schema.sql` | Core tables for championship, clubs, 14 sports, events, athletes, teams, matches, scores, results, standings, announcements, rule books, audit logs |
| `002_indexes_constraints.sql` | Performance indexes & single active referee per match uniqueness |
| `003_access_control.sql` | RLS enabled across all tables, public read-only spectator access, private athlete PII isolation |
| `004_scoring_functions.sql` | Transactional scoring RPCs (`rpc_start_match`, `rpc_pause_match`, `rpc_resume_match`, `rpc_apply_scoring_action`, `rpc_undo_last_action`, `rpc_correct_score`, `rpc_complete_match`, `rpc_reopen_match`) |
| `005_realtime_configuration.sql` | Realtime publication & `REPLICA IDENTITY FULL` on score and match tables |
| `006_phase3_operations.sql` | `umpire_sport_assignments`, `umpire_category_assignments`, `knockout_brackets`, `tournament_progression`, `is_featured`/`is_demo` match columns, profile self-escalation trigger protection, dual sport+match `is_assigned_referee()`, and RPCs (`rpc_advance_knockout`, `rpc_toggle_featured_match`, `rpc_assign_umpire`, `rpc_reschedule_cancel_match`) |

---

## 🔄 Demo Mode vs Live Supabase Mode

- **Demo Mode (`VITE_APP_MODE=demo` or empty Supabase keys):** Runs immediately with pre-seeded 14 sports, 113 categories, Demo Official quick-fill credentials on `/officials`, multi-tab `BroadcastChannel` sync, and full admin/umpire workflow persistence.
- **Live Mode (`VITE_APP_MODE=live` with `VITE_SUPABASE_URL` & `VITE_SUPABASE_PUBLISHABLE_KEY`):** Uses Supabase Auth JWT sessions, Postgres RLS + RPC execution, selective Supabase Realtime (`match_scores`, `matches`, `knockout_brackets`), and offline-reconnect snapshot recovery.

See [`docs/DEPLOYMENT_AND_PROVISIONING.md`](docs/DEPLOYMENT_AND_PROVISIONING.md) for full Supabase migration, Master Admin setup, Umpire provisioning, and Vercel deployment instructions.

---

## 🚀 Scripts & Verification

```bash
npm install
npm test -- --run
npm run build
npm run dev
```
