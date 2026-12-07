# SPORTXTREME EVENTS — Reproducible Supabase Database Setup Guide

This directory contains the versioned PostgreSQL schema, Row Level Security (RLS), transactional scoring RPCs, Realtime publication config, and catalog seeds for **Navi Mumbai Sports Championship 2026–27** (managed by **SPORTXTREME EVENTS**).

## 1. Migrations Execution Order (New Supabase Project)

Apply migrations strictly in numerical order via Supabase CLI (`supabase db push`) or Supabase Dashboard **SQL Editor**:

1. `supabase/migrations/20261206000001_initial_schema.sql` — Core tables (`championship`, `clubs`, `sports`, `sport_events`, `venues`, `profiles`, `players`, `player_private_info`, `player_registrations`, `teams`, `team_members`, `matches`, `match_participants`, `match_assignments`, `match_scores`, `score_events`, `match_results`, `standings`, `medals`, `announcements`, `rule_books`, `audit_logs`)
2. `supabase/migrations/20261206000002_indexes_constraints.sql` — Composite & partial lookup indexes, single active referee constraint
3. `supabase/migrations/20261206000003_access_control.sql` — RLS policies (public spectator read-only, restricted PII, server-side RPC write control)
4. `supabase/migrations/20261206000004_scoring_functions.sql` — Transactional scoring RPCs (`rpc_start_match`, `rpc_pause_match`, `rpc_resume_match`, `rpc_apply_scoring_action`, `rpc_undo_last_action`, `rpc_correct_score`, `rpc_complete_match`, `rpc_reopen_match`)
5. `supabase/migrations/20261206000005_realtime_configuration.sql` — Realtime replication identity & publication setup
6. `supabase/migrations/20261206000006_phase3_operations.sql` — Umpire sport/category assignments, knockout brackets, `tournament_progression`, `rpc_advance_knockout`, `rpc_assign_umpire`, `rpc_reschedule_cancel_match`
7. `supabase/migrations/20261206000007_featured_priority.sql` — Atomic priority ranking (`featured_rank`), completion auto-cleanup trigger, `rpc_set_featured_match`, `rpc_set_featured_limit`
8. `supabase/migrations/20261206000008_complete_live_integration.sql` — Deterministic 113-category `code` mapping, explicit PostgREST table/RPC role grants, missing RLS write guards, append-only immutability triggers (`score_events`, `audit_logs`), atomic match/bracket creation & tiebreak/override RPCs

## 2. Seeding Reference Catalog vs Isolated Test Data

- **Production OR Clean Test Baseline (Required)**:
  Run `supabase/seed_catalog.sql` to populate strictly the 1 Championship row, 4 affiliated Clubs, 5 Venues, 14 Sports, and all **113 official Event Categories** (`cat-badm-01` through `cat-wtcri-01`) with zero fabricated matches or test users.
- **Test / Development Environment ONLY (Never Production)**:
  Run `supabase/seed.sql` ONLY on dedicated TEST/STAGING projects when sample fictional test players/officials are desired.

## 3. Supabase Authentication Setup (Admin & Umpire Accounts)

1. In Supabase Dashboard -> **Authentication -> Providers -> Email**, keep **Confirm Email** configured and **Disable Public Signups** so spectators cannot self-register as officials.
2. Create official accounts manually under **Authentication -> Users -> Add User**:
   - Master Admin account (e.g., `superadmin@sportxtremeevents.com`)
   - Umpire / Referee / Timekeeper accounts
3. Copy each user's Auth `id` (UUID) and insert/provision their `profiles` row cleanly via SQL Editor:
   ```sql
   INSERT INTO public.profiles (id, display_name, email, role, certified_federation, is_active)
   VALUES ('<AUTH_USER_UUID>', 'Master Admin', 'superadmin@sportxtremeevents.com', 'super_admin', 'SPORTXTREME Technical Committee', true)
   ON CONFLICT (id) DO UPDATE SET role = 'super_admin', is_active = true;
   ```
4. For Umpires/Referees, the Master Admin can then assign sports, categories, and specific matches directly inside `/admin` -> **Umpires** tab (`rpc_provision_official`, `rpc_assign_umpire`).

## 4. Frontend Environment Configuration

Set these public client environment variables in `.env` (local) or Vercel Project Settings:

```env
VITE_APP_MODE=live
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJ...YOUR_ANON_OR_PUBLISHABLE_KEY
VITE_CHAMPIONSHIP_ID=c1000000-0000-0000-0000-000000000001
```

**NEVER** place `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or JWT secrets into `VITE_*` variables or frontend files.

## 5. Running Isolated Supabase Integration Tests

Set `TEST_SUPABASE_URL` and `TEST_SUPABASE_ANON_KEY` (and optional `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`, `TEST_UMPIRE_EMAIL`, `TEST_UMPIRE_PASSWORD` against a dedicated TEST Supabase database) when running Vitest integration tests. If those test environment variables are absent, live database assertions are skipped cleanly without modifying production or failing offline unit suites.
